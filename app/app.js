const $ = (id) => document.getElementById(id),
  api = window.overlayAPI;
const catalog = window.ProFrameCatalog;
for (const [key, options] of Object.entries(catalog.options))
  for (const [value, label] of options) $(key).add(new Option(label, value));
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
  keyboardColor: "#161619",
  keyColor: "#242428",
  textColor: "#d4d4dd",
  keyboardLight: true,
  keyboardRgb: true,
  catStyle: "classic",
  background: "transparent",
  deskStyle: "white",
  padStyle: "gray",
  keyboardModel: "tkl",
  keyboardFinish: "custom",
  lightColor: "#80bfff",
  lightIntensity: 0.7,
  fps: 60,
  duration: 220,
  pauseShortcut: "CommandOrControl+Shift+P",
};
let config = { ...defaults },
  visible = false;
try {
  Object.assign(config, JSON.parse(localStorage.getItem("pawframe-settings")));
} catch {}
function sync() {
  config.keyboardDesignRevision = 1;
  for (const k in defaults) {
    const el = $(k);
    if (el.type === "checkbox") el.checked = config[k];
    else if (el.type === "color" || el.tagName === "SELECT") el.value = config[k];
    else {
      el.value = Math.round(
        config[k] * (["duration", "fps"].includes(k) ? 1 : 100),
      );
      $(k + "Out").value =
        el.value + (k === "duration" ? " ms" : k === "fps" ? " FPS" : "%");
    }
  }
  $("pause").textContent = config.paused ? "Retomar reações" : "Pausar reações";
  $("characterTitle").textContent = catalog.cat(config.catStyle).name;
  for(const button of $("catGallery").children) {
    const selected=button.dataset.cat===config.catStyle;
    button.setAttribute("aria-pressed",String(selected));
    button.classList.toggle("chosen",selected);
  }
  localStorage.setItem("pawframe-settings", JSON.stringify(config));
  persist();
  api.sendConfig(config).then(result => {
    $("shortcutStatus").textContent = result.shortcutOk === false
      ? "Atalho em uso por outro aplicativo. Escolha outro."
      : "Atalho global registrado.";
    if (result.shortcutOk === false) {
      config.pauseShortcut = result.pauseShortcut;
      $("pauseShortcut").value = config.pauseShortcut;
      persist();
    }
    refresh();
  });
}
function persist() {
  let presets = {};
  try { presets = JSON.parse(localStorage.getItem("pawframe-presets") || "{}"); } catch {}
  api.writePreferences({ version: 2, settings: config, presets });
}
for (const k in defaults)
  $(k).oninput = ({ target: t }) => {
    config[k] =
      t.type === "checkbox"
        ? t.checked
        : t.type === "range"
          ? Number(t.value) / (["duration", "fps"].includes(k) ? 1 : 100)
          : t.value;
    if(["keyboardColor","keyColor","textColor"].includes(k)) config.keyboardFinish="custom";
    sync();
  };
