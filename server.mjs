import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, createBrotliCompress, createGzip, gzipSync, constants as zlibConstants } from 'node:zlib';
import { checkLook } from './public/core.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const pub = resolve(root, 'public');
const port = Number(process.env.PORT || 10000);
const host = process.env.HOST || '0.0.0.0';
const PUBLIC_URL = (process.env.RENDER_EXTERNAL_URL || 'https://momo-3d-avatar.onrender.com').replace(/\/+$/, '');

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.bin': 'application/octet-stream',
  '.onnx': 'application/octet-stream',
  '.tflite': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon'
};

const COMPRESSIBLE_EXTS = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.bin', '.wasm', '.txt', '.md']);
const COMP_CACHE_MAX_FILE = 256 * 1024;
const COMP_CACHE_MAX_ENTRIES = 80;
const compCache = new Map();

function pickEncoding(req) {
  const ae = String(req.headers['accept-encoding'] || '').toLowerCase();
  if (ae.includes('br')) return 'br';
  if (ae.includes('gzip')) return 'gzip';
  return '';
}

function getCachedCompressed(target, mtimeMs, size, enc) {
  const key = `${enc}:${target}:${size}:${Math.floor(mtimeMs)}`;
  const hit = compCache.get(key);
  if (hit) return hit;
  const raw = readFileSync(target);
  const buf = enc === 'br'
    ? brotliCompressSync(raw, { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 5 } })
    : gzipSync(raw, { level: 6 });
  if (compCache.size >= COMP_CACHE_MAX_ENTRIES) {
    compCache.delete(compCache.keys().next().value);
  }
  compCache.set(key, buf);
  return buf;
}

// === Cloud Neural Multilingual TTS (10 natural presets: F1-F5, M1-M5; gentle pitch, native multilingual routing) ===
const NEURAL_VOICES = ['F1', 'F2', 'F3', 'F4', 'F5', 'M1', 'M2', 'M3', 'M4', 'M5'];
const EDGE_VOICE_MAP = {
  F1: { name: 'ko-KR-SunHiNeural', multi: 'en-US-AvaMultilingualNeural', pitch: '+0Hz', rateDelta: 0 },
  F2: { name: 'en-US-AvaMultilingualNeural', multi: 'en-US-AvaMultilingualNeural', pitch: '+0Hz', rateDelta: 2, fallback: 'ko-KR-SunHiNeural' },
  F3: { name: 'ko-KR-SunHiNeural', multi: 'en-US-AvaMultilingualNeural', pitch: '+8Hz', rateDelta: 4 },
  F4: { name: 'en-US-EmmaMultilingualNeural', multi: 'en-US-EmmaMultilingualNeural', pitch: '-2Hz', rateDelta: -2, fallback: 'ko-KR-SunHiNeural' },
  F5: { name: 'ko-KR-SunHiNeural', multi: 'en-US-EmmaMultilingualNeural', pitch: '-8Hz', rateDelta: -4 },
  M1: { name: 'ko-KR-InJoonNeural', multi: 'en-US-AndrewMultilingualNeural', pitch: '+0Hz', rateDelta: 0 },
  M2: { name: 'ko-KR-HyunsuMultilingualNeural', multi: 'en-US-BrianMultilingualNeural', pitch: '+0Hz', rateDelta: -2, fallback: 'ko-KR-InJoonNeural' },
  M3: { name: 'en-US-AndrewMultilingualNeural', multi: 'en-US-AndrewMultilingualNeural', pitch: '+0Hz', rateDelta: 0, fallback: 'ko-KR-InJoonNeural' },
  M4: { name: 'en-US-BrianMultilingualNeural', multi: 'en-US-BrianMultilingualNeural', pitch: '-2Hz', rateDelta: -2, fallback: 'ko-KR-InJoonNeural' },
  M5: { name: 'ko-KR-InJoonNeural', multi: 'en-US-AndrewMultilingualNeural', pitch: '+6Hz', rateDelta: 3 }
};

async function runEdgeVoice(voiceName, text, rateStr, pitchStr) {
  const { MsEdgeTTS, OUTPUT_FORMAT } = await import('msedge-tts');
  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(text, { rate: rateStr, pitch: pitchStr });
    const bufs = [];
    for await (const chunk of audioStream) bufs.push(chunk);
    return Buffer.concat(bufs);
  } finally {
    try { tts.close(); } catch {}
  }
}

