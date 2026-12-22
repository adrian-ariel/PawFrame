// main.js
// Processo principal do Electron com DUAS janelas:
// 1) Painel de controle (index.html)
// 2) Janela flutuante transparente de captura para o OBS (overlay.html)
// Dependências: apenas "electron" e "ws".

const path = require("path");
const { app, BrowserWindow, ipcMain, globalShortcut, screen } = require("electron");
const { WebSocketServer } = require("ws");

const WS_PORT = 8787;
const WS_PATH = "/ws";
const TOGGLE_SHORTCUT = "CommandOrControl+Shift+O";

let panelWindow = null;
let overlayWindow = null;
let wss = null;
let isClickThrough = true;

// Cria o servidor WebSocket local para distribuir eventos em ws://127.0.0.1:8787/ws
function startWebSocketServer() {
  if (wss) return;
  wss = new WebSocketServer({ host: "127.0.0.1", port: WS_PORT, path: WS_PATH });

  wss.on("connection", (ws) => {
    ws.on("message", (raw) => {
      // Retransmite qualquer evento recebido para os demais clientes conectados (ex.: overlay.js / OBS)
      wss.clients.forEach((client) => {
        if (client !== ws && client.readyState === 1) {
          client.send(raw.toString());
        }
      });
    });
  });

  wss.on("error", (err) => {
    console.error("[WS] Erro no servidor WebSocket:", err.message);
  });
}

// Cria a janela principal do painel de controle (index.html)
function createPanelWindow() {
  panelWindow = new BrowserWindow({
    width: 1180,
    height: 760,
    minWidth: 920,
    minHeight: 620,
    backgroundColor: "#121212",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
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
  const width = 460;
  const height = 280;

  overlayWindow = new BrowserWindow({
    width,
    height,
    x: Math.round(workArea.x + workArea.width - width - 24),
    y: Math.round(workArea.y + workArea.height - height - 24),
    transparent: true,
    frame: false,
    resizable: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    backgroundColor: "#00000000",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // Mantém sempre acima de jogos/apps em tela cheia (quando suportado pelo SO)
  overlayWindow.setAlwaysOnTop(true, "screen-saver");
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  // Aplica click-through para os cliques atravessarem a janela
  overlayWindow.setIgnoreMouseEvents(isClickThrough, { forward: true });

  overlayWindow.loadFile(path.join(__dirname, "overlay.html"));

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
        overlayWindow.setSize(Math.round(460 * clamped), Math.round(280 * clamped));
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
app.whenReady().then(() => {
  startWebSocketServer();
  registerIpcHandlers();
  createPanelWindow();
  createOverlayWindow();

  // Atalho global para mostrar/esconder o overlay
  globalShortcut.register(TOGGLE_SHORTCUT, () => {
    toggleOverlayVisibility();
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createPanelWindow();
    }
  });
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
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
