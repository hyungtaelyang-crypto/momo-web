const DEFAULT_SERVER = 'https://momo-3d-avatar.onrender.com';

function normRoom(raw) {
  return String(raw || 'default').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24) || 'default';
}

async function getConfig() {
  const data = await chrome.storage.local.get({
    serverUrl: DEFAULT_SERVER,
    room: '',
    enabled: true,
    avatarOnly: false,
    boundTabId: null,
    boundTitle: '',
    boundOrigins: [],
    lastLog: ''
  });
  return {
    serverUrl: String(data.serverUrl || DEFAULT_SERVER).replace(/\/+$/, ''),
    room: normRoom(data.room),
    rawRoom: String(data.room || '').trim(),
    enabled: data.enabled !== false,
    avatarOnly: data.avatarOnly === true,
    boundTabId: typeof data.boundTabId === 'number' ? data.boundTabId : null,
    boundTitle: data.boundTitle || '',
    boundOrigins: Array.isArray(data.boundOrigins) ? data.boundOrigins : [],
    lastLog: data.lastLog || ''
  };
}

function isWebUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}

function isMomoUrl(url, serverUrl) {
  if (!isWebUrl(url)) return false;
  try {
    const u = new URL(url);
    const s = new URL(serverUrl || DEFAULT_SERVER);
    if (u.origin === s.origin) return true;
    const localHosts = new Set(['localhost', '127.0.0.1']);
    if (localHosts.has(u.hostname) && localHosts.has(s.hostname) && (u.port || '80') === (s.port || '80')) return true;
    return false;
  } catch {
    return false;
  }
}

async function ensureInjected(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['content.js']
  });
}

// Service-worker-level outbox long-poll for the bound tab:
// NEVER subject to Chrome's background-tab timer throttling, so voice/text sent from Momo
// reaches Gemini/DeepSeek/Kimi immediately even while the user is viewing the Momo tab!
let bgLoopRunning = false;
let bgOutboxSeq = -1;
let bgAbort = null;
let bgFastScanUntil = 0;
let bgScanLoopRunning = false;

function sendTabMessage(tabId, payload) {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(tabId, payload, (resp) => {
      resolve(chrome.runtime.lastError ? null : resp);
    });
  });
}

const AI_HOST_RE = /deepseek\.com|kimi\.com|kimi\.moonshot\.cn|chatgpt\.com|chat\.openai\.com|claude\.ai|gemini\.google\.com|grok\.com|chat\.qwen\.ai|perplexity\.ai/i;

// Service-worker-driven scan pulse so background tabs (Gemini/DeepSeek/Kimi) NEVER stall under Chrome tab throttling!
async function startBgScanLoop() {
  if (bgScanLoopRunning) return;
  bgScanLoopRunning = true;
  try {
    while (true) {
      const cfg = await getConfig();
      const fast = Date.now() < bgFastScanUntil;
      if (!cfg.enabled || (cfg.boundTabId === null && !fast)) break;
      await new Promise((r) => setTimeout(r, fast ? 650 : 1600));
      const cur = await getConfig();
      if (!cur.enabled) break;
      if (cur.boundTabId !== null) {
        let tab;
        try { tab = await chrome.tabs.get(cur.boundTabId); } catch { tab = null; }
        if (!tab) break;
        if (!tab.active) {
          await sendTabMessage(cur.boundTabId, { type: 'MOMO_SCAN_NOW' });
        }
      } else if (Date.now() < bgFastScanUntil) {
        const tabs = await chrome.tabs.query({}).catch(() => []);
        for (const t of tabs) {
          if (t.id && !t.active && AI_HOST_RE.test(t.url || '')) {
            sendTabMessage(t.id, { type: 'MOMO_SCAN_NOW' }).catch(() => {});
          }
        }
      } else {
        break;
      }
    }
  } finally {
    bgScanLoopRunning = false;
  }
}

