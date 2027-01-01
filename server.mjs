import { createServer as createHttpServer } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import { createServer as createNetServer, connect as netConnect } from 'node:net';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { fork } from 'node:child_process';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureLocalTlsCert, getLanIPv4List } from './tls-cert.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const pub = resolve(root, 'public');
const port = Number(process.env.PORT || 10000);
const httpsPort = Number(process.env.HTTPS_PORT || 10443);
const host = process.env.HOST || '0.0.0.0';
const enableLocalHttps = process.env.DISABLE_HTTPS !== '1' && !process.env.RENDER;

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

// === Local Supertonic 3 Neural TTS (F1-F5, M1-M5) + optional Edge Neural fallback ===
const SUPERTONIC_VOICES = ['F1', 'F2', 'F3', 'F4', 'F5', 'M1', 'M2', 'M3', 'M4', 'M5'];
const VOICE_CANDIDATES = [
  process.env.MOMO_VOICE_DIR,
  resolve(root, 'voice'),
  'D:\\ChatGPT-Projects\\AI 아바타 만들기\\voice'
].filter(Boolean);

function findSupertonicDir() {
  const reqFiles = [
    'worker.mjs',
    'node_modules/onnxruntime-node/package.json',
    'supertonic/onnx/vocoder.onnx',
    'supertonic/onnx/vector_estimator.onnx',
    'supertonic/onnx/duration_predictor.onnx',
    'supertonic/onnx/text_encoder.onnx',
    'supertonic/voice_styles/F1.json'
  ];
  for (const dir of VOICE_CANDIDATES) {
    if (reqFiles.every((f) => existsSync(resolve(dir, f)))) return dir;
  }
  return null;
}

const supertonicDir = findSupertonicDir();

class SupertonicEngine {
  constructor(dir) {
    this.dir = dir;
    this.entry = dir ? resolve(dir, 'worker.mjs') : null;
    this.child = null;
    this.jobs = new Map();
    this.seq = 0;
    this.idle = null;
  }
  get available() {
    return !!this.entry;
  }
  launch() {
    const child = fork(this.entry, ['speak'], {
      cwd: this.dir,
      serialization: 'advanced',
      windowsHide: true,
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
      execArgv: []
    });
    this.child = child;
    const end = () => {
      if (child !== this.child) return;
      this.child = null;
      for (const { finish } of this.jobs.values()) finish({ error: true });
    };
    child.on('error', end);
    child.on('exit', end);
    child.on('message', (m) => {
      if (child === this.child) this.jobs.get(m.id)?.finish(m);
    });
  }
  request(input) {
    if (!this.available || this.jobs.size >= 32) return Promise.reject(new Error('voice unavailable'));
    clearTimeout(this.idle);
    if (!this.child) this.launch();
    const id = ++this.seq;
    return new Promise((resolveJob, rejectJob) => {
      const timer = setTimeout(() => {
        this.child?.kill();
        finish({ error: true });
      }, 35000);
      const finish = ({ error, result }) => {
        clearTimeout(timer);
        this.jobs.delete(id);
        if (!this.jobs.size) this.idle = setTimeout(() => this.close(), 300000).unref();
        if (error) rejectJob(new Error('voice unavailable'));
        else resolveJob(result);
      };
      this.jobs.set(id, { finish });
      this.child.send({ id, input }, (err) => {
        if (err && this.jobs.has(id)) finish({ error: true });
      });
    });
  }
  close() {
    clearTimeout(this.idle);
    this.child?.kill();
    this.child = null;
  }
}

const supertonic = new SupertonicEngine(supertonicDir);
process.on('exit', () => supertonic.close());