for(const cat of catalog.cats) {
  const button=document.createElement("button");
  button.type="button";button.dataset.cat=cat.id;
  const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");
  icon.setAttribute("viewBox","0 0 64 52");icon.setAttribute("aria-hidden","true");
  icon.innerHTML='<path d="M8 39 Q5 24 13 17 L12 3 L26 12 Q32 10 38 12 L52 3 L51 17 Q59 26 56 39 Q32 54 8 39" fill="'+cat.fur+'" stroke="#777" stroke-width="1.5"/>'+
    (cat.pattern!=="plain"?'<path d="M15 18 Q23 8 30 20 L26 34 L13 30 Z" fill="'+cat.mark+'"/>':"")+
    '<circle cx="23" cy="29" r="2.5" fill="'+cat.eye+'"/><circle cx="42" cy="29" r="2.5" fill="'+cat.eye+'"/><path d="M28 35 q4 5 8 0" fill="none" stroke="'+cat.eye+'" stroke-width="2"/>';
  const name=document.createElement("span");name.textContent=cat.name;
  button.append(icon,name);button.onclick=()=>{config.catStyle=cat.id;sync();};
  $("catGallery").append(button);
}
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
  $("status").title = s.hookError || state;
  $("status").className = state === "Captura ativa" ? "active" : "";
}
let captureTest = null;
$("testCapture").onclick = async () => {
  const initial = await api.getStatus();
  clearInterval(captureTest);
  $("captureResult").textContent = initial.hookAvailable
    ? "Aguardando uma tecla ou clique por 10 segundos…"
    : initial.hookError || "Captura indisponível.";
  if (!initial.hookAvailable) return;
  const deadline = Date.now() + 10000;
  captureTest = setInterval(async () => {
    const status = await api.getStatus();
    if (status.lastInputAt > initial.lastInputAt) {
      $("captureResult").textContent = "Entrada recebida. Confira a reação na prévia e no OBS.";
      clearInterval(captureTest);
    } else if (Date.now() > deadline) {
      $("captureResult").textContent = "Nenhuma entrada recebida. Confira se as reações estão pausadas.";
      clearInterval(captureTest);
    }
  }, 300);
};
async function start() {
  const saved = await api.readPreferences();
  if (saved?.version === 2 && saved.settings && saved.presets) {
    config = { ...defaults, ...saved.settings };
    localStorage.setItem("pawframe-presets", JSON.stringify(saved.presets));
  }
  if(config.keyboardDesignRevision!==1) {
    for(const key of ["keyboardColor","keyColor","textColor","keyboardLight","keyboardRgb"])
      config[key]=defaults[key];
    config.keyboardDesignRevision=1;
  }
  for(const key of Object.keys(catalog.options))
    if(!catalog.valid(key,config[key]))config[key]=defaults[key];
  listPresets();
  sync();
  setInterval(refresh, 1000);
}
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
  persist();
  listPresets();
  $("presets").value = name.trim();
  $("presetDialog").close();
};
$("loadPreset").onclick = () => {
  const name = $("presets").value,
    presets = listPresets(),
    value = presets[name];
  if (value) {
    try {
      config = { ...catalog.cleanSettings(value,defaults), paused: config.paused };
      sync();
    } catch {
      alert("Este preset contém uma configuração inválida. Escolha outro preset.");
    }
  }
};
$("deletePreset").onclick = () => {
  const name = $("presets").value;
  if (!name || !confirm(`Excluir o preset “${name}”?`)) return;
  const presets = listPresets();
  delete presets[name];
  localStorage.setItem("pawframe-presets", JSON.stringify(presets));
  persist();
  listPresets();
};
$("exportSettings").onclick = () => {
  const blob = new Blob(
    [JSON.stringify({ version: 2, settings: config, presets: listPresets() }, null, 2)],
    { type: "application/json" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "proframe-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$("importSettings").onclick = () => $("importFile").click();
$("importFile").onchange = async (e) => {
  try {
    const file = e.target.files[0];
    if (!file || file.size > 1000000) throw Error();
    const data = JSON.parse(await file.text());
    if (
      ![1, 2].includes(data.version) ||
      !data.settings ||
      typeof data.settings !== "object"
    )
      throw Error();
    const cleaned = catalog.cleanSettings(data.settings, defaults);
    if (!confirm("Aplicar as configurações importadas?")) return;
    if (data.version === 2 && data.presets && typeof data.presets === "object" && !Array.isArray(data.presets)) {
      const entries = Object.entries(data.presets);
      if (entries.length > 100 || entries.some(([name, value]) => !name.trim() || name.length > 60 || !value || typeof value !== "object" || Array.isArray(value))) throw Error();
      localStorage.setItem("pawframe-presets", JSON.stringify(Object.fromEntries(entries.map(([name,value])=>[name,catalog.cleanSettings(value,defaults)]))));
      listPresets();
    }
    config = { ...defaults, ...cleaned, paused: config.paused };
    sync();
  } catch {
    alert("Arquivo de configuração inválido.");
  } finally {
    e.target.value = "";
  }
};
start();
api.onPaused((paused) => {
  config.paused = paused;
  sync();
});
