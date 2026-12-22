// overlay.js
// Script da janela transparente de overlay capturada no OBS.
// Escuta eventos locais, IPC do Electron (opcional) e WebSocket (ws://127.0.0.1:8787/ws).

(() => {
  const WS_URL = "ws://127.0.0.1:8787/ws";
  const RECONNECT_DELAY_MS = 2000;
  const MAX_KEYCAPS = 6;

  // Referências de DOM
  const overlayRoot = document.getElementById("overlayRoot");
  const canvas = document.getElementById("characterCanvas");
  const ctx = canvas.getContext("2d");
  const keycapHud = document.getElementById("keycapHud");
  const mouseDot = document.getElementById("mouseDot");
  const btnMouseLeft = document.getElementById("btnMouseLeft");
  const btnMouseMiddle = document.getElementById("btnMouseMiddle");
  const btnMouseRight = document.getElementById("btnMouseRight");

  // Estado reativo do overlay
  const state = {
    pressedKeys: new Map(), // key -> timestamp
    recentKeys: [],         // histórico curto para exibir no HUD
    mouseX: 0.5,            // normalizado 0..1
    mouseY: 0.5,            // normalizado 0..1
    mouseButtons: { 0: false, 1: false, 2: false },
    pawLeftTap: 0,          // animação 0..1 da pata esquerda (teclado)
    pawRightTap: 0,         // animação 0..1 da pata direita (mouse)
    blinkTimer: 0,
    config: {
      opacity: 1,
      mirror: false,
      showHud: true,
      sensitivity: 1
    }
  };

  // Ajusta resolução do canvas usando devicePixelRatio para ficar nítido no OBS
  function resizeCanvas() {
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  // Normaliza o rótulo de exibição da tecla
  function formatKeyLabel(rawKey) {
    if (!rawKey) return "?";
    const k = String(rawKey);
    const map = {
      " ": "SPACE",
      Space: "SPACE",
      ArrowUp: "↑",
      ArrowDown: "↓",
      ArrowLeft: "←",
      ArrowRight: "→",
      Control: "CTRL",
      Escape: "ESC",
      Backspace: "BKSP",
      Enter: "ENT",
      Shift: "SHIFT",
      Alt: "ALT",
      Tab: "TAB"
    };
    if (map[k]) return map[k];
    return k.length === 1 ? k.toUpperCase() : k.toUpperCase().slice(0, 6);
  }

  // Atualiza o HUD visual de keycaps
  function renderKeycaps() {
    const active = Array.from(state.pressedKeys.keys());
    const list = active.length > 0 ? active.slice(-MAX_KEYCAPS) : state.recentKeys.slice(-MAX_KEYCAPS);

    if (list.length === 0) {
      keycapHud.innerHTML = '<span class="keycap-placeholder">Aguardando teclas...</span>';
      return;
    }

    keycapHud.innerHTML = "";
    list.forEach((rawKey) => {
      const span = document.createElement("span");
      span.className = "keycap";
      if (state.pressedKeys.has(rawKey)) span.classList.add("is-active");
      span.textContent = formatKeyLabel(rawKey);
      keycapHud.appendChild(span);
    });
  }

  // Atualiza a bolinha e os botões do mouse no HUD
  function renderMouseHud() {
    const clampedX = Math.max(0.08, Math.min(0.92, state.mouseX));
    const clampedY = Math.max(0.12, Math.min(0.88, state.mouseY));
    mouseDot.style.left = `${(clampedX * 100).toFixed(1)}%`;
    mouseDot.style.top = `${(clampedY * 100).toFixed(1)}%`;

    btnMouseLeft.classList.toggle("is-active", !!state.mouseButtons[0]);
    btnMouseMiddle.classList.toggle("is-active", !!state.mouseButtons[1]);
    btnMouseRight.classList.toggle("is-active", !!state.mouseButtons[2]);
  }

  // Normaliza coordenadas x/y (aceita 0..1 ou pixels da tela)
  function normalizeCoord(val, maxDim) {
    if (typeof val !== "number" || Number.isNaN(val)) return 0.5;
    if (val >= 0 && val <= 1) return val;
    const base = Math.max(1, maxDim || 1920);
    return Math.max(0, Math.min(1, val / base));
  }

  // Processa qualquer evento unificado (local, IPC ou WebSocket)
  function handleInputEvent(evt) {
    if (!evt || !evt.type) return;

    switch (evt.type) {
      case "keydown": {
        const key = evt.key || "Key";
        if (!state.pressedKeys.has(key)) {
          state.pressedKeys.set(key, performance.now());
          state.recentKeys = state.recentKeys.filter((k) => k !== key);
          state.recentKeys.push(key);
          if (state.recentKeys.length > MAX_KEYCAPS) state.recentKeys.shift();
          state.pawLeftTap = 1;
          renderKeycaps();
        }
        break;
      }
      case "keyup": {
        const key = evt.key || "Key";
        if (state.pressedKeys.has(key)) {
          state.pressedKeys.delete(key);
          renderKeycaps();
        }
        break;
      }
      case "mousemove": {
        const sens = state.config.sensitivity || 1;
        const nx = normalizeCoord(evt.x, window.screen?.width || window.innerWidth);
        const ny = normalizeCoord(evt.y, window.screen?.height || window.innerHeight);
        state.mouseX = Math.max(0, Math.min(1, 0.5 + (nx - 0.5) * sens));
        state.mouseY = Math.max(0, Math.min(1, 0.5 + (ny - 0.5) * sens));
        renderMouseHud();
        break;
      }
      case "mousedown": {
        const btn = typeof evt.button === "number" ? evt.button : 0;
        state.mouseButtons[btn] = true;
        state.pawRightTap = 1;
        renderMouseHud();
        break;
      }
      case "mouseup": {
        const btn = typeof evt.button === "number" ? evt.button : 0;
        state.mouseButtons[btn] = false;
        renderMouseHud();
        break;
      }
      default:
        break;
    }
  }

  // Aplica configurações enviadas pelo painel via IPC
  function applyConfig(cfg) {
    if (!cfg || typeof cfg !== "object") return;
    Object.assign(state.config, cfg);

    if (typeof cfg.opacity === "number") {
      overlayRoot.style.opacity = String(Math.max(0.1, Math.min(1, cfg.opacity)));
    }
    if (typeof cfg.mirror === "boolean") {
      overlayRoot.classList.toggle("is-mirrored", cfg.mirror);
    }
    if (typeof cfg.showHud === "boolean") {
      document.getElementById("hudContainer").style.display = cfg.showHud ? "flex" : "none";
    }
  }

  // 1) Eventos locais (útil para testes sem servidor WebSocket)
  window.addEventListener("keydown", (e) => {
    handleInputEvent({ type: "keydown", key: e.key });
  });
  window.addEventListener("keyup", (e) => {
    handleInputEvent({ type: "keyup", key: e.key });
  });
  window.addEventListener("mousemove", (e) => {
    handleInputEvent({ type: "mousemove", x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight });
  });
  window.addEventListener("mousedown", (e) => {
    handleInputEvent({ type: "mousedown", button: e.button });
  });
  window.addEventListener("mouseup", (e) => {
    handleInputEvent({ type: "mouseup", button: e.button });
  });

  // 2) Eventos vindos via IPC do main.js (se preload.js estiver ativo)
  if (window.overlayAPI && typeof window.overlayAPI.onInputEvent === "function") {
    window.overlayAPI.onInputEvent((payload) => {
      if (payload && payload.config) {
        applyConfig(payload.config);
      } else {
        handleInputEvent(payload);
      }
    });
  }

  // 3) Conexão WebSocket com reconexão automática
  let socket = null;
  let reconnectTimer = null;

  function connectWebSocket() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }

    try {
      socket = new WebSocket(WS_URL);
    } catch {
      scheduleReconnect();
      return;
    }

    socket.addEventListener("message", (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg && msg.type === "config") {
          applyConfig(msg.payload || msg);
        } else {
          handleInputEvent(msg);
        }
      } catch {
        // Ignora mensagens JSON inválidas
      }
    });

    socket.addEventListener("close", scheduleReconnect);
    socket.addEventListener("error", () => {
      try {
        socket.close();
      } catch {
        // Sem ação
      }
    });
  }

  function scheduleReconnect() {
    if (reconnectTimer) return;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connectWebSocket();
    }, RECONNECT_DELAY_MS);
  }

  connectWebSocket();

  // Desenha o personagem simples (gato estilo minimalista) reagindo ao teclado e mouse
  let lastTime = performance.now();

  function drawFrame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // Suaviza o retorno das patas
    state.pawLeftTap = Math.max(0, state.pawLeftTap - dt * 6);
    state.pawRightTap = Math.max(0, state.pawRightTap - dt * 6);
    state.blinkTimer += dt;

    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    // Posição base do personagem acima do HUD
    const cx = w * 0.5;
    const deskY = h - 68;
    const scale = Math.min(w / 520, h / 320);

    ctx.save();
    ctx.translate(cx, deskY);
    ctx.scale(scale, scale);

    // Deslocamento sutil de cabeça seguindo o mouse
    const lookX = (state.mouseX - 0.5) * 14;
    const lookY = (state.mouseY - 0.5) * 8;

    // Orelhas
    ctx.fillStyle = "#f5f5f5";
    ctx.strokeStyle = "#18181b";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(-66 + lookX * 0.4, -92);
    ctx.lineTo(-82 + lookX * 0.4, -148);
    ctx.lineTo(-26 + lookX * 0.4, -112);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(66 + lookX * 0.4, -92);
    ctx.lineTo(82 + lookX * 0.4, -148);
    ctx.lineTo(26 + lookX * 0.4, -112);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Parte interna das orelhas
    ctx.fillStyle = "rgba(217, 165, 179, 0.75)";
    ctx.beginPath();
    ctx.moveTo(-62 + lookX * 0.4, -100);
    ctx.lineTo(-72 + lookX * 0.4, -134);
    ctx.lineTo(-36 + lookX * 0.4, -112);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(62 + lookX * 0.4, -100);
    ctx.lineTo(72 + lookX * 0.4, -134);
    ctx.lineTo(36 + lookX * 0.4, -112);
    ctx.closePath();
    ctx.fill();

    // Cabeça / tronco
    ctx.fillStyle = "#f7f7f7";
    ctx.beginPath();
    ctx.moveTo(-98, 0);
    ctx.bezierCurveTo(-98, -88, -62, -124, lookX * 0.3, -124);
    ctx.bezierCurveTo(62, -124, 98, -88, 98, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Olhos (piscando a cada ~4 segundos)
    const isBlinking = state.blinkTimer % 4.2 > 4.05;
    ctx.fillStyle = "#18181b";
    if (isBlinking) {
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-42 + lookX, -58 + lookY);
      ctx.lineTo(-22 + lookX, -58 + lookY);
      ctx.moveTo(22 + lookX, -58 + lookY);
      ctx.lineTo(42 + lookX, -58 + lookY);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(-32 + lookX, -58 + lookY, 10, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(32 + lookX, -58 + lookY, 10, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Brilho dos olhos
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-28 + lookX, -62 + lookY, 3.5, 0, Math.PI * 2);
      ctx.arc(36 + lookX, -62 + lookY, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Focinho
    ctx.strokeStyle = "#18181b";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-8 + lookX, -42 + lookY);
    ctx.quadraticCurveTo(0 + lookX, -34 + lookY, 8 + lookX, -42 + lookY);
    ctx.stroke();

    // Base da mesa (translúcida)
    ctx.fillStyle = "rgba(22, 22, 26, 0.85)";
    ctx.fillRect(-160, 0, 320, 8);

    // Pata esquerda (reage a keydown)
    const leftLift = state.pressedKeys.size > 0 || state.pawLeftTap > 0.1 ? 10 + state.pawLeftTap * 8 : 0;
    ctx.fillStyle = "#f7f7f7";
    ctx.strokeStyle = "#18181b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(-52, 2 - leftLift, 24, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pata direita (reage ao movimento e clique do mouse)
    const rightOffsetX = (state.mouseX - 0.5) * 44;
    const rightOffsetY = (state.mouseY - 0.5) * 14 - state.pawRightTap * 10;
    ctx.beginPath();
    ctx.ellipse(64 + rightOffsetX, 2 + rightOffsetY, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
    requestAnimationFrame(drawFrame);
  }

  requestAnimationFrame(drawFrame);
})();
