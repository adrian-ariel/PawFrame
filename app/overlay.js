const canvas = document.querySelector("canvas"),
  c = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
if (params.has("window")) document.body.className = "window";
let cfg = {},
  x = 0,
  y = 0,
  tx = 0,
  ty = 0;
const keys = new Map(),
  buttons = new Map();
function reset() {
  keys.clear();
  buttons.clear();
  tx = ty = 0;
}
function input(e) {
  if (e.type === "config") {
    const next = e.payload;
    if (
      next.paused ||
      next.keyboardHook !== cfg.keyboardHook ||
      next.mouseHook !== cfg.mouseHook
    )
      reset();
    cfg = next;
    canvas.style.opacity = cfg.opacity ?? 1;
    return;
  }
  if (cfg.paused) return;
  if (e.type === "mousemove") {
    tx = (e.x - 0.5) * 86;
    ty = (e.y - 0.5) * 34;
    return;
  }
  const mouse = e.type.startsWith("mouse");
  const map = mouse ? buttons : keys,
    id = mouse ? e.button : e.vk;
  if (e.type.endsWith("down") && !map.get(id)?.held) {
    map.delete(id);
    map.set(id, { held: true, start: performance.now(), label: e.key });
  } else if (e.type.endsWith("up") && map.has(id)) map.get(id).held = false;
}
function connect() {
  const ws = new WebSocket("ws://" + location.host + "/ws");
  ws.onmessage = (e) => input(JSON.parse(e.data));
  ws.onclose = () => {
    reset();
    setTimeout(connect, 1000);
  };
}
connect();
const ink = "#26242b",
  white = "#fffdf9",
  pink = "#ffa7b3";
