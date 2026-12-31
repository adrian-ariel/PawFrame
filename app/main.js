// main.js
// Processo principal do Electron com DUAS janelas:
// 1) Painel de controle (index.html)
// 2) Janela flutuante transparente de captura para o OBS (overlay.html)
// Dependências: apenas "electron" e "ws".

const path = require("path");
const {
  app,
  BrowserWindow,
  ipcMain,
  globalShortcut,
  screen,
  clipboard,
} = require("electron");
const { WebSocketServer } = require("ws");
const express = require("express");
const http = require("http");
const fs = require("fs");
const { spawn } = require("child_process");
// Keep the old data directory so existing preferences survive the rename.
const smokeProfile = !app.isPackaged && process.env.PROFRAME_TEST_USER_DATA;
if (smokeProfile) fs.mkdirSync(smokeProfile, { recursive: true });
app.setPath("userData", smokeProfile || path.join(app.getPath("appData"), "pawframe"));
app.setName("ProFrame");

const testPort = !app.isPackaged && Number(process.env.PROFRAME_TEST_PORT);
const WS_PORT = testPort >= 1024 && testPort <= 65535 ? testPort : 8787;
const WS_PATH = "/ws";
const TOGGLE_SHORTCUT = "CommandOrControl+Shift+O";

let panelWindow = null;
let overlayWindow = null;
let wss = null;
let isClickThrough = true;
let httpServer = null;
let hookProcess = null;
let hookReady = false;
let hookRetry = null, hookFailures = 0, quitting = false, hookError = "";
let lastInputAt = 0;
let pauseShortcut = "CommandOrControl+Shift+P";
let currentConfig = { paused: false };
let preferences = null, saveTimer = null;
function preferencesPath() { return path.join(app.getPath("userData"), "proframe-preferences.json"); }
function savePreferences() {
  if (!preferences) return;
  try {
    fs.mkdirSync(path.dirname(preferencesPath()), { recursive: true });
    const temp = preferencesPath() + ".tmp";
    fs.writeFileSync(temp, JSON.stringify(preferences, null, 2), "utf8");
    fs.renameSync(temp, preferencesPath());
  } catch (error) { console.error("Falha ao salvar preferências:", error.message); }
}

// Cria o servidor WebSocket local para distribuir eventos em ws://127.0.0.1:8787/ws
function startWebSocketServer() {
  if (wss) return;
  const web = express();
  web.enable("strict routing");
  web.get("/overlay", (_, res) => res.redirect("/overlay/"));
  web.get("/overlay/", (_req, res) =>
    res.sendFile(path.join(__dirname, "overlay.html")),
  );
  web.get("/overlay/overlay.js", (_req, res) =>
    res.sendFile(path.join(__dirname, "overlay.js")),
  );
  for (const file of ["keyboard.js", "catalog.js", "scene.js"])
    web.get("/overlay/" + file, (_req, res) => res.sendFile(path.join(__dirname, file)));
  web.get("/overlay/overlay.css", (_req, res) =>
    res.sendFile(path.join(__dirname, "overlay.css")),
  );
  web.use("/overlay/assets", express.static(path.join(__dirname, "assets")));
  httpServer = http.createServer(web);
  wss = new WebSocketServer({
    server: httpServer,
    path: WS_PATH,
    verifyClient: ({ origin }) => origin === `http://127.0.0.1:${WS_PORT}`,
  });
  httpServer.on("error", () => {
    require("electron").dialog.showErrorBox(
      "ProFrame",
      "Não foi possível abrir a porta local 8787. Verifique se o ProFrame já está aberto.",
    );
    app.quit();
  });
  httpServer.listen(WS_PORT, "127.0.0.1");

  wss.on("connection", (ws) => {
    ws.send(JSON.stringify({ type: "config", payload: currentConfig }));
  });

  wss.on("error", (err) => {
    console.error("[WS] Erro no servidor WebSocket:", err.message);
  });
}