async function synthesizeEdge(text, voice, rate) {
  const profile = EDGE_VOICE_MAP[voice] || EDGE_VOICE_MAP.F1;
  const hasHangul = /[가-힣]/.test(text);
  const pct = Math.max(-20, Math.min(30, Math.round((Math.min(1.25, Math.max(0.8, rate)) - 1) * 100) + profile.rateDelta));
  const rateStr = (pct >= 0 ? '+' : '') + pct + '%';
  const primary = hasHangul ? profile.name : (profile.multi || profile.name);
  const pitch = hasHangul ? profile.pitch : '+0Hz';
  const candidates = [...new Set([primary, profile.multi, profile.fallback, 'en-US-AvaMultilingualNeural', 'ko-KR-SunHiNeural'].filter(Boolean))];
  for (const name of candidates) {
    try {
      const buf = await runEdgeVoice(name, text, rateStr, pitch);
      if (buf.length > 256) return { buf, type: 'audio/mpeg' };
    } catch {}
  }
  throw new Error('TTS unavailable');
}

function handleVoiceReady(req, res) {
  setBridgeCors(res);
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  return res.end(JSON.stringify({ ok: true, neuralTts: true }));
}

async function handleSynthesize(req, res) {
  setBridgeCors(res);
  const chunks = [];
  let total = 0;
  for await (const ch of req) {
    total += ch.length;
    if (total > 8192) {
      res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end('{"error":"문장이 너무 깁니다."}');
    }
    chunks.push(ch);
  }
  let data;
  try {
    data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"error":"잘못된 요청입니다."}');
  }
  const text = String(data?.text || '').trim().slice(0, 140);
  const voice = typeof data?.voice === 'string' && /^[FM][1-5]$/.test(data.voice) ? data.voice : 'F2';
  const rate = Number.isFinite(Number(data?.rate)) ? Math.min(1.25, Math.max(0.8, Number(data.rate))) : 1;
  if (!text) {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"error":"빈 텍스트입니다."}');
  }
  try {
    const { buf, type } = await synthesizeEdge(text, voice, rate);
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': buf.length,
      'Cache-Control': 'no-store'
    });
    return res.end(buf);
  } catch {
    res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"error":"음성 합성을 사용할 수 없습니다."}');
  }
}

const ALLOWED_PROXY_HOSTS = new Set([
  'api.deepseek.com',
  'api.openai.com',
  'api.anthropic.com',
  'api.x.ai',
  'api.groq.com',
  'openrouter.ai',
  'generativelanguage.googleapis.com'
]);

async function handleApiProxy(req, res) {
  const chunks = [];
  let total = 0;
  for await (const ch of req) {
    total += ch.length;
    if (total > 1536 * 1024) {
      res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end('{"error":{"message":"요청 크기가 너무 큽니다."}}');
    }
    chunks.push(ch);
  }
  let payload;
  try {
    payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"error":{"message":"잘못된 JSON 요청입니다."}}');
  }
  let parsed;
  try {
    parsed = new URL(String(payload?.url || ''));
  } catch {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"error":{"message":"유효하지 않은 API 주소입니다."}}');
  }
  if (parsed.protocol !== 'https:' || !ALLOWED_PROXY_HOSTS.has(parsed.hostname.toLowerCase())) {
    res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"error":{"message":"허용되지 않은 프록시 호스트입니다: ' + parsed.hostname + '"}}');
  }
  const fwdHeaders = { 'Content-Type': 'application/json' };
  for (const [k, v] of Object.entries(payload?.headers || {})) {
    const lk = k.toLowerCase();
    if (['authorization', 'x-api-key', 'anthropic-version', 'http-referer', 'x-title'].includes(lk) && typeof v === 'string') {
      fwdHeaders[k] = v;
    }
  }
  try {
    const upstream = await fetch(parsed.toString(), {
      method: 'POST',
      headers: fwdHeaders,
      body: typeof payload.body === 'string' ? payload.body : JSON.stringify(payload.body || {}),
      signal: AbortSignal.timeout(35000)
    });
    const text = await upstream.text();
    res.writeHead(upstream.status, {
      'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    return res.end(text);
  } catch (e) {
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ error: { message: '상위 AI 서버 연결 실패: ' + (e?.message || '네트워크 오류') } }));
  }
}