function paint(path, fill, stroke = ink, width = 5) {
  if (fill) {
    c.fillStyle = fill;
    c.fill(path);
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke(path);
  }
}
function oval(a, b, w, h, ...style) {
  const p = new Path2D();
  p.ellipse(a, b, w, h, 0, 0, Math.PI * 2);
  paint(p, ...style);
}
function box(a, b, w, h, r, ...style) {
  const p = new Path2D();
  p.roundRect(a, b, w, h, r);
  paint(p, ...style);
}
function line(d, ...style) {
  paint(new Path2D(d), ...style);
}
function text(s, a, b, size, color = ink) {
  c.font = "bold " + size + "px Segoe UI";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = color;
  if (cfg.mirror) {
    c.save();
    c.translate(a, b);
    c.scale(-1, 1);
    c.fillText(s, 0, 0);
    c.restore();
  } else c.fillText(s, a, b);
}
const names = {
  8: "Backspace",
  9: "Tab",
  13: "Enter",
  20: "Caps",
  27: "Esc",
  32: "Espaço",
  33: "PgUp",
  34: "PgDn",
  35: "End",
  36: "Home",
  37: "←",
  38: "↑",
  39: "→",
  40: "↓",
  45: "Ins",
  46: "Del",
  91: "Win E",
  92: "Win D",
  160: "Shift E",
  161: "Shift D",
  162: "Ctrl E",
  163: "Ctrl D",
  164: "Alt E",
  165: "Alt D",
};
function label(k) {
  if ((k >= 48 && k <= 57) || (k >= 65 && k <= 90))
    return String.fromCharCode(k);
  if (k >= 96 && k <= 105) return "Num " + (k - 96);
  return names[k] || keys.get(k)?.label || String(k);
}
const rows = ["1234567890", "QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
function keyboard() {
  c.save();
  c.translate(33, 225);
  c.transform(1, 0, 0.28, 1, 0, 0);
  box(-6, 5, 329, 125, 12, "#817f88");
  box(-6, 0, 329, 123, 11, cfg.keyboardColor || "#d5d3dc");
  rows.forEach((row, i) => {
    const key = (k, s, a, w) => {
      const on = keys.has(k);
      box(
        a,
        7 + i * 24 + (on ? 2 : 0),
        w,
        20,
        4,
        on ? cfg.accent : cfg.keyColor || "#fffefa",
        "#66646f",
        1.6,
      );
      if (cfg.keyboardLight && !on) {
        c.save();
        c.globalAlpha = cfg.lightIntensity ?? 0.7;
        c.shadowColor = cfg.lightColor || "#80bfff";
        c.shadowBlur = 10;
        box(a, 7 + i * 24, w, 20, 4, null, cfg.lightColor || "#80bfff", 2);
        c.restore();
      }
      text(s, a + w / 2, 18 + i * 24 + (on ? 2 : 0), 12, cfg.textColor || ink);
    };
    const start = [6, 6, 21, 6][i];
    Array.from(row).forEach((s, j) =>
      key(s.charCodeAt(0), s, start + j * 31, 27),
    );
    if (i === 2) key(186, "Ç", start + 9 * 31, 27);
  });
  box(
    94,
    103,
    125,
    15,
    4,
    keys.has(32) ? cfg.accent : cfg.keyColor || "#fffefa",
    "#66646f",
    1.6,
  );
  text("SPACE", 156, 110, 10, cfg.textColor || ink);
  c.restore();
}
let lastFrame = 0;
function frame(now) {
  if (now - lastFrame < 1000 / (cfg.fps || 60)) {
    requestAnimationFrame(frame);
    return;
  }
  lastFrame = now;
  const w = innerWidth,
    h = innerHeight,
    d = devicePixelRatio;
  if (
    canvas.width !== Math.round(w * d) ||
    canvas.height !== Math.round(h * d)
  ) {
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
  }
  c.resetTransform();
  c.clearRect(0, 0, canvas.width, canvas.height);
  const scale = Math.min(canvas.width / 612, canvas.height / 354);
  c.translate(canvas.width / 2, canvas.height / 2);
  c.scale(cfg.mirror ? -scale : scale, scale);
  c.translate(-306, -177);
  c.lineJoin = c.lineCap = "round";
  for (const map of [keys, buttons])
    for (const [k, v] of map)
      if (!v.held && now - v.start < (cfg.duration || 180)) continue;
      else if (!v.held) map.delete(k);
  x += (tx - x) * 0.22;
  y += (ty - y) * 0.22;
  const accent = cfg.accent || pink,
    tap = keys.size > 0,
    click = buttons.size > 0;
  const mx = 473 + x,
    my = 272 + y;
  c.save();
  c.translate(0, cfg.breathe === false ? 0 : Math.sin(now / 530) * 2);
  line(
    "M113 232 Q108 172 143 124 L135 37 Q135 21 150 29 L230 73 Q301 51 373 73 L453 29 Q468 21 467 40 L458 123 Q494 167 491 232 Z",
    white,
  );
  line("M158 56 L164 104 L204 82 Z M444 56 L438 104 L398 82 Z", pink, null);
  c.translate(x * 0.29, y * 0.4);
  for (const a of [245, 358]) {
    oval(a + (a < 300 ? -21 : 21), 170, 17, 7, "#ffc5c9", null);
    oval(a, 147, 9, now % 4100 < 130 ? 1.6 : 11, ink, null);
  }
  line("M284 159 Q293 174 302 158 Q311 174 320 159", null, ink, 5);
  c.restore();
  box(376, 220, 222, 116, 25, "#51515c", ink, 5);
  box(383, 227, 208, 102, 20, null, "#898993", 2);
  keyboard();
  c.save();
  c.translate(mx, my);
  oval(0, 6, 36, 44, "#b4b4be");
  c.translate(0, 9);
  c.scale(1, -1);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    const active = buttons.has(side < 0 ? 0 : 2);
    line(
      "M0 -38 Q34 -38 36 1 L0 1 Z",
      active ? accent : cfg.mouseColor || white,
      ink,
      3,
    );
    if (active) line("M23 -46 L33 -58 M38 -33 L53 -38", null, accent, 6);
    c.restore();
  }
  box(-5, -28, 10, 20, 5, buttons.has(1) ? accent : "#777580", ink, 2);
  c.restore();
  // The forearm stays attached to the shoulder as the mouse moves.
  const lean = (Number(buttons.has(2)) - Number(buttons.has(0))) * 11;
  const end = my - 21 + (click ? 9 : 0);
  line(
    "M397 188 Q404 248 " +
      (mx + lean - 26) +
      " " +
      end +
      " q28 31 51 -5 Q" +
      (mx + lean + 21) +
      " 212 448 176",
    white,
  );
  if (tap) {
    const last = [...keys.keys()].at(-1);
    const char = String.fromCharCode(last);
    const row = rows.findIndex((r) => r.includes(char));
    const target =
      row < 0
        ? last === 32
          ? 310
          : 165
        : 33 +
          [6, 6, 21, 6][row] +
          rows[row].indexOf(char) * 31 +
          14 +
          0.28 * (17 + 24 * row);
    const shoulder = Math.max(134, Math.min(220, target));
    line(
      `M${shoulder - 25} 167 Q${target - 36} 190 ${target - 21} 220 q20 18 42 -3 Q${target + 35} 191 ${shoulder + 25} 167`,
      white,
    );
    line(
      `M${target - 31} 213 l-10 4 M${target + 31} 213 l10 4`,
      null,
      accent,
      5,
    );
  } else {
    line("M124 221 Q121 133 167 132 Q215 129 195 221 Z", white);
    oval(161, 189, 14, 12, pink, null);
    for (const [a, b] of [
      [144, 170],
      [160, 158],
      [178, 168],
    ])
      oval(a, b, 5, 7, pink, null);
  }
  if (cfg.labels !== false) {
    let pos = 306;
    const labels = [...keys.keys()].slice(-4).map(label);
    const widths = labels.map((s) => Math.min(130, 28 + s.length * 10));
    pos -= widths.reduce((a, b) => a + b + 6, 0) / 2;
    labels.forEach((s, i) => {
      box(pos, 7, widths[i], 36, 9, ink, accent, 2);
      text(
        s,
        pos + widths[i] / 2,
        25,
        Math.min(18, ((widths[i] - 10) / s.length) * 1.6),
        white,
      );
      pos += widths[i] + 6;
    });
    if (click) {
      box(443, 144, 157, 34, 9, ink, accent, 2);
      text(
        [...buttons.keys()].map((b) => ["Esq.", "Meio", "Dir."][b]).join(" + "),
        521,
        161,
        16,
        white,
      );
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
