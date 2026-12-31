const $ = (id) => document.getElementById(id),
  api = window.overlayAPI;
const defaults = {
  opacity: 1,
  scale: 1,
  alwaysOnTop: true,
  clickThrough: false,
  mirror: false,
  keyboardHook: true,
  mouseHook: true,
  labels: true,
  breathe: true,
  accent: "#ffa7b3",
  mouseColor: "#fffdf9",
  keyboardColor: "#d5d3dc",
  keyColor: "#fffefa",
  textColor: "#26242b",
  keyboardLight: false,
  lightColor: "#80bfff",
  lightIntensity: 0.7,
  fps: 60,
  duration: 220,
};
let config = { ...defaults },
  visible = false;
try {
  Object.assign(config, JSON.parse(localStorage.getItem("pawframe-settings")));
} catch {}
function sync() {
  for (const k in defaults) {
    const el = $(k);
    if (el.type === "checkbox") el.checked = config[k];
    else if (el.type === "color") el.value = config[k];
    else {
      el.value = Math.round(
        config[k] * (["duration", "fps"].includes(k) ? 1 : 100),
      );
      $(k + "Out").value =
        el.value + (k === "duration" ? " ms" : k === "fps" ? " FPS" : "%");
    }
  }
  $("pause").textContent = config.paused ? "Retomar reações" : "Pausar reações";
  localStorage.setItem("pawframe-settings", JSON.stringify(config));
  api.sendConfig(config).then(refresh);
}
for (const k in defaults)
  $(k).oninput = ({ target: t }) => {
    config[k] =
      t.type === "checkbox"
        ? t.checked
        : t.type === "range"
          ? Number(t.value) / (["duration", "fps"].includes(k) ? 1 : 100)
          : t.value;
    sync();
  };
$("pause").onclick = () => {
  config.paused = !config.paused;
  sync();
};
$("reset").onclick = () => {
  config = { ...defaults, paused: config.paused };
  sync();
};
let light = false;
$("back").onclick = () => {
  light = !light;
  $("back").textContent = light ? "Claro" : "Escuro";
  document.querySelector(".stage").style.background = light ? "#ddd" : "";
};
for (const btn of document.querySelectorAll("nav button"))
  btn.onclick = () => {
    for (const item of document.querySelectorAll("nav button")) {
      item.classList.toggle("selected", btn === item);
      item.setAttribute("aria-pressed", String(btn === item));
      $(item.dataset.page).hidden = btn !== item;
    }
  };
for (const item of document.querySelectorAll("nav button")) item.setAttribute("aria-pressed", String(item.classList.contains("selected")));
const dialog = document.querySelector("dialog");
$("setup").onclick = () => dialog.showModal();
$("close").onclick = () => dialog.close();
$("show").onclick = async () => {
  await api.openOverlay();
  dialog.close();
  sync();
};
$("floating").onclick = async () => {
  if (visible) await api.closeOverlay();
  else await api.openOverlay();
  sync();
};
for (const btn of document.querySelectorAll(".copy"))
  btn.onclick = async () => {
    await api.copyUrl();
    btn.textContent = "Copiado!";
    setTimeout(() => (btn.textContent = "Copiar URL"), 1500);
  };
async function refresh() {
  const s = await api.getStatus();
  visible = s.visible;
  $("floating").textContent = visible ? "Ocultar janela" : "Janela flutuante";
  $("address").textContent = s.url;
  if (!$("preview").src) $("preview").src = s.url + "?preview=1";
  const state = !s.hookAvailable
    ? "Captura indisponível"
    : config.paused || (!config.keyboardHook && !config.mouseHook)
      ? "Reações pausadas"
      : "Captura ativa";
  $("status").textContent = state;
  $("status").className = state === "Captura ativa" ? "active" : "";
}
sync();
setInterval(refresh, 1000);
function listPresets() {
  const select = $("presets"),
    current = select.value;
  select.replaceChildren(new Option("Escolher preset", ""));
  let presets = {};
  try {
    presets = JSON.parse(localStorage.getItem("pawframe-presets") || "{}");
  } catch {}
  for (const name of Object.keys(presets)) select.add(new Option(name, name));
  select.value = current;
  return presets;
}
$("savePreset").onclick = () => {
  $("presetName").value = "";
  $("presetDialog").showModal();
  $("presetName").focus();
};
$("presetCancel").onclick = () => $("presetDialog").close();
$("presetForm").onsubmit = event => {
  event.preventDefault();
  const name = $("presetName").value;
  if (!name.trim()) return;
  const presets = listPresets();
  if (presets[name.trim()] && !confirm("Substituir o preset existente?"))
    return;
  presets[name.trim()] = { ...config, paused: false };
  localStorage.setItem("pawframe-presets", JSON.stringify(presets));
  listPresets();
  $("presets").value = name.trim();
  $("presetDialog").close();
};
$("loadPreset").onclick = () => {
  const name = $("presets").value,
    presets = listPresets(),
    value = presets[name];
  if (value) {
    config = { ...defaults, ...value, paused: config.paused };
    sync();
  }
};
$("deletePreset").onclick = () => {
  const name = $("presets").value;
  if (!name || !confirm(`Excluir o preset “${name}”?`)) return;
  const presets = listPresets();
  delete presets[name];
  localStorage.setItem("pawframe-presets", JSON.stringify(presets));
  listPresets();
};
$("exportSettings").onclick = () => {
  const blob = new Blob(
    [JSON.stringify({ version: 1, settings: config }, null, 2)],
    { type: "application/json" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "pawframe-config.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$("importSettings").onclick = () => $("importFile").click();
$("importFile").onchange = async (e) => {
  try {
    const file = e.target.files[0];
    if (!file || file.size > 65536) throw Error();
    const data = JSON.parse(await file.text());
    if (
      data.version !== 1 ||
      !data.settings ||
      typeof data.settings !== "object"
    )
      throw Error();
    const cleaned = {};
    const limits = {
      opacity: [0.2, 1],
      scale: [0.5, 2],
      duration: [100, 600],
      fps: [15, 60],
      lightIntensity: [0, 1],
    };
    for (const [key, def] of Object.entries(defaults)) {
      const value = data.settings[key] ?? def;
      if (typeof value !== typeof def) throw Error();
      if (typeof def === "string" && !/^#[0-9a-f]{6}$/i.test(value))
        throw Error();
      if (
        typeof def === "number" &&
        (!Number.isFinite(value) ||
          value < limits[key][0] ||
          value > limits[key][1])
      )
        throw Error();
      cleaned[key] = value;
    }
    if (!confirm("Aplicar as configurações importadas?")) return;
    config = { ...defaults, ...cleaned, paused: config.paused };
    sync();
  } catch {
    alert("Arquivo de configuração inválido.");
  } finally {
    e.target.value = "";
  }
};
listPresets();
api.onPaused((paused) => {
  config.paused = paused;
  sync();
});