async function deliverTextToTab(tabId, text) {
  let tab;
  try { tab = await chrome.tabs.get(tabId); } catch { tab = null; }
  if (!tab || !isWebUrl(tab.url)) {
    await chrome.storage.local.set({ boundTabId: null, boundTitle: '' });
    return false;
  }
  let resp = await sendTabMessage(tabId, { type: 'MOMO_SUBMIT_TEXT', text });
  if (!resp) {
    try {
      await ensureInjected(tabId);
      await new Promise((r) => setTimeout(r, 150));
      resp = await sendTabMessage(tabId, { type: 'MOMO_SUBMIT_TEXT', text });
    } catch {}
  }
  // Immediately boost background reply scanning for 60s after sending a prompt!
  bgFastScanUntil = Date.now() + 60000;
  startBgScanLoop();
  return !!resp?.ok;
}

async function startBgOutboxLoop() {
  if (bgLoopRunning) return;
  bgLoopRunning = true;
  try {
    while (true) {
      const cfg = await getConfig();
      if (!cfg.enabled || cfg.avatarOnly || cfg.boundTabId === null) break;
      try {
        await chrome.tabs.get(cfg.boundTabId);
      } catch {
        await chrome.storage.local.set({ boundTabId: null, boundTitle: '' });
        break;
      }
      try {
        if (bgOutboxSeq < 0) {
          const hr = await fetch(`${cfg.serverUrl}/healthz?room=${encodeURIComponent(cfg.room)}`, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
          if (hr.ok) {
            const hj = await hr.json();
            if (typeof hj.outboxSeq === 'number') bgOutboxSeq = hj.outboxSeq;
          } else {
            await new Promise((r) => setTimeout(r, 2000));
            continue;
          }
        }
        const ac = new AbortController();
        bgAbort = ac;
        const tId = setTimeout(() => ac.abort(), 22000);
        const r = await fetch(`${cfg.serverUrl}/api/bridge/wait?after=${bgOutboxSeq}&room=${encodeURIComponent(cfg.room)}`, {
          cache: 'no-store',
          signal: ac.signal
        });
        clearTimeout(tId);
        if (bgAbort === ac) bgAbort = null;
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const j = await r.json();
        if (typeof j.latestId === 'number') {
          bgOutboxSeq = j.latestId < bgOutboxSeq ? j.latestId : Math.max(bgOutboxSeq, j.latestId);
        }
        if (Array.isArray(j.items) && j.items.length) {
          const cur = await getConfig();
          if (cur.enabled && !cur.avatarOnly && cur.boundTabId !== null) {
            for (const it of j.items) {
              if (!it?.text) continue;
              await deliverTextToTab(cur.boundTabId, it.text);
            }
          }
        }
      } catch {
        bgOutboxSeq = -1;
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  } finally {
    bgLoopRunning = false;
  }
}

function kickBgOutboxLoop(reset = false) {
  if (reset) {
    bgOutboxSeq = -1;
    try { bgAbort?.abort(); } catch {}
    bgAbort = null;
  }
  startBgOutboxLoop();
  startBgScanLoop();
}

async function migrateLegacyLocalServer() {
  try {
    const data = await chrome.storage.local.get({ serverUrl: '' });
    const cur = String(data.serverUrl || '').replace(/\/+$/, '');
    if (!cur || /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(cur)) {
      let localUp = false;
      if (cur) {
        try {
          const r = await fetch(`${cur}/healthz`, { cache: 'no-store', signal: AbortSignal.timeout(1200) });
          localUp = r.ok;
        } catch {}
      }
      if (!localUp) {
        await chrome.storage.local.set({ serverUrl: DEFAULT_SERVER });
      }
    }
  } catch {}
}

chrome.runtime.onStartup.addListener(() => { migrateLegacyLocalServer().finally(() => kickBgOutboxLoop(false)); });
chrome.runtime.onInstalled.addListener(() => { migrateLegacyLocalServer().finally(() => kickBgOutboxLoop(true)); });
chrome.storage.onChanged.addListener((ch) => {
  if (ch.boundTabId || ch.enabled || ch.avatarOnly || ch.serverUrl || ch.room) {
    kickBgOutboxLoop(!!(ch.serverUrl || ch.room));
  }
});
migrateLegacyLocalServer().finally(() => kickBgOutboxLoop(false));

// Automatically re-inject content.js when a bound tab/origin reloads
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete' || !isWebUrl(tab?.url)) return;
  const cfg = await getConfig();
  if (isMomoUrl(tab.url, cfg.serverUrl)) return;
  let origin = '';
  try { origin = new URL(tab.url).origin; } catch {}
  if (cfg.boundTabId === tabId || (origin && cfg.boundOrigins.includes(origin))) {
    try { await ensureInjected(tabId); } catch {}
  }
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const cfg = await getConfig();
  if (cfg.boundTabId === tabId) {
    await chrome.storage.local.set({ boundTabId: null, boundTitle: '' });
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || typeof msg !== 'object') return false;

  if (msg.type === 'MOMO_GET_TAB_ID') {
    sendResponse({ tabId: sender.tab?.id ?? null });
    return false;
  }

  if (msg.type === 'MOMO_BIND_TAB') {
    (async () => {
      try {
        const cfg = await getConfig();
        const tab = await chrome.tabs.get(msg.tabId);
        if (!tab || !isWebUrl(tab.url)) {
          sendResponse({ ok: false, error: '일반 웹페이지 탭(http/https)을 선택해 주세요.' });
          return;
        }
        if (isMomoUrl(tab.url, cfg.serverUrl)) {
          sendResponse({ ok: false, error: '모모 화면이 아니라 AI 채팅창 탭을 선택해 주세요.' });
          return;
        }
        const origin = new URL(tab.url).origin;
        const origins = [...new Set([...cfg.boundOrigins, origin])].slice(-20);
        await chrome.storage.local.set({
          boundTabId: tab.id,
          boundTitle: tab.title || origin,
          boundOrigins: origins
        });
        await ensureInjected(tab.id);
        kickBgOutboxLoop(false);
        let inserted = false;
        let source = new URL(tab.url).hostname;
        if (msg.insertPrompt) {
          await new Promise((r) => setTimeout(r, 120));
          const resp = await new Promise((resolve) => {
            chrome.tabs.sendMessage(tab.id, { type: 'MOMO_INSERT_PROMPT', prompt: msg.prompt }, (r) => {
              resolve(chrome.runtime.lastError ? null : r);
            });
          });
          inserted = !!resp?.inserted;
          if (resp?.source) source = resp.source;
        } else {
          chrome.tabs.sendMessage(tab.id, { type: 'MOMO_BOUND_NOTIFY' }, () => { void chrome.runtime.lastError; });
        }
        sendResponse({ ok: true, tabId: tab.id, title: tab.title || source, source, inserted });
      } catch (e) {
        sendResponse({ ok: false, error: e?.message || '탭 연결 실패' });
      }
    })();
    return true;
  }

  if (msg.type === 'MOMO_UNBIND_TAB') {
    (async () => {
      await chrome.storage.local.set({ boundTabId: null, boundTitle: '' });
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (msg.type === 'MOMO_KEEPALIVE') {
    kickBgOutboxLoop(false);
    sendResponse({ ok: true, polling: bgLoopRunning });
    return false;
  }

  if (msg.type === 'MOMO_DETECT_SERVER') {
    (async () => {
      try {
        const tabs = await chrome.tabs.query({});
        const candidates = [];
        for (const t of tabs) {
          if (!isWebUrl(t.url)) continue;
          const title = String(t.title || '');
          const u = new URL(t.url);
          if (/momo\s*[·|]\s*ai|momo\s*아바타/i.test(title) || /momo-3d-avatar\.onrender\.com/i.test(u.hostname) || u.port === '10000' || u.port === '10443') {
            candidates.push({ origin: u.origin, room: (u.searchParams.get('room') || '').trim(), title });
          }
        }
        for (const c of candidates) {
          try {
            const r = await fetch(`${c.origin}/healthz`, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
            if (r.ok) {
              const j = await r.json().catch(() => null);
              if (j?.app === 'momo-web') {
                sendResponse({ ok: true, serverUrl: c.origin, room: c.room, title: c.title });
                return;
              }
            }
          } catch {}
        }
        sendResponse({ ok: false, error: '열려 있는 모모 웹 탭을 찾지 못했어요.' });
      } catch (e) {
        sendResponse({ ok: false, error: e?.message || '감지 실패' });
      }
    })();
    return true;
  }

  if (msg.type === 'MOMO_PING') {
    kickBgOutboxLoop(false);
    (async () => {
      const cfg = await getConfig();
      try {
        const r = await fetch(`${cfg.serverUrl}/healthz?room=${encodeURIComponent(cfg.room)}`, { cache: 'no-store', signal: AbortSignal.timeout(6000) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const j = await r.json();
        sendResponse({ ok: true, serverUrl: cfg.serverUrl, room: cfg.room, ...j });
      } catch (e) {
        sendResponse({ ok: false, serverUrl: cfg.serverUrl, room: cfg.room, error: e?.message || '서버 미실행' });
      }
    })();
    return true;
  }

  if (msg.type === 'MOMO_WAIT_OUTBOX') {
    (async () => {
      const cfg = await getConfig();
      const tabId = sender.tab?.id ?? null;
      if (!cfg.enabled || cfg.avatarOnly) {
        sendResponse({ ok: false, skipped: true });
        return;
      }
      if (cfg.boundTabId !== null && tabId !== null && tabId !== cfg.boundTabId) {
        sendResponse({ ok: false, skipped: true });
        return;
      }
      try {
        const after = Number(msg.after || 0);
        const r = await fetch(`${cfg.serverUrl}/api/bridge/wait?after=${after}&room=${encodeURIComponent(cfg.room)}`, { cache: 'no-store', signal: AbortSignal.timeout(22000) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const j = await r.json();
        if (Array.isArray(j.items) && j.items.length) {
          bgFastScanUntil = Date.now() + 60000;
          startBgScanLoop();
        }
        sendResponse({ ok: true, latestId: typeof j.latestId === 'number' ? j.latestId : after, items: j.items || [] });
      } catch (e) {
        sendResponse({ ok: false, error: e?.message || 'wait error' });
      }
    })();
    return true;
  }

  if (msg.type === 'MOMO_CMD') {
    (async () => {
      const cfg = await getConfig();
      const tabId = sender.tab?.id ?? null;
      if (!cfg.enabled && !msg.force) {
        sendResponse({ ok: false, skipped: true });
        return;
      }
      if (!msg.force && cfg.boundTabId !== null && tabId !== null && tabId !== cfg.boundTabId) {
        sendResponse({ ok: false, skipped: true });
        return;
      }
      try {
        const payload = { ...(msg.payload || {}), room: cfg.room };
        if (cfg.avatarOnly && !msg.force) payload.silent = true;
        const r = await fetch(`${cfg.serverUrl}/api/bridge?room=${encodeURIComponent(cfg.room)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(8000)
        });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.ok) {
          const summary = JSON.stringify(payload.command || payload.text || payload).slice(0, 110);
          await chrome.storage.local.set({
            lastLog: new Date().toLocaleTimeString('ko-KR') + ' · ' + summary
          });
          sendResponse({ ok: true, clients: j.clients || 0 });
        } else {
          sendResponse({ ok: false, error: j.error || ('HTTP ' + r.status) });
        }
      } catch (e) {
        sendResponse({ ok: false, error: e?.message || '모모 서버 연결 실패' });
      }
    })();
    return true;
  }

  return false;
});