// === Multi-room Web AI Bridge (SSE + Outbox Long-Poll) ===
const rooms = new Map();
function normRoom(raw) {
  return String(raw || 'default').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24) || 'default';
}
function getRoom(raw) {
  const id = normRoom(raw);
  let r = rooms.get(id);
  if (!r) {
    r = { id, sseClients: new Set(), outboxSeq: 0, outboxQueue: [], outboxWaiters: new Set(), lastWaiterTs: 0 };
    rooms.set(id, r);
  }
  return r;
}
const activeListenerCount = (room) => Math.max(room.outboxWaiters.size, Date.now() - room.lastWaiterTs < 5000 ? 1 : 0);

function pushOutbox(room, text, extra = {}) {
  const cleanText = String(text || '').trim();
  const cleanImage = typeof extra?.image === 'string' && extra.image.startsWith('data:image/') && extra.image.length <= 1200000 ? extra.image : '';
  const imageName = typeof extra?.imageName === 'string' ? extra.imageName.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 60) || 'momo-avatar.jpg' : 'momo-avatar.jpg';
  if (!cleanText && !cleanImage) return null;
  const item = { id: ++room.outboxSeq, text: cleanText, ...(cleanImage ? { image: cleanImage, imageName } : {}), ts: Date.now() };
  room.outboxQueue.push(item);
  if (room.outboxQueue.length > 30) room.outboxQueue.shift();
  for (const w of room.outboxWaiters) {
    room.outboxWaiters.delete(w);
    w(item);
  }
  return item;
}

function reqOrigin(req) {
  const hostHdr = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  if (hostHdr && !/^(127\.0\.0\.1|localhost)(:\d+)?$/i.test(hostHdr)) {
    return `${proto}://${hostHdr}`.replace(/\/+$/, '');
  }
  return PUBLIC_URL;
}

// === Public Shared Avatar Presets (appearance-only JSON, no user env/keys/photos) ===
const DATA_DIR = resolve(process.env.DATA_DIR || resolve(root, 'data'));
const PUBLIC_PRESETS_FILE = resolve(DATA_DIR, 'public-presets.json');
const MAX_PUBLIC_PRESETS = 200;

function loadPublicPresets() {
  try {
    if (existsSync(PUBLIC_PRESETS_FILE)) {
      const parsed = JSON.parse(readFileSync(PUBLIC_PRESETS_FILE, 'utf8'));
      if (Array.isArray(parsed)) return parsed.filter((x) => x && typeof x === 'object' && x.id && x.name && x.look);
    }
  } catch {}
  return [];
}

let publicPresets = loadPublicPresets();

function persistPublicPresets() {
  try {
    mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(PUBLIC_PRESETS_FILE, JSON.stringify(publicPresets, null, 2), 'utf8');
  } catch (e) {
    console.warn('Failed to write public-presets.json:', e?.message || e);
  }
}

function publicPresetListView() {
  return publicPresets.map(({ deleteToken: _tok, ...rest }) => rest);
}

function sanitizePublicLook(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Invalid avatar appearance');
  const clean = {};
  for (const k of ['base', 'color', 'hair', 'beard', 'hairDye', 'lipColor', 'eyes', 'shape', 'clothes', 'glasses', 'voice', 'mood']) {
    if (raw[k] !== undefined && raw[k] !== null && raw[k] !== '') clean[k] = raw[k];
  }
  if (!clean.base) clean.base = 'mei';
  checkLook(clean);
  return clean;
}

function handleGetPublicPresets(_req, res) {
  setBridgeCors(res);
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  return res.end(JSON.stringify({ ok: true, presets: publicPresetListView() }));
}