async function synthesizeEdgeFallback(text, voice, rate) {
  const mod = await import('msedge-tts');
  const { MsEdgeTTS, OUTPUT_FORMAT } = mod;
  const isMale = /^M[1-5]$/.test(voice);
  const edgeVoice = isMale ? 'en-US-BrianMultilingualNeural' : 'ko-KR-SunHiNeural';
  const tts = new MsEdgeTTS();
  await tts.setMetadata(edgeVoice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const pct = Math.round((Math.min(1.25, Math.max(0.8, rate)) - 1) * 100);
  const rateStr = (pct >= 0 ? '+' : '') + pct + '%';
  const { audioStream } = tts.toStream(text, { rate: rateStr });
  const bufs = [];
  for await (const chunk of audioStream) bufs.push(chunk);
  return { buf: Buffer.concat(bufs), type: 'audio/mpeg' };
}

async function handleVoiceReady(req, res) {
  setBridgeCors(res);
  if (!supertonic.available) {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ ok: false, localTts: false }));
  }
  try {
    await supertonic.request(null);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ ok: true, localTts: true }));
  } catch {
    res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"ok":false,"error":"voice unavailable"}');
  }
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
  const text = String(data?.text || '').trim().slice(0, 120);
  const voice = typeof data?.voice === 'string' && /^[FM][1-5]$/.test(data.voice) ? data.voice : 'F2';
  const rate = Number.isFinite(Number(data?.rate)) ? Math.min(1.25, Math.max(0.8, Number(data.rate))) : 1;
  if (!text) {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"error":"빈 텍스트입니다."}');
  }
  if (supertonic.available) {
    try {
      const wav = await supertonic.request({ text, voice, rate });
      const buf = Buffer.isBuffer(wav) ? wav : Buffer.from(wav);
      res.writeHead(200, {
        'Content-Type': 'audio/wav',
        'Content-Length': buf.length,
        'Cache-Control': 'no-store'
      });
      return res.end(buf);
    } catch (e) {
      console.warn('Supertonic synthesis failed, trying fallback:', e?.message || e);
    }
  }
  try {
    const { buf, type } = await synthesizeEdgeFallback(text, voice, rate);
    if (buf.length > 256) {
      res.writeHead(200, {
        'Content-Type': type,
        'Content-Length': buf.length,
        'Cache-Control': 'no-store'
      });
      return res.end(buf);
    }
  } catch {}
  res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
  return res.end('{"error":"음성 합성을 사용할 수 없습니다."}');
}

const ALLOWED_PROXY_HOSTS = new Set([
  'api.deepseek.com',
  'api.openai.com',
  'api.anthropic.com',
  'api.x.ai',
  'api.groq.com',
  'openrouter.ai',
  'generativelanguage.googleapis.com',
  'localhost',
  '127.0.0.1'
]);

