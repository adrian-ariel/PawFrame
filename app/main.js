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
// Preserve the existing preference directory when the product is renamed.
app.setName("pawframe");

const WS_PORT = 8787;
const WS_PATH = "/ws";
const TOGGLE_SHORTCUT = "CommandOrControl+Shift+O";

let panelWindow = null;
let overlayWindow = null;
let wss = null;
let isClickThrough = true;
let httpServer = null;
let hookProcess = null;
let hookReady = false;
let currentConfig = { paused: true };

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
  const exe = app.isPackaged
    ? path.join(process.resourcesPath, "input-hook", "InputHook.exe")
    : path.join(__dirname, "..", "input-hook", "bin", "InputHook.exe");
  if (!fs.existsSync(exe)) {
    console.warn("Captura global indisponível: execute npm run build:hook.");
    return;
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
          continue;
        }
        if (currentConfig.paused) continue;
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
          event.button = { left: 0, middle: 1, right: 2 }[event.button];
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
    hookReady = false;
    console.error("Erro na captura de entrada:", error.message);
  });
  hookProcess.on("exit", () => {
    hookReady = false;
    hookProcess = null;
  });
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
  ipcMain.handle("overlay:status", () => ({
    visible: !!overlayWindow?.isVisible(),
    hookAvailable: hookReady,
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
      const msg = JSON.stringify({ type: "config", payload: config });
      wss.clients.forEach((client) => {
        if (client.readyState === 1) client.send(msg);
      });
    }

    return { ok: true };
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
    globalShortcut.register("CommandOrControl+Shift+P", () => {
      currentConfig.paused = !currentConfig.paused;
      const message = JSON.stringify({
        type: "config",
        payload: currentConfig,
      });
      if (wss)
        for (const client of wss.clients)
          if (client.readyState === 1) client.send(message);
      if (panelWindow && !panelWindow.isDestroyed())
        panelWindow.webContents.send("overlay:paused", currentConfig.paused);
    });

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createPanelWindow();
      }
    });
  });

app.on("will-quit", () => {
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
