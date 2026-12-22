/* ==========================================================================
   Overlay Free — app.js (Vanilla JS, sem frameworks, sem login)
   Compatível com o novo index.html e preload via window.overlayAPI (com fallback)
   ========================================================================== */

(() => {
  "use strict";

  // Ponte opcional exposta pelo preload.js do Electron
  const overlayAPI = window.overlayAPI || null;
  const STORAGE_KEY = "overlay-free-state-v2";

  // Catálogo inicial sincronizado com os cards do novo index.html
  const INITIAL_CHARACTERS = [
    { id: "neko-branco", name: "Neko Branco", style: "cat", color: "#f5f5f5", categories: ["gatos", "anime", "gratis"], tag: "Gatos • Anime", source: "Padrão" },
    { id: "neko-shadow", name: "Neko Shadow", style: "cat", color: "#2c2c2c", categories: ["gatos", "gratis"], tag: "Gatos", source: "Grátis" },
    { id: "shiba-dev", name: "Shiba Dev", style: "shiba", color: "#b08968", categories: ["pets", "gratis"], tag: "Pets", source: "Grátis" },
    { id: "chibi-mono", name: "Chibi Mono", style: "chibi", color: "#d4d4d4", categories: ["anime", "gratis"], tag: "Anime", source: "Grátis" },
    { id: "panda-minimal", name: "Panda Minimal", style: "panda", color: "#e5e5e5", categories: ["pets", "custom", "gratis"], tag: "Pets • Custom", source: "Grátis" },
    { id: "kitsune-ia", name: "Kitsune IA", style: "kitsune", color: "#a3a3a3", categories: ["custom", "anime", "gratis"], tag: "Custom • IA", source: "Custom" },
  ];

  // Estilos de mesa (Desk) para o palco do preview
  const INITIAL_DESKS = [
    { id: "obsidian", name: "Obsidian", color: "#141414", border: "#2c2c2c" },
    { id: "matte-gray", name: "Matte Gray", color: "#25262a", border: "#3d3f45" },
    { id: "wood-dark", name: "Dark Wood", color: "#2c2018", border: "#4a3628" },
    { id: "transparent", name: "Transparente", color: "transparent", border: "rgba(255,255,255,0.16)" },
  ];

  // Estado global do painel e da animação
  const state = {
    view: "studio",
    activeTab: "display",
    floatingVisible: false,

    // Display & Input
    opacity: 100,
    scale: 100,
    sensitivity: 100,
    alwaysOnTop: true,
    clickThrough: false,
    mirror: false,
    keyboardHook: true,
    mouseHook: true,
    gamepadHook: false,

    // Layout & Desk
    layout: "mouse-full",
    layoutLabel: "Mouse + Full",
    desk: "obsidian",
    desks: [...INITIAL_DESKS],

    // Personagens, filtro e paginação
    characters: [...INITIAL_CHARACTERS],
    activeCharacterId: INITIAL_CHARACTERS[0].id,
    filter: "all",
    currentPage: 1,
    pageSize: 6,

    // Settings
    settings: {
      theme: "dark",
      fps: 60,
      obsPort: 4455,
      hotkey: "Ctrl + Shift + O",
      defaultAi: "chatgpt",
    },

    // Estado reativo do teclado e mouse no preview
    pointerX: 0,
    pointerY: 0,
    pointerNormX: 0,
    pointerNormY: 0,
    mouseDown: false,
    clickCount: 0,
    pressedKeys: new Set(),
    lastKey: "—",
    keyBounce: 0,
    clickFlash: 0,
    blinkTimer: 0,
    isBlinking: false,
    ripples: [],
  };

  // Carrega preferências salvas localmente, se existirem
  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.settings) state.settings = { ...state.settings, ...saved.settings };
      if (typeof saved.opacity === "number") state.opacity = saved.opacity;
      if (typeof saved.scale === "number") state.scale = saved.scale;
      if (typeof saved.sensitivity === "number") state.sensitivity = saved.sensitivity;
      if (typeof saved.alwaysOnTop === "boolean") state.alwaysOnTop = saved.alwaysOnTop;
      if (typeof saved.clickThrough === "boolean") state.clickThrough = saved.clickThrough;
      if (typeof saved.mirror === "boolean") state.mirror = saved.mirror;
      if (typeof saved.keyboardHook === "boolean") state.keyboardHook = saved.keyboardHook;
      if (typeof saved.mouseHook === "boolean") state.mouseHook = saved.mouseHook;
      if (typeof saved.gamepadHook === "boolean") state.gamepadHook = saved.gamepadHook;
      if (saved.layout) state.layout = saved.layout;
      if (saved.desk) state.desk = saved.desk;
      if (Array.isArray(saved.desks) && saved.desks.length) state.desks = saved.desks;
      if (Array.isArray(saved.characters) && saved.characters.length) state.characters = saved.characters;
      if (saved.activeCharacterId) state.activeCharacterId = saved.activeCharacterId;
    } catch {
      // Ignora erro de JSON inválido no localStorage
    }
  }

  function saveLocalState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          opacity: state.opacity,
          scale: state.scale,
          sensitivity: state.sensitivity,
          alwaysOnTop: state.alwaysOnTop,
          clickThrough: state.clickThrough,
          mirror: state.mirror,
          keyboardHook: state.keyboardHook,
          mouseHook: state.mouseHook,
          gamepadHook: state.gamepadHook,
          layout: state.layout,
          desk: state.desk,
          desks: state.desks,
          characters: state.characters,
          activeCharacterId: state.activeCharacterId,
          settings: state.settings,
        })
      );
    } catch {
      // Ignora caso o storage esteja bloqueado
    }
  }

  // Envia comandos ao Electron main via preload (com fallback silencioso)
  function callAPI(method, payload) {
    if (overlayAPI && typeof overlayAPI[method] === "function") {
      try {
        return overlayAPI[method](payload);
      } catch (err) {
        console.warn(`[Overlay Free] Erro em overlayAPI.${method}:`, err);
      }
    }
    return null;
  }

  // Mapeamento de elementos do novo index.html
  const el = {
    // Sidebar e Views
    navButtons: document.querySelectorAll(".nav-btn[data-view]"),
    views: {
      studio: document.getElementById("view-studio"),
      characters: document.getElementById("view-characters"),
      settings: document.getElementById("view-settings"),
    },

    // Topbar Studio
    btnToggleFloating: document.getElementById("btnToggleFloating"),
    btnConfigStream: document.getElementById("btnConfigStream"),

    // Preview Stage
    previewStage: document.getElementById("previewStage"),
    previewSvg: document.getElementById("characterPreviewSvg"),
    previewActiveChar: document.getElementById("previewActiveChar"),
    previewLayoutBadge: document.getElementById("previewLayoutBadge"),

    // Abas Display / Input
    tabButtons: document.querySelectorAll(".segmented-btn[data-tab]"),
    tabPanels: {
      display: document.getElementById("tab-display"),
      input: document.getElementById("tab-input"),
    },

    // Sliders
    opacityRange: document.getElementById("opacityRange"),
    opacityValue: document.getElementById("opacityValue"),
    scaleRange: document.getElementById("scaleRange"),
    scaleValue: document.getElementById("scaleValue"),
    sensitivityRange: document.getElementById("sensitivityRange"),
    sensitivityValue: document.getElementById("sensitivityValue"),

    // Toggles
    toggleAlwaysOnTop: document.getElementById("toggleAlwaysOnTop"),
    toggleClickThrough: document.getElementById("toggleClickThrough"),
    toggleMirror: document.getElementById("toggleMirror"),
    toggleKeyboardHook: document.getElementById("toggleKeyboardHook"),
    toggleMouseHook: document.getElementById("toggleMouseHook"),
    toggleGamepadHook: document.getElementById("toggleGamepadHook"),

    // Layout & Desk
    layoutOptions: document.getElementById("layoutOptions"),
    deskGrid: document.getElementById("deskGrid"),
    btnCreateDesk: document.getElementById("btnCreateDesk"),

    // Characters (Studio)
    characterCount: document.getElementById("characterCount"),
    characterFilters: document.getElementById("characterFilters"),
    characterGrid: document.getElementById("characterGrid"),
    pagination: document.querySelector(".pagination"),
    btnCreateCharacter: document.getElementById("btnCreateCharacter"),

    // My Characters Gallery
    myCharactersGallery: document.getElementById("myCharactersGallery"),
    btnNewCharacterGallery: document.getElementById("btnNewCharacterGallery"),

    // Settings
    settingTheme: document.getElementById("settingTheme"),
    settingFps: document.getElementById("settingFps"),
    settingObsPort: document.getElementById("settingObsPort"),
    settingHotkey: document.getElementById("settingHotkey"),
    settingDefaultAi: document.getElementById("settingDefaultAi"),
    btnSaveSettings: document.getElementById("btnSaveSettings"),

    // Toast
    toast: document.getElementById("toast"),
  };

  // Referências dinâmicas criadas para o canvas e HUD de input
  let canvas = null;
  let ctx = null;
  let hudEl = null;
  let hudMouseEl = null;
  let hudKeyEl = null;
  let keycapsEl = null;
  let toastTimer = null;
  let lastFrameTime = 0;

  /* ========================================================================
     Utilitários
     ======================================================================== */

  function getActiveCharacter() {
    return (
      state.characters.find((c) => c.id === state.activeCharacterId) ||
      state.characters[0]
    );
  }

  function getActiveDesk() {
    return state.desks.find((d) => d.id === state.desk) || state.desks[0];
  }

  function showToast(message) {
    if (!el.toast) return;
    el.toast.textContent = message;
    el.toast.classList.remove("is-hidden");
    el.toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove("is-visible");
      el.toast.classList.add("is-hidden");
    }, 2400);
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    if (theme === "oled") {
      document.body.style.backgroundColor = "#000000";
    } else {
      document.body.style.backgroundColor = "";
    }
  }

  function syncSettingsToMain() {
    saveLocalState();
    callAPI("updateSettings", {
      opacity: state.opacity / 100,
      scale: state.scale / 100,
      sensitivity: state.sensitivity / 100,
      alwaysOnTop: state.alwaysOnTop,
      clickThrough: state.clickThrough,
      mirror: state.mirror,
      keyboardHook: state.keyboardHook,
      mouseHook: state.mouseHook,
      gamepadHook: state.gamepadHook,
      layout: state.layout,
      desk: state.desk,
      fps: state.settings.fps,
      obsPort: state.settings.obsPort,
      hotkey: state.settings.hotkey,
      defaultAi: state.settings.defaultAi,
    });
  }

  /* ========================================================================
     1. Navegação entre Views (Studio, My Characters, Settings)
     ======================================================================== */

  function switchView(viewName) {
    if (!el.views[viewName]) return;
    state.view = viewName;

    el.navButtons.forEach((btn) => {
      const active = btn.dataset.view === viewName;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-current", active ? "page" : "false");
    });

    Object.entries(el.views).forEach(([key, section]) => {
      section.classList.toggle("is-hidden", key !== viewName);
    });

    if (viewName === "studio") {
      resizeCanvas();
    } else if (viewName === "characters") {
      renderMyCharactersGallery();
    }
  }

  /* ========================================================================
     2. Abas Display / Input
     ======================================================================== */

  function switchTab(tabName) {
    if (!el.tabPanels[tabName]) return;
    state.activeTab = tabName;

    el.tabButtons.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    Object.entries(el.tabPanels).forEach(([key, panel]) => {
      panel.classList.toggle("is-hidden", key !== tabName);
    });
  }

  /* ========================================================================
     3. Preview em Canvas + Keycaps + HUD de Mouse/Teclado
     ======================================================================== */

  function setupPreviewCanvas() {
    if (!el.previewStage) return;

    // Oculta o SVG estático para usar o canvas interativo no mesmo espaço
    if (el.previewSvg) {
      el.previewSvg.style.display = "none";
    }

    canvas = document.createElement("canvas");
    canvas.id = "previewCanvas";
    canvas.className = "character-svg";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.minHeight = "280px";
    canvas.style.display = "block";
    canvas.style.borderRadius = "12px";

    const footerBar = el.previewStage.querySelector(".preview-footer-bar");
    el.previewStage.insertBefore(canvas, footerBar || null);
    ctx = canvas.getContext("2d");

    // Cria HUD compacto (posição do mouse, cliques e keycaps pressionadas)
    hudEl = document.createElement("div");
    hudEl.className = "preview-hud";
    hudEl.style.cssText =
      "display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;" +
      "padding:6px 10px;margin-top:8px;border-radius:8px;background:rgba(255,255,255,0.04);" +
      "border:1px solid rgba(255,255,255,0.08);font-size:12px;color:#cfcfcf;";

    hudMouseEl = document.createElement("span");
    hudMouseEl.textContent = "Mouse: 0, 0 • Cliques: 0";

    hudKeyEl = document.createElement("span");
    hudKeyEl.textContent = "Tecla: —";

    keycapsEl = document.createElement("div");
    keycapsEl.style.cssText = "display:flex;gap:4px;flex-wrap:wrap;min-height:20px;";

    hudEl.appendChild(hudMouseEl);
    hudEl.appendChild(hudKeyEl);
    hudEl.appendChild(keycapsEl);
    el.previewStage.insertBefore(hudEl, footerBar || null);

    resizeCanvas();
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function updateHudText() {
    if (hudMouseEl) {
      const mx = Math.round(state.pointerX);
      const my = Math.round(state.pointerY);
      hudMouseEl.textContent = `Mouse: ${mx}, ${my} • Cliques: ${state.clickCount}`;
    }
    if (hudKeyEl) {
      hudKeyEl.textContent = `Tecla: ${state.lastKey}`;
    }
    if (keycapsEl) {
      keycapsEl.innerHTML = "";
      state.pressedKeys.forEach((key) => {
        const cap = document.createElement("kbd");
        cap.textContent = key;
        cap.style.cssText =
          "padding:2px 6px;border-radius:4px;background:#2a2a2e;border:1px solid #4c4c54;" +
          "font-size:11px;font-family:monospace;color:#fff;";
        keycapsEl.appendChild(cap);
      });
    }
  }

  function formatKeyLabel(key) {
    if (key === " ") return "ESPAÇO";
    if (key.length === 1) return key.toUpperCase();
    return key.toUpperCase().slice(0, 8);
  }

  function drawCharacter(width, height, timeSec) {
    const ch = getActiveCharacter();
    const desk = getActiveDesk();
    const sens = state.sensitivity / 100;
    const scale = state.scale / 100;
    const opacity = state.opacity / 100;

    // Mesa (Desk) na parte inferior do palco
    const deskY = height * 0.72;
    ctx.save();
    ctx.fillStyle = desk.color;
    ctx.fillRect(0, deskY, width, height - deskY);
    ctx.strokeStyle = desk.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, deskY);
    ctx.lineTo(width, deskY);
    ctx.stroke();
    ctx.restore();

    // Posição central do personagem
    const cx = width / 2;
    const cy = deskY - 24;
    const breath = Math.sin(timeSec * 2.6) * 3.5 * sens;
    const bounce = state.keyBounce * 18 * sens;
    const lookX = Math.max(-10, Math.min(10, state.pointerNormX * 10 * sens));
    const lookY = Math.max(-6, Math.min(6, state.pointerNormY * 6 * sens));
    const eyeH = state.isBlinking ? 2 : 10 + state.clickFlash * 2.5;
    const isDarkChar = ch.color === "#2c2c2c";
    const eyeColor = isDarkChar ? "#f5f5f5" : "#181818";

    ctx.save();
    ctx.translate(cx, cy + breath - bounce);
    ctx.scale(state.mirror ? -scale : scale, scale);
    ctx.globalAlpha = opacity;

    // Brilho sutil ao clicar
    if (state.clickFlash > 0.05) {
      ctx.save();
      ctx.strokeStyle = "#f5f5f5";
      ctx.globalAlpha = opacity * state.clickFlash * 0.45;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -10, 74 + (1 - state.clickFlash) * 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Orelhas / Topo conforme estilo
    ctx.fillStyle = ch.color;
    ctx.strokeStyle = "#222";
    ctx.lineWidth = 2.5;

    if (ch.style === "cat" || ch.style === "kitsune") {
      ctx.beginPath();
      ctx.moveTo(-48, -28);
      ctx.lineTo(-58, -82);
      ctx.lineTo(-14, -50);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(48, -28);
      ctx.lineTo(58, -82);
      ctx.lineTo(14, -50);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (ch.style === "shiba") {
      ctx.fillStyle = "#8b6b4a";
      ctx.beginPath();
      ctx.ellipse(-46, -40, 14, 24, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(46, -40, 14, 24, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ch.color;
    } else if (ch.style === "panda") {
      ctx.fillStyle = "#3a3a3a";
      ctx.beginPath();
      ctx.arc(-44, -56, 15, 0, Math.PI * 2);
      ctx.arc(44, -56, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ch.color;
    }

    // Corpo / Cabeça
    ctx.beginPath();
    ctx.roundRect(-62, -56, 124, 102, 46);
    ctx.fill();
    ctx.stroke();

    // Olhos (acompanham o mouse)
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.ellipse(-22 + lookX, -12 + lookY, 8, eyeH, 0, 0, Math.PI * 2);
    ctx.ellipse(22 + lookX, -12 + lookY, 8, eyeH, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bochechas
    ctx.fillStyle = "rgba(230, 169, 182, 0.45)";
    ctx.beginPath();
    ctx.ellipse(-36, 4, 8, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(36, 4, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boca reativa
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (state.keyBounce > 0.25 || state.mouseDown) {
      ctx.arc(lookX * 0.4, 8 + lookY * 0.3, 6, 0, Math.PI);
    } else {
      ctx.moveTo(-8 + lookX * 0.4, 8 + lookY * 0.3);
      ctx.quadraticCurveTo(lookX * 0.4, 14 + lookY * 0.3, 8 + lookX * 0.4, 8 + lookY * 0.3);
    }
    ctx.stroke();

    // Teclado no preview (exibido exceto no modo gamepad)
    if (state.layout !== "gamepad") {
      ctx.fillStyle = "#232323";
      ctx.strokeStyle = "#3f3f46";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-84, 34, 128, 30, 6);
      ctx.fill();
      ctx.stroke();

      // Luz de tecla quando pressionada
      ctx.fillStyle = state.pressedKeys.size > 0 ? "#e5e5e5" : "#3a3a3f";
      for (let i = 0; i < 6; i += 1) {
        ctx.fillRect(-74 + i * 19, 43, 14, 10);
      }
    }

    // Mouse no preview
    if (state.layout.startsWith("mouse")) {
      ctx.fillStyle = state.mouseDown ? "#f5f5f5" : "#2e2e32";
      ctx.strokeStyle = "#52525b";
      ctx.beginPath();
      ctx.roundRect(58, 32, 30, 36, 12);
      ctx.fill();
      ctx.stroke();
    }

    // Patinha esquerda (bate ao pressionar tecla)
    ctx.fillStyle = ch.color;
    ctx.strokeStyle = "#222";
    ctx.beginPath();
    ctx.ellipse(-34, 34 - state.keyBounce * 12, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Patinha direita (acompanha o clique do mouse)
    ctx.beginPath();
    ctx.ellipse(66 + lookX * 0.4, 36 + (state.mouseDown ? 4 : 0), 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Keycaps flutuantes dentro do próprio canvas
    if (state.pressedKeys.size > 0) {
      const keys = Array.from(state.pressedKeys).slice(0, 5);
      let startX = 14;
      const y = height - 34;
      keys.forEach((key) => {
        ctx.font = "bold 11px monospace";
        const w = Math.max(24, ctx.measureText(key).width + 14);
        ctx.fillStyle = "rgba(255,255,255,0.14)";
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(startX, y, w, 22, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.fillText(key, startX + 7, y + 15);
        startX += w + 6;
      });
    }
  }

  function renderFrame(timestamp) {
    requestAnimationFrame(renderFrame);
    if (!canvas || !ctx || state.view !== "studio") return;

    const minFrameMs = 1000 / (state.settings.fps || 60);
    if (timestamp - lastFrameTime < minFrameMs) return;
    const dt = Math.min(0.05, (timestamp - lastFrameTime) / 1000 || 0.016);
    lastFrameTime = timestamp;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;

    ctx.clearRect(0, 0, width, height);

    // Fundo suave do palco
    ctx.fillStyle = "rgba(18, 18, 22, 0.9)";
    ctx.fillRect(0, 0, width, height);

    // Decaimento das animações
    state.keyBounce = Math.max(0, state.keyBounce - dt * 5);
    state.clickFlash = Math.max(0, state.clickFlash - dt * 3);

    // Piscar automático
    state.blinkTimer += dt;
    if (!state.isBlinking && state.blinkTimer > 3.2) {
      state.isBlinking = true;
      state.blinkTimer = 0;
    } else if (state.isBlinking && state.blinkTimer > 0.14) {
      state.isBlinking = false;
      state.blinkTimer = 0;
    }

    // Ondas de clique no canvas
    for (let i = state.ripples.length - 1; i >= 0; i -= 1) {
      const r = state.ripples[i];
      r.radius += dt * 110;
      r.alpha -= dt * 2;
      if (r.alpha <= 0) {
        state.ripples.splice(i, 1);
      } else {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 255, 255, ${r.alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawCharacter(width, height, timestamp / 1000);
  }

  /* ========================================================================
     4. Renderização de Desk, Characters (Studio) e My Characters
     ======================================================================== */

  function renderDesks() {
    if (!el.deskGrid) return;
    el.deskGrid.innerHTML = "";

    state.desks.forEach((desk) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `desk-card${desk.id === state.desk ? " is-active" : ""}`;
      btn.dataset.desk = desk.id;

      const swatch = document.createElement("span");
      swatch.className = "desk-swatch";
      if (desk.id === "obsidian") swatch.classList.add("desk-swatch--obsidian");
      else if (desk.id === "matte-gray") swatch.classList.add("desk-swatch--gray");
      else if (desk.id === "wood-dark") swatch.classList.add("desk-swatch--wood");
      else if (desk.id === "transparent") swatch.classList.add("desk-swatch--none");
      else {
        swatch.style.background = desk.color;
        swatch.style.border = `1px solid ${desk.border}`;
      }

      const label = document.createElement("span");
      label.textContent = desk.name;

      btn.appendChild(swatch);
      btn.appendChild(label);
      btn.addEventListener("click", () => {
        state.desk = desk.id;
        renderDesks();
        syncSettingsToMain();
        showToast(`Desk alterado para ${desk.name}`);
      });

      el.deskGrid.appendChild(btn);
    });
  }

  function getFilteredCharacters() {
    if (state.filter === "all") return state.characters;
    return state.characters.filter((c) => c.categories.includes(state.filter));
  }

  function buildThumbSvg(character) {
    const stroke = character.color === "#2c2c2c" ? ' stroke="#555" stroke-width="2"' : "";
    const eye = character.color === "#2c2c2c" ? "#f5f5f5" : "#181818";
    return `
      <svg viewBox="0 0 120 80" width="84" height="56" fill="none">
        <polygon points="35,34 29,14 48,26" fill="${character.color}"${stroke} />
        <polygon points="85,34 91,14 72,26" fill="${character.color}"${stroke} />
        <path d="M26,72 C26,42 40,26 60,26 C80,26 94,42 94,72 Z" fill="${character.color}"${stroke} />
        <circle cx="48" cy="48" r="4" fill="${eye}" />
        <circle cx="72" cy="48" r="4" fill="${eye}" />
      </svg>`;
  }

  function selectCharacter(id) {
    state.activeCharacterId = id;
    const ch = getActiveCharacter();
    if (el.previewActiveChar) el.previewActiveChar.textContent = ch.name;
    renderCharacterGrid();
    renderMyCharactersGallery();
    saveLocalState();
    callAPI("selectOverlay", ch);
    showToast(`Personagem ativo: ${ch.name}`);
  }

  function renderCharacterGrid() {
    if (!el.characterGrid) return;
    const filtered = getFilteredCharacters();
    if (el.characterCount) el.characterCount.textContent = String(filtered.length);

    const totalPages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
    if (state.currentPage > totalPages) state.currentPage = totalPages;

    const start = (state.currentPage - 1) * state.pageSize;
    const pageItems = filtered.slice(start, start + state.pageSize);

    el.characterGrid.innerHTML = "";
    pageItems.forEach((ch) => {
      const isActive = ch.id === state.activeCharacterId;
      const card = document.createElement("article");
      card.className = `character-card${isActive ? " is-active" : ""}`;
      card.dataset.category = ch.categories.join(" ");
      card.innerHTML = `
        <div class="character-thumb">
          <span class="badge ${isActive ? "badge--active" : "badge--free"}">${isActive ? "Ativo" : "Grátis"}</span>
          ${buildThumbSvg(ch)}
        </div>
        <div class="character-info">
          <h3>${ch.name}</h3>
          <span class="character-tag">${ch.tag}</span>
        </div>`;
      card.addEventListener("click", () => selectCharacter(ch.id));
      el.characterGrid.appendChild(card);
    });

    renderPagination(totalPages);
  }

  function renderPagination(totalPages) {
    if (!el.pagination) return;
    el.pagination.innerHTML = "";

    const prevBtn = document.createElement("button");
    prevBtn.className = "icon-btn";
    prevBtn.type = "button";
    prevBtn.innerHTML = "&lsaquo;";
    prevBtn.disabled = state.currentPage <= 1;
    prevBtn.addEventListener("click", () => {
      state.currentPage = Math.max(1, state.currentPage - 1);
      renderCharacterGrid();
    });
    el.pagination.appendChild(prevBtn);

    for (let p = 1; p <= totalPages; p += 1) {
      const pageBtn = document.createElement("button");
      pageBtn.type = "button";
      pageBtn.className = `page-btn${p === state.currentPage ? " is-active" : ""}`;
      pageBtn.textContent = String(p);
      pageBtn.addEventListener("click", () => {
        state.currentPage = p;
        renderCharacterGrid();
      });
      el.pagination.appendChild(pageBtn);
    }

    const nextBtn = document.createElement("button");
    nextBtn.className = "icon-btn";
    nextBtn.type = "button";
    nextBtn.innerHTML = "&rsaquo;";
    nextBtn.disabled = state.currentPage >= totalPages;
    nextBtn.addEventListener("click", () => {
      state.currentPage = Math.min(totalPages, state.currentPage + 1);
      renderCharacterGrid();
    });
    el.pagination.appendChild(nextBtn);
  }

  function renderMyCharactersGallery() {
    if (!el.myCharactersGallery) return;
    el.myCharactersGallery.innerHTML = "";

    state.characters.forEach((ch) => {
      const isActive = ch.id === state.activeCharacterId;
      const card = document.createElement("article");
      card.className = "gallery-card";

      const top = document.createElement("div");
      top.className = "gallery-card-top";
      top.innerHTML = `<span class="badge ${isActive ? "badge--active" : "badge--free"}">${isActive ? "Ativo" : "Grátis"}</span>`;

      const actions = document.createElement("div");
      actions.className = "gallery-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "icon-btn";
      editBtn.title = "Usar / Renomear";
      editBtn.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>`;
      editBtn.addEventListener("click", () => {
        const novoNome = window.prompt("Novo nome do personagem:", ch.name);
        if (novoNome && novoNome.trim()) {
          ch.name = novoNome.trim();
          saveLocalState();
          renderCharacterGrid();
          renderMyCharactersGallery();
          if (isActive && el.previewActiveChar) el.previewActiveChar.textContent = ch.name;
          showToast(`Personagem atualizado: ${ch.name}`);
        }
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "icon-btn icon-btn--danger";
      delBtn.title = "Excluir";
      delBtn.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" /></svg>`;
      delBtn.addEventListener("click", () => {
        if (state.characters.length <= 1) {
          showToast("Mantenha pelo menos um personagem.");
          return;
        }
        state.characters = state.characters.filter((item) => item.id !== ch.id);
        if (state.activeCharacterId === ch.id) {
          state.activeCharacterId = state.characters[0].id;
        }
        saveLocalState();
        renderCharacterGrid();
        renderMyCharactersGallery();
        showToast(`"${ch.name}" removido.`);
      });

      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
      top.appendChild(actions);

      const title = document.createElement("h3");
      title.textContent = ch.name;
      title.style.cursor = "pointer";
      title.addEventListener("click", () => {
        selectCharacter(ch.id);
        switchView("studio");
      });

      const meta = document.createElement("p");
      meta.className = "muted";
      meta.textContent = `${ch.source} • ${ch.tag}`;

      card.appendChild(top);
      card.appendChild(title);
      card.appendChild(meta);
      el.myCharactersGallery.appendChild(card);
    });
  }

  function createCharacterPrompt() {
    const name = window.prompt("Nome do novo personagem:");
    if (!name || !name.trim()) return;

    const palette = ["#e5e5e5", "#60a5fa", "#a78bfa", "#34d399", "#fbbf24", "#f472b6"];
    const color = palette[state.characters.length % palette.length];
    const newChar = {
      id: `custom-${Date.now()}`,
      name: name.trim(),
      style: "cat",
      color,
      categories: ["custom", "gratis"],
      tag: "Custom • Novo",
      source: "Custom",
    };

    state.characters.unshift(newChar);
    state.activeCharacterId = newChar.id;
    state.currentPage = 1;
    if (el.previewActiveChar) el.previewActiveChar.textContent = newChar.name;
    saveLocalState();
    callAPI("saveOverlay", newChar);
    renderCharacterGrid();
    renderMyCharactersGallery();
    showToast(`Personagem "${newChar.name}" criado!`);
  }

  /* ========================================================================
     5. Bind de Eventos
     ======================================================================== */

  function syncControlsUI() {
    if (el.opacityRange) el.opacityRange.value = String(state.opacity);
    if (el.opacityValue) el.opacityValue.textContent = `${state.opacity}%`;
    if (el.scaleRange) el.scaleRange.value = String(state.scale);
    if (el.scaleValue) el.scaleValue.textContent = `${state.scale}%`;
    if (el.sensitivityRange) el.sensitivityRange.value = String(state.sensitivity);
    if (el.sensitivityValue) el.sensitivityValue.textContent = `${state.sensitivity}%`;

    if (el.toggleAlwaysOnTop) el.toggleAlwaysOnTop.checked = state.alwaysOnTop;
    if (el.toggleClickThrough) el.toggleClickThrough.checked = state.clickThrough;
    if (el.toggleMirror) el.toggleMirror.checked = state.mirror;
    if (el.toggleKeyboardHook) el.toggleKeyboardHook.checked = state.keyboardHook;
    if (el.toggleMouseHook) el.toggleMouseHook.checked = state.mouseHook;
    if (el.toggleGamepadHook) el.toggleGamepadHook.checked = state.gamepadHook;

    if (el.settingTheme) el.settingTheme.value = state.settings.theme;
    if (el.settingFps) el.settingFps.value = String(state.settings.fps);
    if (el.settingObsPort) el.settingObsPort.value = String(state.settings.obsPort);
    if (el.settingHotkey) el.settingHotkey.value = state.settings.hotkey;
    if (el.settingDefaultAi) el.settingDefaultAi.value = state.settings.defaultAi;

    if (el.previewActiveChar) el.previewActiveChar.textContent = getActiveCharacter().name;
    if (el.previewLayoutBadge) el.previewLayoutBadge.textContent = state.layoutLabel;
  }

  function bindEvents() {
    // Sidebar
    el.navButtons.forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    // Botão Abrir / Esconder Overlay
    if (el.btnToggleFloating) {
      el.btnToggleFloating.addEventListener("click", () => {
        state.floatingVisible = !state.floatingVisible;
        const label = el.btnToggleFloating.querySelector("span");
        if (label) {
          label.textContent = state.floatingVisible
            ? "Esconder janela flutuante"
            : "Mostrar janela flutuante";
        }
        if (state.floatingVisible) {
          callAPI("openOverlay", getActiveCharacter());
          showToast("Overlay aberto em janela flutuante.");
        } else {
          callAPI("hideOverlay");
          showToast("Overlay ocultado.");
        }
      });
    }

    // Configurar stream -> leva para Settings
    if (el.btnConfigStream) {
      el.btnConfigStream.addEventListener("click", () => {
        switchView("settings");
        showToast("Configure porta WebSocket e atalho do OBS.");
      });
    }

    // Abas Display / Input
    el.tabButtons.forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // Sliders com valor exibido ao lado
    if (el.opacityRange) {
      el.opacityRange.addEventListener("input", () => {
        state.opacity = Number(el.opacityRange.value);
        if (el.opacityValue) el.opacityValue.textContent = `${state.opacity}%`;
        syncSettingsToMain();
      });
    }
    if (el.scaleRange) {
      el.scaleRange.addEventListener("input", () => {
        state.scale = Number(el.scaleRange.value);
        if (el.scaleValue) el.scaleValue.textContent = `${state.scale}%`;
        syncSettingsToMain();
      });
    }
    if (el.sensitivityRange) {
      el.sensitivityRange.addEventListener("input", () => {
        state.sensitivity = Number(el.sensitivityRange.value);
        if (el.sensitivityValue) el.sensitivityValue.textContent = `${state.sensitivity}%`;
        syncSettingsToMain();
      });
    }

    // Toggles
    const bindToggle = (inputEl, key) => {
      if (!inputEl) return;
      inputEl.addEventListener("change", () => {
        state[key] = inputEl.checked;
        syncSettingsToMain();
      });
    };
    bindToggle(el.toggleAlwaysOnTop, "alwaysOnTop");
    bindToggle(el.toggleClickThrough, "clickThrough");
    bindToggle(el.toggleMirror, "mirror");
    bindToggle(el.toggleKeyboardHook, "keyboardHook");
    bindToggle(el.toggleMouseHook, "mouseHook");
    bindToggle(el.toggleGamepadHook, "gamepadHook");

    // Layout (option-pill)
    if (el.layoutOptions) {
      const pills = el.layoutOptions.querySelectorAll(".option-pill[data-layout]");
      pills.forEach((pill) => {
        pill.addEventListener("click", () => {
          pills.forEach((p) => p.classList.remove("is-active"));
          pill.classList.add("is-active");
          state.layout = pill.dataset.layout;
          state.layoutLabel = pill.textContent.trim();
          if (el.previewLayoutBadge) el.previewLayoutBadge.textContent = state.layoutLabel;
          syncSettingsToMain();
          showToast(`Layout: ${state.layoutLabel}`);
        });
      });
    }

    // Botão "+ Criar desk"
    if (el.btnCreateDesk) {
      el.btnCreateDesk.addEventListener("click", () => {
        const name = window.prompt("Nome do novo desk:");
        if (!name || !name.trim()) return;
        const colors = ["#1f2937", "#2e1065", "#14532d", "#450a0a", "#172554"];
        const color = colors[state.desks.length % colors.length];
        const newDesk = {
          id: `desk-${Date.now()}`,
          name: name.trim(),
          color,
          border: "rgba(255,255,255,0.22)",
        };
        state.desks.push(newDesk);
        state.desk = newDesk.id;
        renderDesks();
        syncSettingsToMain();
        showToast(`Desk "${newDesk.name}" criado!`);
      });
    }

    // Filtros de Characters
    if (el.characterFilters) {
      const filterBtns = el.characterFilters.querySelectorAll(".filter-btn[data-filter]");
      filterBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          filterBtns.forEach((b) => b.classList.remove("is-active"));
          btn.classList.add("is-active");
          state.filter = btn.dataset.filter;
          state.currentPage = 1;
          renderCharacterGrid();
        });
      });
    }

    // Botões "+ Criar personagem"
    if (el.btnCreateCharacter) {
      el.btnCreateCharacter.addEventListener("click", createCharacterPrompt);
    }
    if (el.btnNewCharacterGallery) {
      el.btnNewCharacterGallery.addEventListener("click", createCharacterPrompt);
    }

    // Salvar Settings
    if (el.btnSaveSettings) {
      el.btnSaveSettings.addEventListener("click", () => {
        if (el.settingTheme) state.settings.theme = el.settingTheme.value;
        if (el.settingFps) state.settings.fps = Number(el.settingFps.value);
        if (el.settingObsPort) state.settings.obsPort = Number(el.settingObsPort.value) || 4455;
        if (el.settingHotkey) state.settings.hotkey = el.settingHotkey.value.trim() || "Ctrl + Shift + O";
        if (el.settingDefaultAi) state.settings.defaultAi = el.settingDefaultAi.value;
        applyTheme(state.settings.theme);
        syncSettingsToMain();
        showToast("Configurações salvas!");
      });
    }

    // Interações de mouse no canvas
    if (canvas) {
      canvas.addEventListener("mousemove", (event) => {
        if (!state.mouseHook) return;
        const rect = canvas.getBoundingClientRect();
        state.pointerX = event.clientX - rect.left;
        state.pointerY = event.clientY - rect.top;
        state.pointerNormX = (state.pointerX / rect.width - 0.5) * 2;
        state.pointerNormY = (state.pointerY / rect.height - 0.5) * 2;
        updateHudText();
      });

      canvas.addEventListener("mousedown", (event) => {
        if (!state.mouseHook) return;
        const rect = canvas.getBoundingClientRect();
        state.mouseDown = true;
        state.clickCount += 1;
        state.clickFlash = 1;
        state.ripples.push({
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
          radius: 8,
          alpha: 0.9,
        });
        updateHudText();
      });

      window.addEventListener("mouseup", () => {
        state.mouseDown = false;
      });
    }

    // Interações de teclado (keycaps)
    window.addEventListener("keydown", (event) => {
      if (!state.keyboardHook) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      const label = formatKeyLabel(event.key);
      state.pressedKeys.add(label);
      state.lastKey = label;
      state.keyBounce = 1;
      updateHudText();
    });

    window.addEventListener("keyup", (event) => {
      const label = formatKeyLabel(event.key);
      state.pressedKeys.delete(label);
      updateHudText();
    });

    window.addEventListener("resize", resizeCanvas);
  }

  /* ========================================================================
     Inicialização
     ======================================================================== */

  function init() {
    loadLocalState();
    applyTheme(state.settings.theme);
    setupPreviewCanvas();
    syncControlsUI();
    renderDesks();
    renderCharacterGrid();
    renderMyCharactersGallery();
    bindEvents();
    requestAnimationFrame(renderFrame);
  }

  init();
})();