async function handleApiProxy(req, res) {
  const chunks = [];
  let total = 0;
  for await (const ch of req) {
    total += ch.length;
    if (total > 512 * 1024) {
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
  if (!['http:', 'https:'].includes(parsed.protocol) || !ALLOWED_PROXY_HOSTS.has(parsed.hostname.toLowerCase())) {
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

function pushOutbox(room, text) {
  const item = { id: ++room.outboxSeq, text: String(text || '').trim(), ts: Date.now() };
  if (!item.text) return null;
  room.outboxQueue.push(item);
  if (room.outboxQueue.length > 30) room.outboxQueue.shift();
  for (const w of room.outboxWaiters) {
    room.outboxWaiters.delete(w);
    w(item);
  }
  return item;
}

async function handleBridgeSend(req, res) {
  setBridgeCors(res);
  const u = new URL(req.url || '/api/bridge/send', 'http://localhost');
  const chunks = [];
  let total = 0;
  for await (const ch of req) {
    total += ch.length;
    if (total > 64 * 1024) {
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
  const item = pushOutbox(room, payload?.text);
  if (!item) {
    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end('{"ok":false,"error":"Empty text"}');
  }
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  return res.end(JSON.stringify({ ok: true, id: item.id, room: room.id, listeners }));
}

function handleBridgeWait(req, res) {
  setBridgeCors(res);
  const u = new URL(req.url || '/api/bridge/wait', 'http://localhost');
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
}, 20000).unref();

function setBridgeCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
}

async function handleBridgePost(req, res) {
  setBridgeCors(res);
  const u = new URL(req.url || '/api/bridge', 'http://localhost');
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
  const u = new URL(req.url || '/api/events', 'http://localhost');
  const room = getRoom(u.searchParams.get('room'));
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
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

  if (req.method === 'OPTIONS' && (pathname.startsWith('/api/bridge') || pathname === '/api/events' || pathname === '/api/synthesize' || pathname === '/api/voice-ready' || pathname === '/healthz')) {
    setBridgeCors(res);
    res.writeHead(204);
    return res.end();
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
    let bridgeVer = '1.2.1';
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
    const u = new URL(req.url || '/healthz', 'http://localhost');
    const room = getRoom(u.searchParams.get('room'));
    const isPublicWeb = !!process.env.RENDER;
    const publicUrl = isPublicWeb ? (process.env.RENDER_EXTERNAL_URL || 'https://momo-3d-avatar.onrender.com').replace(/\/+$/, '') : null;
    const lanIps = isPublicWeb ? [] : getLanIPv4List();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(req.method === 'HEAD' ? '' : JSON.stringify({
      ok: true,
      app: 'momo-web',
      version: '4.3.1',
      isPublicWeb,
      publicUrl,
      port,
      httpsPort: enableLocalHttps ? httpsPort : null,
      room: room.id,
      activeRooms: rooms.size,
      bridgeClients: room.sseClients.size,
      webTabs: activeListenerCount(room),
      outboxSeq: room.outboxSeq,
      localTts: supertonic.available,
      ttsVoices: SUPERTONIC_VOICES,
      lanIps,
      lanUrls: lanIps.map((ip) => `https://${ip}:${port}`),
      httpLanUrls: lanIps.map((ip) => `http://${ip}:${port}`),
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
  const cache = (pathname.startsWith('/assets/') || pathname.startsWith('/vendor/')) ? 'public, max-age=604800, immutable' : 'no-cache';
  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': st.size,
    'Cache-Control': cache
  });

  if (req.method === 'HEAD') return res.end();
  const stream = createReadStream(target);
  stream.once('error', () => res.destroy());
  res.once('close', () => stream.destroy());
  stream.pipe(res);
}

const httpServer = createHttpServer(handleRequest);
let httpsServer = null;
let muxServer = null;

if (enableLocalHttps) {
  try {
    const { key, cert, ips } = ensureLocalTlsCert(root);
    httpsServer = createHttpsServer({ key, cert }, handleRequest);

    httpServer.listen(0, '127.0.0.1', () => {
      const internalHttpPort = httpServer.address().port;
      httpsServer.listen(httpsPort, host, () => {
        const internalHttpsPort = httpsServer.address().port;
        muxServer = createNetServer((client) => {
          client.once('data', (chunk) => {
            const targetPort = chunk[0] === 0x16 ? internalHttpsPort : internalHttpPort;
            const upstream = netConnect(targetPort, '127.0.0.1');
            upstream.on('error', () => client.destroy());
            client.on('error', () => upstream.destroy());
            upstream.write(chunk);
            client.pipe(upstream);
            upstream.pipe(client);
          });
          client.on('error', () => {});
        });
        muxServer.listen(port, host, () => {
          console.log(`Momo Web listening (HTTP + HTTPS) on http://localhost:${port}`);
          for (const ip of ips) {
            console.log(`Momo Web LAN HTTPS (PC/Mobile Mic OK): https://${ip}:${port} (alias :${httpsPort})`);
          }
        });
      });
    });
  } catch (e) {
    console.warn('Local HTTPS disabled:', e?.message || e);
    httpServer.listen(port, host, () => {
      console.log(`Momo Web HTTP listening on http://localhost:${port}`);
    });
  }
} else {
  httpServer.listen(port, host, () => {
    console.log(`Momo Web HTTP listening on http://localhost:${port}`);
  });
}

function shutdown() {
  supertonic.close();
  if (muxServer) muxServer.close(() => {});
  if (httpsServer) httpsServer.close(() => {});
  httpServer.close(() => process.exit(0));
}
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, shutdown);
}