async function handleCreatePublicPreset(req, res) {
  setBridgeCors(res);
  const chunks = [];
  let total = 0;
  for await (const ch of req) {
    total += ch.length;
    if (total > 32 * 1024) {
      res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end('{"ok":false,"error":"Payload too large"}');
    }
    chunks.push(ch);
  }
  let body;
  try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"ok":false,"error":"Invalid JSON"}');
  }
  const name = String(body?.name || '').replace(/\s+/g, ' ').trim().slice(0, 32);
  if (!name) {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"ok":false,"error":"Please enter a preset name (1-32 chars)."}');
  }
  const author = String(body?.author || '').replace(/\s+/g, ' ').trim().slice(0, 24);
  let cleanLook;
  try {
    cleanLook = sanitizePublicLook(body?.look);
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ ok: false, error: e?.message || 'Invalid avatar appearance' }));
  }
  const voice = typeof body?.voice === 'string' && /^[FM][1-5]$|^(Aoede|Kore|Leda|Zephyr|Puck|Charon|Fenrir|Orus)$/.test(body.voice) ? body.voice : (cleanLook.voice || '');
  if (voice) cleanLook.voice = voice;

  const existingToken = typeof body?.deleteToken === 'string' ? body.deleteToken.trim() : '';
  const existIdx = publicPresets.findIndex((p) => p.name.toLowerCase() === name.toLowerCase());
  if (existIdx >= 0) {
    const existing = publicPresets[existIdx];
    if (existingToken && existing.deleteToken === existingToken) {
      const updated = { ...existing, name, author: author || existing.author, look: cleanLook, updatedAt: Date.now() };
      publicPresets[existIdx] = updated;
      persistPublicPresets();
      const { deleteToken: tok, ...pubView } = updated;
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify({ ok: true, updated: true, preset: pubView, deleteToken: tok, presets: publicPresetListView() }));
    }
    res.writeHead(409, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"ok":false,"error":"A public preset with that name already exists. Please use a different name."}');
  }

  const deleteToken = randomBytes(16).toString('hex');
  const entry = {
    id: 'pub-' + Date.now().toString(36) + '-' + randomBytes(3).toString('hex'),
    name,
    author,
    look: cleanLook,
    createdAt: Date.now(),
    deleteToken
  };
  publicPresets.unshift(entry);
  if (publicPresets.length > MAX_PUBLIC_PRESETS) publicPresets = publicPresets.slice(0, MAX_PUBLIC_PRESETS);
  persistPublicPresets();
  const { deleteToken: _t, ...pubView } = entry;
  res.writeHead(201, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  return res.end(JSON.stringify({ ok: true, preset: pubView, deleteToken, presets: publicPresetListView() }));
}

async function handleDeletePublicPreset(req, res, id) {
  setBridgeCors(res);
  const idx = publicPresets.findIndex((p) => p.id === id);
  if (idx < 0) {
    res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"ok":false,"error":"Preset not found"}');
  }
  let token = String(req.headers['x-delete-token'] || '').trim();
  if (!token) {
    const chunks = [];
    let total = 0;
    for await (const ch of req) {
      total += ch.length;
      if (total > 4096) break;
      chunks.push(ch);
    }
    try { token = String(JSON.parse(Buffer.concat(chunks).toString('utf8'))?.deleteToken || '').trim(); } catch {}
  }
  if (!token || publicPresets[idx].deleteToken !== token) {
    res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"ok":false,"error":"Only the original publisher can delete this public preset."}');
  }
  publicPresets.splice(idx, 1);
  persistPublicPresets();
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  return res.end(JSON.stringify({ ok: true, presets: publicPresetListView() }));
}

function setBridgeCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Delete-Token');
}

async function handleBridgeSend(req, res) {
  setBridgeCors(res);
  const u = new URL(req.url || '/api/bridge/send', PUBLIC_URL);
  const chunks = [];
  let total = 0;
  for await (const ch of req) {
    total += ch.length;
    if (total > 1536 * 1024) {
      res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end('{"ok":false,"error":"Too large"}');
    }
    chunks.push(ch);
  }
  let payload;
  try { payload = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"ok":false,"error":"Invalid JSON"}');
  }
  const room = getRoom(payload?.room || u.searchParams.get('room'));
  const listeners = activeListenerCount(room);
  const item = pushOutbox(room, payload?.text, { image: payload?.image, imageName: payload?.imageName });
  if (!item) {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"ok":false,"error":"Empty payload"}');
  }
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  return res.end(JSON.stringify({ ok: true, id: item.id, room: room.id, listeners }));
}

function handleBridgeWait(req, res) {
  setBridgeCors(res);
  const u = new URL(req.url || '/api/bridge/wait', PUBLIC_URL);
  const room = getRoom(u.searchParams.get('room'));
  room.lastWaiterTs = Date.now();
  let after = Number(u.searchParams.get('after') || 0);
  if (after > room.outboxSeq) after = room.outboxSeq;
  const pending = room.outboxQueue.filter((x) => x.id > after);
  if (pending.length) {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ ok: true, room: room.id, latestId: room.outboxSeq, items: pending }));
  }
  let done = false;
  const finish = (items) => {
    if (done) return;
    done = true;
    room.lastWaiterTs = Date.now();
    clearTimeout(timer);
    room.outboxWaiters.delete(onItem);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, room: room.id, latestId: room.outboxSeq, items }));
  };
  const onItem = (item) => finish([item]);
  room.outboxWaiters.add(onItem);
  const timer = setTimeout(() => finish([]), 15000);
  req.on('close', () => { done = true; clearTimeout(timer); room.outboxWaiters.delete(onItem); });
}

