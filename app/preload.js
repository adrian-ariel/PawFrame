// preload.js
// Expõe uma API segura para o painel (index.html) e para o overlay (overlay.html)
// usando contextBridge, sem habilitar nodeIntegration no renderer.

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("overlayAPI", {
  readPreferences: () => ipcRenderer.invoke("preferences:read"),
  writePreferences: (value) => ipcRenderer.invoke("preferences:write", value),
  // Abre ou mostra a janela flutuante transparente do overlay
  openOverlay: () => ipcRenderer.invoke("overlay:open"),

  // Fecha ou esconde a janela flutuante do overlay
  closeOverlay: () => ipcRenderer.invoke("overlay:close"),
  hideOverlay: () => ipcRenderer.invoke("overlay:close"),
  updateSettings: (config) => ipcRenderer.invoke("overlay:send-config", config),
  getStatus: () => ipcRenderer.invoke("overlay:status"),
  copyUrl: () => ipcRenderer.invoke("overlay:copy-url"),
  onPaused: (callback) =>
    ipcRenderer.on("overlay:paused", (_event, paused) => callback(paused)),

  // Ativa/desativa o modo click-through (cliques atravessam o overlay)
  setClickThrough: (enabled) =>
    ipcRenderer.invoke("overlay:set-click-through", Boolean(enabled)),

  // Escuta eventos de input (teclado/mouse) ou config repassados pelo processo principal
  onInputEvent: (callback) => {
    if (typeof callback !== "function") return () => {};
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on("overlay:input-event", handler);
    // Retorna função de limpeza para remover o listener se necessário
    return () => ipcRenderer.removeListener("overlay:input-event", handler);
  },

  // Envia configurações do painel (opacidade, espelhar, escala, etc.) para o overlay
  sendConfig: (config) => ipcRenderer.invoke("overlay:send-config", config),
});