function startInputHook() {
  if (quitting || hookProcess) return;
  const exe = app.isPackaged
    ? path.join(process.resourcesPath, "input-hook", "InputHook.exe")
    : path.join(__dirname, "..", "input-hook", "bin", "InputHook.exe");
  if (!fs.existsSync(exe)) {
    hookError = "Executável de captura ausente. Reinstale o aplicativo.";
    console.warn(hookError);
    return;
  }
  function retry() {
    hookReady = false;
    hookProcess = null;
    if (quitting || hookRetry) return;
    const delay = Math.min(30000, 1000 * 2 ** Math.min(hookFailures++, 5));
    hookRetry = setTimeout(() => { hookRetry = null; startInputHook(); }, delay);
  }
  hookProcess = spawn(exe, [], {
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let pending = "";
  hookProcess.stdout.on("data", (chunk) => {
    pending += chunk.toString();
    const lines = pending.split("\n");
    pending = lines.pop();
    for (const line of lines) {
      try {
        const event = JSON.parse(line);
        if (event.type === "ready") {
          hookReady = true;
          hookFailures = 0;
          hookError = "";
          continue;
        }
        if (currentConfig.paused) continue;
        if (["keydown", "mousedown", "mousewheel"].includes(event.type)) lastInputAt = Date.now();
        if (event.type === "mousemove") {
          const point = screen.screenToDipPoint({ x: event.x, y: event.y });
          const b = screen.getDisplayNearestPoint(point).bounds;
          event.x = (point.x - b.x) / b.width;
          event.y = (point.y - b.y) / b.height;
        } else if (event.type.startsWith("mouse")) {
          delete event.x;
          delete event.y;
        } else if (!event.type.startsWith("key")) continue;
        if (
          (event.type.startsWith("key") &&
            currentConfig.keyboardHook === false) ||
          (event.type.startsWith("mouse") && currentConfig.mouseHook === false)
        )
          continue;
        if (typeof event.button === "string")
          event.button = { left: 0, middle: 1, right: 2, x1: 3, x2: 4 }[event.button];
        for (const client of wss.clients)
          if (client.readyState === 1) client.send(JSON.stringify(event));
      } catch (_) {
        /* Ignore malformed helper output. */
      }
    }
  });
  hookProcess.stderr.on("data", (data) =>
    console.error("Captura de entrada:", data.toString().trim()),
  );
  hookProcess.on("error", (error) => {
    hookError = error.message;
    console.error("Erro na captura de entrada:", error.message);
    retry();
  });
  hookProcess.on("exit", (code) => {
    if (!quitting) hookError = "Captura interrompida (" + code + "). Tentando novamente.";
    retry();
  });
}

function setPauseShortcut(accelerator) {
  const allowed = ["CommandOrControl+Shift+P", "CommandOrControl+Shift+F9", "CommandOrControl+Shift+F10", "CommandOrControl+Shift+F11"];
  if (!allowed.includes(accelerator) || accelerator === pauseShortcut) return true;
  if (!globalShortcut.register(accelerator, togglePause)) return false;
  globalShortcut.unregister(pauseShortcut);
  pauseShortcut = accelerator;
  return true;
}
function togglePause() {
  currentConfig.paused = !currentConfig.paused;
  const message = JSON.stringify({ type: "config", payload: currentConfig });
  if (wss) for (const client of wss.clients) if (client.readyState === 1) client.send(message);
  if (panelWindow && !panelWindow.isDestroyed())
    panelWindow.webContents.send("overlay:paused", currentConfig.paused);
}

// Cria a janela principal do painel de controle (index.html)
function createPanelWindow() {
  panelWindow = new BrowserWindow({
    width: 1200,
    height: 840,
    minWidth: 920,
    minHeight: 620,
    backgroundColor: "#121212",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  panelWindow.loadFile(path.join(__dirname, "index.html"));

  panelWindow.on("closed", () => {
    panelWindow = null;
    if (overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.close();
    }
  });
}

// Cria a janela flutuante transparente do overlay (overlay.html)
function createOverlayWindow() {
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.show();
    return overlayWindow;
  }

  const { workArea } = screen.getPrimaryDisplay();
  const width = Math.round(460 * (currentConfig.scale || 1));
  const height = Math.round((width * 354) / 612);

  overlayWindow = new BrowserWindow({
    width,
    height,
    x: Math.round(workArea.x + workArea.width - width - 24),
    y: Math.round(workArea.y + workArea.height - height - 24),
    transparent: true,
    frame: false,
    resizable: true,
    alwaysOnTop: true,
    skipTaskbar: false,
    title: "ProFrame Overlay",
    hasShadow: false,
    backgroundColor: "#00000000",
    webPreferences: {
      backgroundThrottling: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Mantém sempre acima de jogos/apps em tela cheia (quando suportado pelo SO)
  overlayWindow.setAlwaysOnTop(
    currentConfig.alwaysOnTop ?? true,
    "screen-saver",
  );
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  // Aplica click-through para os cliques atravessarem a janela
  overlayWindow.setIgnoreMouseEvents(currentConfig.clickThrough ?? false, {
    forward: true,
  });

  overlayWindow.loadURL(`http://127.0.0.1:${WS_PORT}/overlay/?window=1`);

  overlayWindow.on("closed", () => {
    overlayWindow = null;
  });

  return overlayWindow;
}

// Alterna visibilidade da janela de overlay
function toggleOverlayVisibility() {
  if (!overlayWindow || overlayWindow.isDestroyed()) {
    createOverlayWindow();
    return true;
  }
  if (overlayWindow.isVisible()) {
    overlayWindow.hide();
    return false;
  }
  overlayWindow.show();
  return true;
}

// Registra canais IPC entre painel e overlay
function registerIpcHandlers() {
  ipcMain.handle("preferences:read", () => {
    try { return JSON.parse(fs.readFileSync(preferencesPath(), "utf8")); }
    catch { return null; }
  });
  ipcMain.handle("preferences:write", (_event, value) => {
    if (!value || typeof value !== "object" || JSON.stringify(value).length > 1000000) return false;
    preferences = value;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(savePreferences, 300);
    return true;
  });
  ipcMain.handle("overlay:status", () => ({
    visible: !!overlayWindow?.isVisible(),
    hookAvailable: hookReady,
    hookError,
    lastInputAt,
    pauseShortcut,
    url: `http://127.0.0.1:${WS_PORT}/overlay/`,
  }));
  ipcMain.handle("overlay:copy-url", () => {
    clipboard.writeText(`http://127.0.0.1:${WS_PORT}/overlay/`);
    return true;
  });
  ipcMain.handle("overlay:open", () => {
    createOverlayWindow();
    return { ok: true };
  });

  ipcMain.handle("overlay:close", () => {
    if (overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.hide();
    }
    return { ok: true };
  });

  ipcMain.handle("overlay:set-click-through", (_event, enabled) => {
    isClickThrough = Boolean(enabled);
    if (overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.setIgnoreMouseEvents(isClickThrough, { forward: true });
    }
    return { ok: true, clickThrough: isClickThrough };
  });

  ipcMain.handle("overlay:send-config", (_event, config) => {
    if (!config || typeof config !== "object") return { ok: false };
    const shortcutOk = !config.pauseShortcut || setPauseShortcut(config.pauseShortcut);
    if (!shortcutOk) config = { ...config, pauseShortcut };
    currentConfig = { ...currentConfig, ...config };

    // Aplica propriedades nativas da janela quando presentes
    if (overlayWindow && !overlayWindow.isDestroyed()) {
      if (typeof config.alwaysOnTop === "boolean") {
        overlayWindow.setAlwaysOnTop(config.alwaysOnTop, "screen-saver");
      }
      if (typeof config.clickThrough === "boolean") {
        isClickThrough = config.clickThrough;
        overlayWindow.setIgnoreMouseEvents(isClickThrough, { forward: true });
      }
      if (typeof config.scale === "number") {
        const clamped = Math.max(0.5, Math.min(2, config.scale));
        overlayWindow.setSize(
          Math.round(460 * clamped),
          Math.round((460 * clamped * 354) / 612),
        );
      }
      // Repassa configuração para o overlay.js via IPC
      overlayWindow.webContents.send("overlay:input-event", { config });
    }

    // Também envia para clientes WebSocket (ex.: Browser Source direto no OBS)
    if (wss) {
      const msg = JSON.stringify({ type: "config", payload: currentConfig });
      wss.clients.forEach((client) => {
        if (client.readyState === 1) client.send(msg);
      });
    }

    return { ok: true, shortcutOk, pauseShortcut };
  });
}

// Inicialização do app
if (!app.requestSingleInstanceLock()) app.quit();
else
  app.whenReady().then(() => {
    startWebSocketServer();
    startInputHook();
    registerIpcHandlers();
    createPanelWindow();

    // Atalho global para mostrar/esconder o overlay
    globalShortcut.register(TOGGLE_SHORTCUT, () => {
      toggleOverlayVisibility();
    });
    globalShortcut.register(pauseShortcut, togglePause);

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createPanelWindow();
      }
    });
  });

app.on("will-quit", () => {
  quitting = true;
  clearTimeout(saveTimer);
  savePreferences();
  if (hookRetry) clearTimeout(hookRetry);
  globalShortcut.unregisterAll();
  if (hookProcess) hookProcess.kill();
  if (httpServer) httpServer.close();
  if (wss) {
    wss.close();
    wss = null;
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
