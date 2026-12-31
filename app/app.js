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
      el.value = Math.round(config[k] * (k === "duration" ? 1 : 100));
      $(k + "Out").value = el.value + (k === "duration" ? " ms" : "%");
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
          ? Number(t.value) / (k === "duration" ? 1 : 100)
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
      $(item.dataset.page).hidden = btn !== item;
    }
  };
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
