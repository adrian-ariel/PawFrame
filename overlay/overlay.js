(() => {
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  const keysEl = document.getElementById('keys');
  const mouseBadge = document.getElementById('mouseBadge');
  const params = new URLSearchParams(location.search);
  const OBS_MODE = params.get('obs') === '1' || params.get('transparent') === '1';
  if (OBS_MODE) document.body.classList.add('obs');

  const state = {
    config: null,
    width: 0,
    height: 0,
    dpr: Math.max(1, Math.min(2, window.devicePixelRatio || 1)),
    mouse: { x: 300, y: 300, down: false, button: null, movedAt: 0 },
    keysDown: new Set(),
    lastKeys: [],
    lastInputAt: performance.now(),
    ws: null,
    wsOk: false,
    instances: [],
    time: 0,
    screen: { w: window.innerWidth, h: window.innerHeight }
  };

  function resize() {
    state.dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function defaultConfig() {
    return {
      overlay: { showKeyboard: true, showMouseTrail: true, scale: 1 },
      characters: [
        { id: 'iggy', name: 'Iggy', enabled: true, x: 120, y: 0, scale: 1, speed: 1.0, mood: 'idle' },
        { id: 'jotaro', name: 'Jotaro Kujo', enabled: true, x: 420, y: 0, scale: 1, speed: 1.0, mood: 'idle' }
      ]
    };
  }

  function getCharacterDef(id) {
    return (window.ASO_CHARACTERS && window.ASO_CHARACTERS[id]) || window.ASO_CHARACTERS.iggy;
  }

  function makeInstance(cfg, i) {
    const def = getCharacterDef(cfg.id);
    const baseY = groundY();
    return {
      uid: (cfg.uid || (cfg.id + '-' + i + '-' + Math.random().toString(36).slice(2,7))),
      defId: def.id,
      name: cfg.name || def.name,
      x: typeof cfg.x === 'number' ? cfg.x : 120 + i * 220,
      y: typeof cfg.y === 'number' && cfg.y > 0 ? cfg.y : baseY,
      vx: 0,
      vy: 0,
      dir: 1,
      scale: typeof cfg.scale === 'number' ? cfg.scale : 1,
      speed: typeof cfg.speed === 'number' ? cfg.speed : 1,
      enabled: cfg.enabled !== false,
      mood: cfg.mood || 'idle',
      action: 'idle', // idle, walk, run, jump, sleep, sit, type, react
      actionUntil: 0,
      blinkT: 0,
      nextBlink: 1000 + Math.random()*2000,
      bob: Math.random() * Math.PI * 2,
      step: Math.random() * Math.PI * 2,
      targetX: null,
      targetY: null,
      sleeping: false,
      sit: false,
      lastKeyTap: 0,
      pawPhase: 0,
      speech: null,
      speechUntil: 0
    };
  }

  function groundY() {
    return Math.max(140, state.height - 40);
  }

  function syncInstances() {
    const cfg = state.config || defaultConfig();
    const list = Array.isArray(cfg.characters) ? cfg.characters : [];
    const byUid = new Map(state.instances.map(it => [it.uid, it]));
    const next = [];
    list.forEach((c, i) => {
      const uid = c.uid || (c.id + '-' + i);
      const prev = byUid.get(uid) || state.instances.find(it => it.defId === c.id && !next.includes(it));
      if (prev) {
        prev.defId = c.id;
        prev.name = c.name || getCharacterDef(c.id).name;
        prev.enabled = c.enabled !== false;
        prev.scale = typeof c.scale === 'number' ? c.scale : prev.scale;
        prev.speed = typeof c.speed === 'number' ? c.speed : prev.speed;
        prev.mood = c.mood || prev.mood;
        if (typeof c.x === 'number') prev.x = c.x;
        // keep y if already placed
        prev.baseY = groundY();
        next.push(prev);
      } else {
        const inst = makeInstance({ ...c, uid }, i);
        inst.baseY = groundY();
        next.push(inst);
      }
    });
    // if no config chars, show default iggy
    if (next.length === 0) {
      next.push(makeInstance({ id: 'iggy', enabled: true, x: 140, y: groundY(), scale: 1, speed: 1 }, 0));
    }
    state.instances = next;
  }

  function applyConfig(cfg) {
    state.config = cfg || defaultConfig();
    syncInstances();
    // HUD visibility
    const showKeys = !!(state.config.overlay && state.config.overlay.showKeyboard);
    keysEl.style.display = showKeys ? 'flex' : 'none';
    mouseBadge.style.display = (state.config.overlay && state.config.overlay.showMouseTrail === false) ? 'none' : 'inline-flex';
  }

  async function loadConfig() {
    try {
      const r = await fetch('/api/config', { cache: 'no-store' });
      if (r.ok) {
        applyConfig(await r.json());
        return;
      }
    } catch {}
    applyConfig(defaultConfig());
  }

  // --- WebSocket ---
  function connectWS() {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const url = `${proto}://${location.host}/ws`;
    let ws;
    try { ws = new WebSocket(url); } catch { scheduleReconnect(); return; }
    state.ws = ws;
    ws.onopen = () => { state.wsOk = true; };
    ws.onmessage = (ev) => {
      let msg; try { msg = JSON.parse(ev.data); } catch { return; }
      handleMessage(msg);
    };
    ws.onclose = () => { state.wsOk = false; scheduleReconnect(); };
    ws.onerror = () => { state.wsOk = false; };
  }
  let reconnectTimer = null;
  function scheduleReconnect() {
    clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(connectWS, 1500);
  }

  function handleMessage(msg) {
    if (!msg || !msg.type) return;
    if (msg.type === 'hello' || msg.type === 'config') {
      if (msg.config) applyConfig(msg.config);
      return;
    }
    if (msg.type === 'keydown') return onKeyDown(msg.key || '', msg.vk);
    if (msg.type === 'keyup') return onKeyUp(msg.key || '', msg.vk);
    if (msg.type === 'mousemove') return onMouseMove(msg.x, msg.y, true);
    if (msg.type === 'mousedown') return onMouseDown(msg.button || 'left');
    if (msg.type === 'mouseup') return onMouseUp(msg.button || 'left');
    if (msg.type === 'action') return handleAction(msg);
  }

  function handleAction(msg) {
    if (msg.action === 'reset') {
      syncInstances();
      for (const it of state.instances) { it.x = 120 + Math.random()*200; it.action='idle'; it.sleeping=false; it.sit=false; }
    }
    if (msg.action === 'spawn' && msg.characterId) {
      const cfg = (state.config && state.config.characters) || [];
      cfg.push({ id: msg.characterId, enabled: true, x: 100 + Math.random()*(state.width-200), y: groundY(), scale: 1, speed: 1, mood: 'idle' });
      state.config.characters = cfg;
      syncInstances();
    }
    if (msg.action === 'trigger' && msg.characterUid) {
      const it = state.instances.find(i => i.uid === msg.characterUid || i.defId === msg.characterUid);
      if (it) triggerAction(it, msg.name || 'jump', 1200);
    }
    if (msg.action === 'clearKeys') { state.keysDown.clear(); state.lastKeys = []; renderKeys(); }
  }

  // --- Input handling ---
  function normKey(k) {
    if (!k) return '';
    const map = { 'Control':'Ctrl','ControlKey':'Ctrl','Escape':'Esc','Back':'Backspace','Return':'Enter',' ':'Space','Spacebar':'Space','Oemtilde':'`','OemPeriod':'.','Oemcomma':',','OemMinus':'-','Oemplus':'+','OemQuestion':'/','OemSemicolon':';','OemQuotes':"'",'OemOpenBrackets':'[','OemCloseBrackets':']','OemPipe':'\\' };
    if (map[k]) return map[k];
    if (k.startsWith('D') && k.length === 2 && /\d/.test(k[1])) return k[1];
    if (k.startsWith('NumPad')) return k.slice(6);
    return k.length === 1 ? k.toUpperCase() : k;
  }

  function pushKeyDisplay(key) {
    const k = normKey(key);
    if (!k) return;
    state.lastKeys.push({ k, t: performance.now() });
    if (state.lastKeys.length > 18) state.lastKeys.shift();
    renderKeys();
  }

  function renderKeys() {
    const show = (state.config && state.config.overlay && state.config.overlay.showKeyboard);
    if (!show) { keysEl.innerHTML = ''; return; }
    const now = performance.now();
    // keep recent + held
    state.lastKeys = state.lastKeys.filter(e => (now - e.t) < 2500 || state.keysDown.has(e.k));
    keysEl.innerHTML = '';
    for (const e of state.lastKeys.slice(-14)) {
      const el = document.createElement('div');
      const down = state.keysDown.has(e.k);
      const age = now - e.t;
      el.className = 'keycap' + (down ? ' down' : '') + (!down && age > 1500 ? ' fade' : '');
      el.textContent = e.k;
      keysEl.appendChild(el);
    }
  }

  function onKeyDown(key) {
    const k = normKey(key);
    if (!k) return;
    if (!state.keysDown.has(k)) pushKeyDisplay(k);
    state.keysDown.add(k);
    state.lastInputAt = performance.now();
    renderKeys();
    // trigger typing reaction on characters
    for (const it of state.instances) {
      if (!it.enabled) continue;
      it.lastKeyTap = performance.now();
      it.pawPhase = (it.pawPhase + 1) % 2;
      if (it.sleeping) { it.sleeping = false; it.action = 'idle'; }
      if (it.action !== 'jump' && it.action !== 'run') it.action = 'type';
      it.actionUntil = performance.now() + 220;
    }
  }
  function onKeyUp(key) {
    const k = normKey(key);
    state.keysDown.delete(k);
    renderKeys();
  }

  function onMouseMove(x, y, fromRemote) {
    // If from remote hook, coordinates are screen coords; map to overlay window size proportionally.
    // If local, they're already in window coords.
    let mx = x, my = y;
    if (fromRemote) {
      // map screen coords to this window; best-effort using window.screen
      const sw = window.screen ? (window.screen.width || state.width) : state.width;
      const sh = window.screen ? (window.screen.height || state.height) : state.height;
      mx = (x / Math.max(1, sw)) * state.width;
      my = (y / Math.max(1, sh)) * state.height;
    }
    state.mouse.x = mx;
    state.mouse.y = my;
    state.mouse.movedAt = performance.now();
    state.lastInputAt = performance.now();
  }
  function onMouseDown(btn) {
    state.mouse.down = true;
    state.mouse.button = btn;
    state.lastInputAt = performance.now();
    mouseBadge.classList.add('active');
    mouseBadge.classList.toggle('right', btn === 'right');
    mouseBadge.textContent = btn === 'right' ? 'R-CLICK' : btn === 'middle' ? 'M-CLICK' : 'CLICK';
    // make nearest character react
    let best = null, bd = Infinity;
    for (const it of state.instances) {
      if (!it.enabled) continue;
      const d = Math.abs(it.x - state.mouse.x);
      if (d < bd) { bd = d; best = it; }
    }
    if (best) triggerAction(best, 'jump', 700);
  }
  function onMouseUp() {
    state.mouse.down = false;
    mouseBadge.classList.remove('active','right');
    mouseBadge.textContent = 'MOUSE';
  }

  function triggerAction(it, action, ms) {
    it.action = action;
    it.actionUntil = performance.now() + ms;
    if (action === 'jump') it.vy = -7 * (it.scale || 1);
    if (action === 'sleep') { it.sleeping = true; it.sit = true; }
    if (action === 'sit') { it.sit = true; it.sleeping = false; }
  }

  // local listeners (also useful for desktop window / preview)
  window.addEventListener('mousemove', (e) => onMouseMove(e.clientX, e.clientY, false));
  window.addEventListener('mousedown', (e) => onMouseDown(e.button === 2 ? 'right' : e.button === 1 ? 'middle' : 'left'));
  window.addEventListener('mouseup', () => onMouseUp());
  window.addEventListener('keydown', (e) => { onKeyDown(e.key.length === 1 ? e.key.toUpperCase() : e.key); });
  window.addEventListener('keyup', (e) => { onKeyUp(e.key.length === 1 ? e.key.toUpperCase() : e.key); });
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  // --- Behavior / physics ---
  function updateCharacter(it, dt) {
    if (!it.enabled) return;
    const def = getCharacterDef(it.defId);
    const gY = groundY();
    const scale = (it.scale || 1) * ((state.config && state.config.overlay && state.config.overlay.scale) || 1);
    it._renderScale = scale;
    const speed = (it.speed || 1) * 90; // px/sec base
    const now = performance.now();

    // blink
    it.nextBlink -= dt * 1000;
    if (it.blinkT > 0) it.blinkT -= dt * 1000;
    else if (it.nextBlink <= 0) { it.blinkT = 140; it.nextBlink = 1800 + Math.random() * 2600; }

    // idle sleep after inactivity
    const idleFor = now - state.lastInputAt;
    if (idleFor > 25000 && !it.sleeping && it.action !== 'jump') {
      it.sleeping = true; it.sit = true; it.action = 'sleep';
    }
    if (idleFor < 1000 && it.sleeping) { it.sleeping = false; it.sit = false; it.action = 'idle'; }

    // action timeout
    if (it.actionUntil && now > it.actionUntil && it.action !== 'sleep') {
      if (state.keysDown.size > 0) it.action = 'type';
      else it.action = 'idle';
      it.actionUntil = 0;
    }

    // decide movement
    let targetX = null;
    const mouse = state.mouse;
    const dxMouse = mouse.x - it.x;
    const distMouse = Math.abs(dxMouse);

    if (def.type === 'dog') {
      // Iggy: chase cursor when far, sit/sleep when idle
      if (it.sleeping) {
        targetX = null;
      } else if (distMouse > 140) {
        targetX = mouse.x - Math.sign(dxMouse) * 60;
      } else if (distMouse > 90 && (now - mouse.movedAt) < 1500) {
        targetX = mouse.x - Math.sign(dxMouse) * 50;
      } else {
        targetX = null;
      }
      // occasional playful jump when mouse clicks nearby
    } else {
      // humanoids: mild follow to keep on screen and react; mostly stay near their base but drift toward mouse a bit
      const baseX = it.homeX != null ? it.homeX : it.x;
      if (it.homeX == null) it.homeX = it.x;
      if (Math.abs(mouse.x - baseX) < 500 && distMouse > 260 && (now - mouse.movedAt) < 1200) {
        targetX = mouse.x + (it.homeX < mouse.x ? -120 : 120);
      } else if (Math.abs(it.x - it.homeX) > 220) {
        targetX = it.homeX;
      } else {
        targetX = null;
      }
    }

    // movement physics
    const onGround = it.y >= gY - 0.5;
    if (it.y > gY) { it.y = gY; it.vy = 0; }
    if (!onGround) {
      it.vy += 28 * dt; // gravity
      it.y += it.vy * 60 * dt;
      if (it.y >= gY) { it.y = gY; it.vy = 0; if (it.action === 'jump') { it.action = 'idle'; it.actionUntil = 0; } }
    } else {
      it.y = gY;
      if (it.vy > 0) it.vy = 0;
    }

    if (targetX != null && !it.sleeping && it.action !== 'sit') {
      const dx = targetX - it.x;
      const adx = Math.abs(dx);
      const run = adx > 220;
      const spd = speed * (run ? 2.0 : 1.0) * (def.type === 'dog' ? 1.15 : 0.75);
      if (adx > 6) {
        it.dir = dx > 0 ? 1 : -1;
        it.x += Math.sign(dx) * Math.min(adx, spd * dt);
        if (onGround && it.action !== 'jump' && it.action !== 'type') it.action = run ? 'run' : 'walk';
      } else {
        if (onGround && it.action !== 'jump' && it.action !== 'type' && !it.sleeping) it.action = 'idle';
      }
    } else {
      if (onGround && it.action !== 'jump' && it.action !== 'type' && !it.sleeping) {
        it.action = it.sit ? 'sit' : 'idle';
      }
      if (it.sleeping) it.action = 'sleep';
    }

    // keep on screen
    const margin = 60;
    it.x = Math.max(margin, Math.min(state.width - margin, it.x));

    // bob/step
    const moving = (it.action === 'walk' || it.action === 'run');
    it.step += dt * (it.action === 'run' ? 14 : it.action === 'walk' ? 9 : 3);
    it.bob += dt * (moving ? 10 : 2.2);

    // facing: mostly toward mouse when close/typing
    if (state.keysDown.size > 0 || (now - it.lastKeyTap) < 300) {
      // face mouse while interacting
      if (Math.abs(dxMouse) > 10) it.dir = dxMouse > 0 ? 1 : -1;
    }
  }

  function drawShadow(x, y, s, alpha=0.25) {
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y + 6*s, 38*s, 10*s, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
  }

  function roundRect(x,y,w,h,r,fill,stroke) {
    ctx.beginPath();
    ctx.moveTo(x+r,y);
    ctx.arcTo(x+w,y,x+w,y+h,r);
    ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r);
    ctx.arcTo(x,y,x+w,y,r);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }

  function drawNameTag(it, x, y, s) {
    ctx.save();
    ctx.font = `bold ${Math.max(10, 12*s)}px Segoe UI, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const name = it.name;
    const w = ctx.measureText(name).width + 14*s;
    const h = 20*s;
    const yy = y - 92*s;
    ctx.fillStyle = 'rgba(20,10,35,0.72)';
    ctx.strokeStyle = 'rgba(255,204,0,0.75)';
    ctx.lineWidth = 2;
    roundRect(x - w/2, yy - h, w, h, 8*s, true, true);
    ctx.fillStyle = '#fff3bf';
    ctx.fillText(name, x, yy - 4*s);
    ctx.restore();
  }

  function drawSpeech(it, x, y, s) {
    if (!it.speech || performance.now() > it.speechUntil) return;
    ctx.save();
    ctx.font = `bold ${Math.max(10, 12*s)}px Segoe UI, sans-serif`;
    ctx.textAlign = 'center';
    const text = it.speech;
    const w = ctx.measureText(text).width + 16*s;
    const h = 22*s;
    const bx = x + 30*s;
    const by = y - 120*s;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    roundRect(bx - w/2, by - h, w, h, 10*s, true, true);
    ctx.beginPath(); ctx.moveTo(bx-10*s, by); ctx.lineTo(bx-2*s, by+8*s); ctx.lineTo(bx+6*s, by); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2a1830';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx, by - h/2);
    ctx.restore();
  }

  function drawZzz(x, y, s, t) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = `bold ${16*s}px Segoe UI, sans-serif`;
    for (let i=0;i<3;i++){
      const o = (t*0.001 + i*0.6) % 1.8;
      ctx.globalAlpha = Math.max(0, 1 - o/1.8);
      ctx.fillText('Z', x + 20*s + i*10*s, y - 70*s - o*28*s);
    }
    ctx.restore();
  }
