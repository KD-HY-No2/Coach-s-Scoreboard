// Coach's Scoreboard server.
// 1) Serves the app's files.
// 2) Passes messages between a scoreboard and its phone remotes ("rooms").
//    Nothing is saved here: scores live on the coach's devices. Rooms exist only in memory
//    while devices are connected.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT) || 8080;
const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');

// ---------- static files ----------
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.svg', '.json', '.webmanifest', '.txt']);
const fileCache = new Map(); // path -> { body, gzip, type }

function readFile(filePath) {
  if (fileCache.has(filePath)) return fileCache.get(filePath);
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    return null;
  }
  if (!stat.isFile()) return null;
  const ext = path.extname(filePath);
  const body = fs.readFileSync(filePath);
  const entry = {
    body,
    gzip: COMPRESSIBLE.has(ext) ? zlib.gzipSync(body) : null,
    type: TYPES[ext] ?? 'application/octet-stream',
  };
  fileCache.set(filePath, entry);
  return entry;
}

function cacheHeader(urlPath) {
  if (urlPath.startsWith('/assets/')) return 'public, max-age=31536000, immutable'; // fingerprinted, never change
  return 'no-cache'; // index.html, service worker, manifest: always check for updates
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405).end();
    return;
  }
  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (urlPath === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
    return;
  }
  let filePath = path.join(DIST, urlPath);
  if (!filePath.startsWith(DIST)) {
    res.writeHead(404).end();
    return;
  }
  let file = readFile(filePath) ?? (urlPath.endsWith('/') ? readFile(path.join(filePath, 'index.html')) : null);
  if (!file) {
    // Unknown page: send the app (it handles its own screens). Missing files with an extension are a real 404.
    if (path.extname(urlPath)) {
      res.writeHead(404).end('Not found');
      return;
    }
    urlPath = '/index.html';
    file = readFile(path.join(DIST, 'index.html'));
    if (!file) {
      res.writeHead(500).end('App not built');
      return;
    }
  }
  const useGzip = file.gzip && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
  const body = useGzip ? file.gzip : file.body;
  res.writeHead(200, {
    'Content-Type': file.type,
    'Content-Length': body.length,
    'Cache-Control': cacheHeader(urlPath),
    'X-Content-Type-Options': 'nosniff',
    ...(useGzip ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : {}),
  });
  res.end(req.method === 'HEAD' ? undefined : body);
});

// ---------- remote rooms ----------
/** room code -> { hosts: Set<WebSocket>, remotes: Set<WebSocket> } */
const rooms = new Map();
const ROOM_RE = /^[A-Z0-9]{6}$/;
const MAX_REMOTES_PER_ROOM = 10;

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 512 * 1024 });

function send(ws, msg) {
  if (ws.readyState === ws.OPEN) ws.send(typeof msg === 'string' ? msg : JSON.stringify(msg));
}

function announce(room) {
  const r = rooms.get(room);
  if (!r) return;
  for (const h of r.hosts) send(h, { type: 'peers', remotes: r.remotes.size });
  for (const m of r.remotes) send(m, { type: 'host', online: r.hosts.size > 0 });
}

wss.on('connection', (ws, req) => {
  const params = new URL(req.url ?? '', 'http://x').searchParams;
  const room = params.get('room') ?? '';
  const role = params.get('role');
  if (!ROOM_RE.test(room) || (role !== 'host' && role !== 'remote')) {
    ws.close(1008, 'bad room');
    return;
  }
  if (!rooms.has(room)) rooms.set(room, { hosts: new Set(), remotes: new Set() });
  const r = rooms.get(room);
  if (role === 'remote' && r.remotes.size >= MAX_REMOTES_PER_ROOM) {
    ws.close(1013, 'room full');
    return;
  }
  (role === 'host' ? r.hosts : r.remotes).add(ws);
  ws.isAlive = true;
  ws.on('pong', () => (ws.isAlive = true));
  announce(room);

  ws.on('message', (data, isBinary) => {
    if (isBinary) return;
    const text = data.toString();
    // Board -> all remotes; remote -> board(s). Messages are passed through as-is.
    const targets = role === 'host' ? r.remotes : r.hosts;
    for (const t of targets) send(t, text);
  });

  ws.on('close', () => {
    r.hosts.delete(ws);
    r.remotes.delete(ws);
    if (r.hosts.size === 0 && r.remotes.size === 0) rooms.delete(room);
    else announce(room);
  });
});

// Keep connections alive through proxies, and clean up phones that vanished.
const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 25_000);
wss.on('close', () => clearInterval(heartbeat));

server.listen(PORT, () => console.log(`Coach's Scoreboard listening on :${PORT}`));

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    for (const ws of wss.clients) ws.close(1001, 'server restarting');
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  });
}
