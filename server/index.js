const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { WebSocketServer } = require('ws');
const { spawn } = require('child_process');

const PORT = process.env.PORT ? Number(process.env.PORT) : 8787;
const HOST = process.env.HOST || '127.0.0.1';
const ROOT = path.resolve(__dirname, '..');

const app = express();
app.use(express.json({ limit: '1mb' }));

// static
app.use('/overlay', express.static(path.join(ROOT, 'overlay')));
app.use('/control', express.static(path.join(ROOT, 'control')));
app.use('/assets', express.static(path.join(ROOT, 'assets')));
app.use('/shared', express.static(path.join(ROOT, 'shared')));

app.get('/', (_req, res) => res.redirect('/control/'));

app.get('/api/health', (_req, res) => res.json({ ok: true, name: 'Anime Stream Overlay' }));

// config persistence
const CONFIG_PATH = path.join(ROOT, 'config.json');
const defaultConfig = {
  overlay: {
    width: 900,
    height: 500,
    bgTransparent: true,
    showKeyboard: true,
    showMouseTrail: true,
    scale: 1,
    clickThroughHint: true
  },
  characters: [
    { id: 'iggy', name: 'Iggy', enabled: true, x: 120, y: 260, scale: 1, speed: 1.0, mood: 'idle', mirror: false },
    { id: 'jotaro', name: 'Jotaro Kujo', enabled: true, x: 420, y: 240, scale: 1, speed: 1.0, mood: 'idle', mirror: false }
  ],
  activeKeysDisplay: true,
  theme: 'jojo'
};

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const raw = fs.readFileSync(CONFIG_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      return { ...defaultConfig, ...parsed, overlay: { ...defaultConfig.overlay, ...(parsed.overlay||{}) } };
    }
  } catch (e) {
    console.error('config load error', e.message);
  }
  return JSON.parse(JSON.stringify(defaultConfig));
}
function saveConfig(cfg) {
  try { fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2), 'utf8'); } catch (e) { console.error('config save error', e.message); }
}

let config = loadConfig();

app.get('/api/config', (_req, res) => res.json(config));
app.post('/api/config', (req, res) => {
  config = { ...config, ...(req.body || {}) };
  saveConfig(config);
  broadcast({ type: 'config', config });
  res.json({ ok: true, config });
});

app.get('/api/obs-url', (req, res) => {
  const host = req.headers.host || `${HOST}:${PORT}`;
  const proto = req.headers['x-forwarded-proto'] || 'http';
  const url = `${proto}://${host}/overlay/?obs=1&transparent=1`;
  res.json({ url, width: config.overlay.width, height: config.overlay.height });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

function broadcast(msg) {
  const data = JSON.stringify(msg);
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      try { client.send(data); } catch {}
    }
  }
}

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'hello', config }));
  ws.on('message', (buf) => {
    let msg;
    try { msg = JSON.parse(buf.toString()); } catch { return; }
    if (!msg || !msg.type) return;
    // control -> overlay messages
    if (msg.type === 'config') {
      config = { ...config, ...msg.config, overlay: { ...config.overlay, ...((msg.config||{}).overlay||{}) } };
      saveConfig(config);
      broadcast({ type: 'config', config });
      return;
    }
    if (msg.type === 'action') {
      // forward actions like spawn character, trigger animation, reset
      broadcast(msg);
      return;
    }
    if (msg.type === 'ping') {
      ws.send(JSON.stringify({ type: 'pong', t: Date.now() }));
      return;
    }
    // allow manual input injection from control panel (for testing)
    if (['keydown','keyup','mousemove','mousedown','mouseup','wheel'].includes(msg.type)) {
      broadcast(msg);
      return;
    }
  });
});

// ---- Global input hook (Windows .NET helper) ----
let hookProc = null;
let hookRestartTimer = null;

function resolveHookExe() {
  const candidates = [
    path.join(ROOT, 'input-hook', 'bin', 'InputHook.exe'),
    path.join(ROOT, 'input-hook', 'bin', 'Release', 'net8.0-windows', 'InputHook.exe'),
    path.join(ROOT, 'input-hook', 'bin', 'Debug', 'net8.0-windows', 'InputHook.exe'),
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  return null;
}

function startHook() {
  const exe = resolveHookExe();
  if (!exe) {
    console.log('[hook] InputHook.exe not found. Build it with: npm run build:hook');
    console.log('[hook] Overlay will still work with manual/test events and in-browser mouse/keyboard.');
    return;
  }
  if (hookProc) return;
  console.log('[hook] starting', exe);
  hookProc = spawn(exe, [], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let buffer = '';
  hookProc.stdout.on('data', (chunk) => {
    buffer += chunk.toString('utf8');
    let idx;
    while ((idx = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (!line) continue;
      try {
        const evt = JSON.parse(line);
        if (evt && evt.type) broadcast(evt);
      } catch {}
    }
  });
  hookProc.stderr.on('data', (d) => {
    const s = d.toString('utf8').trim();
    if (s) console.log('[hook err]', s);
  });
  hookProc.on('exit', (code) => {
    console.log('[hook] exited', code);
    hookProc = null;
    clearTimeout(hookRestartTimer);
    hookRestartTimer = setTimeout(startHook, 2000);
  });
}

function stopHook() {
  clearTimeout(hookRestartTimer);
  if (hookProc) {
    try { hookProc.kill(); } catch {}
    hookProc = null;
  }
}

server.listen(PORT, HOST, () => {
  const url = `http://${HOST}:${PORT}`;
  console.log(`Anime Stream Overlay running at ${url}`);
  console.log(`Control panel: ${url}/control/`);
  console.log(`OBS overlay:   ${url}/overlay/?obs=1&transparent=1`);
  startHook();
});

process.on('SIGINT', () => { stopHook(); process.exit(0); });
process.on('SIGTERM', () => { stopHook(); process.exit(0); });