function broadcastBridge(room, payload) {
  const frame = `event: momo\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of room.sseClients) {
    try { client.write(frame); } catch { room.sseClients.delete(client); }
  }
  return room.sseClients.size;
}

setInterval(() => {
  for (const room of rooms.values()) {
    for (const client of room.sseClients) {
      try { client.write(': ping\n\n'); } catch { room.sseClients.delete(client); }
    }
  }
}, 15000).unref();

async function handleBridgePost(req, res) {
  setBridgeCors(res);
  const u = new URL(req.url || '/api/bridge', PUBLIC_URL);
  const chunks = [];
  let total = 0;
  for await (const ch of req) {
    total += ch.length;
    if (total > 128 * 1024) {
      res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end('{"ok":false,"error":"Payload too large"}');
    }
    chunks.push(ch);
  }
  let payload;
  try {
    payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"ok":false,"error":"Invalid JSON"}');
  }
  if (!payload || typeof payload !== 'object') {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"ok":false,"error":"Expected JSON object"}');
  }
  const room = getRoom(payload.room || u.searchParams.get('room'));
  const clients = broadcastBridge(room, { ...payload, room: room.id, ts: Date.now() });
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  return res.end(JSON.stringify({ ok: true, room: room.id, clients }));
}

function handleEvents(req, res) {
  setBridgeCors(res);
  const u = new URL(req.url || '/api/events', PUBLIC_URL);
  const room = getRoom(u.searchParams.get('room'));
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  res.flushHeaders?.();
  res.write(`event: ready\ndata: ${JSON.stringify({ ok: true, room: room.id })}\n\n`);
  room.sseClients.add(res);
  req.on('close', () => room.sseClients.delete(res));
}

function handleRequest(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'microphone=(self), camera=(self)');

  let pathname;
  try {
    pathname = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    res.writeHead(400);
    return res.end('Bad Request');
  }

  if (req.method === 'OPTIONS' && (pathname.startsWith('/api/bridge') || pathname.startsWith('/api/public-presets') || pathname.startsWith('/api/public-looks') || pathname === '/api/events' || pathname === '/api/synthesize' || pathname === '/api/voice-ready' || pathname === '/healthz')) {
    setBridgeCors(res);
    res.writeHead(204);
    return res.end();
  }

  if (req.method === 'GET' && (pathname === '/api/public-presets' || pathname === '/api/public-looks')) {
    return handleGetPublicPresets(req, res);
  }

  if (req.method === 'POST' && (pathname === '/api/public-presets' || pathname === '/api/public-looks')) {
    handleCreatePublicPreset(req, res);
    return;
  }

  if (req.method === 'DELETE' && (pathname.startsWith('/api/public-presets/') || pathname.startsWith('/api/public-looks/'))) {
    const id = pathname.split('/').pop();
    handleDeletePublicPreset(req, res, id);
    return;
  }

  if (req.method === 'POST' && pathname === '/api/synthesize') {
    handleSynthesize(req, res);
    return;
  }

  if (req.method === 'POST' && pathname === '/api/voice-ready') {
    handleVoiceReady(req, res);
    return;
  }

  if (req.method === 'GET' && pathname === '/api/events') {
    return handleEvents(req, res);
  }

  if (req.method === 'GET' && pathname === '/api/bridge/wait') {
    return handleBridgeWait(req, res);
  }

  if (req.method === 'POST' && pathname === '/api/bridge/send') {
    handleBridgeSend(req, res);
    return;
  }

  if (req.method === 'POST' && pathname === '/api/bridge') {
    handleBridgePost(req, res);
    return;
  }

  if (req.method === 'POST' && pathname === '/api/proxy') {
    handleApiProxy(req, res);
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"error":"Method not allowed"}');
  }

  if (pathname === '/download/momo-web-ai-bridge.zip' || pathname === '/download/momo-bridge.zip') {
    let bridgeVer = '1.2.2';
    try {
      const mf = JSON.parse(readFileSync(resolve(root, 'chrome-bridge', 'manifest.json'), 'utf8'));
      if (mf?.version) bridgeVer = mf.version;
    } catch {}
    const zipName = `momo-web-ai-bridge-v${bridgeVer}.zip`;
    const zipPath = resolve(root, 'dist', zipName);
    if (!existsSync(zipPath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Bridge package not built yet');
    }
    const zst = statSync(zipPath);
    res.writeHead(200, {
      'Content-Type': 'application/zip',
      'Content-Length': zst.size,
      'Content-Disposition': `attachment; filename="${zipName}"`,
      'Cache-Control': 'no-cache'
    });
    if (req.method === 'HEAD') return res.end();
    const s = createReadStream(zipPath);
    s.once('error', () => res.destroy());
    res.once('close', () => s.destroy());
    return s.pipe(res);
  }

  if (pathname === '/healthz' || pathname === '/api/health') {
    setBridgeCors(res);
    const origin = reqOrigin(req);
    const u = new URL(req.url || '/healthz', origin);
    const room = getRoom(u.searchParams.get('room'));
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(req.method === 'HEAD' ? '' : JSON.stringify({
      ok: true,
      app: 'momo-web',
      version: '5.0.1',
      publicUrl: origin,
      port,
      room: room.id,
      activeRooms: rooms.size,
      bridgeClients: room.sseClients.size,
      webTabs: activeListenerCount(room),
      outboxSeq: room.outboxSeq,
      neuralTts: true,
      ttsVoices: NEURAL_VOICES,
      downloadBridge: '/download/momo-web-ai-bridge.zip'
    }));
  }

  if (pathname === '/') pathname = '/index.html';
  if (pathname.includes('\0') || pathname.includes('..') || pathname.includes('\\')) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  const target = resolve(pub, pathname.replace(/^\/+/, ''));
  if (!target.startsWith(pub + sep) || !existsSync(target)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not found');
  }

  const st = statSync(target);
  if (!st.isFile()) {
    res.writeHead(404);
    return res.end('Not found');
  }

  const ext = extname(target).toLowerCase();
  const type = mime[ext] || 'application/octet-stream';
  const isImmutable = pathname.startsWith('/assets/') || pathname.startsWith('/vendor/');
  const isStaticMedia = ext === '.png' || ext === '.jpg' || ext === '.jpeg' || ext === '.webp' || ext === '.svg' || ext === '.ico';
  const cache = isImmutable
    ? 'public, max-age=604800, immutable'
    : isStaticMedia
      ? 'public, max-age=86400'
      : 'no-cache';
  const etag = `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
  const enc = (st.size >= 1024 && COMPRESSIBLE_EXTS.has(ext)) ? pickEncoding(req) : '';

  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { 'ETag': etag, 'Cache-Control': cache, 'Vary': 'Accept-Encoding' });
    return res.end();
  }

  const headers = {
    'Content-Type': type,
    'Cache-Control': cache,
    'ETag': etag,
    'Vary': 'Accept-Encoding'
  };

  if (enc) {
    headers['Content-Encoding'] = enc;
    if (st.size <= COMP_CACHE_MAX_FILE) {
      const buf = getCachedCompressed(target, st.mtimeMs, st.size, enc);
      headers['Content-Length'] = buf.length;
      res.writeHead(200, headers);
      return res.end(req.method === 'HEAD' ? '' : buf);
    }
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    const stream = createReadStream(target);
    const comp = enc === 'br'
      ? createBrotliCompress({ params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 4 } })
      : createGzip({ level: 4 });
    stream.once('error', () => res.destroy());
    comp.once('error', () => res.destroy());
    res.once('close', () => { stream.destroy(); comp.destroy(); });
    return stream.pipe(comp).pipe(res);
  }

  headers['Content-Length'] = st.size;
  res.writeHead(200, headers);

  if (req.method === 'HEAD') return res.end();
  const stream = createReadStream(target);
  stream.once('error', () => res.destroy());
  res.once('close', () => stream.destroy());
  stream.pipe(res);
}

const server = createServer(handleRequest);
// Render load-balancer recommended timeouts (prevent 502 on keep-alive reuse)
server.keepAliveTimeout = 120000;
server.headersTimeout = 125000;
server.listen(port, host, () => {
  console.log(`Momo Web listening on ${PUBLIC_URL} (port ${port})`);
});

function shutdown() {
  server.close(() => process.exit(0));
}
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, shutdown);
}
