Directory tree
Tree
Código
overlay-free/
Copy path
package.json
Dependências (electron, ws, uiohook-napi, electron-builder) e scripts
Copy path
electron-builder.json
Configuração de build/instalador Windows (.exe)
Copy path
src/
Copy path
main/
Main process (Node/Electron)
Copy path
index.js
Ciclo de vida do app, tray e criação de janelas
Copy path
windows.js
Fábrica de janelas: painel e overlay transparente/click-through
Copy path
ipc.js
Handlers IPC (painel ↔ main: config, arquivos, estado)
Copy path
input-hook.js
Hook global Windows (uiohook-napi) de teclas/mouse/cliques
Copy path
server.js
Servidor local HTTP (serve overlays p/ OBS) + WebSocket
Copy path
storage.js
Leitura/escrita JSON de config e pacotes em userData
Copy path
prompt-builder.js
Gera o prompt guiado estruturado para IA externa
Copy path
preload/
Ponte segura (contextIsolation: true)
Copy path
index.js
Expõe API restrita via contextBridge ao painel
Copy path
renderer/
UI do painel de controle (React/Vite ou HTML/CSS/JS)
Copy path
index.html
Shell do painel
Copy path
app.js
Rotas/estado: galeria, editor padrão, criador IA, ajustes
Copy path
styles.css
Tema escuro (#121318, #00E5A0, #9D7BFF)
Copy path
components/
Cards de overlay, mapeador de teclas, copiar prompt IA
Copy path
overlay/
Runtime leve do personagem (janela nativa + OBS Browser Source)
Copy path
index.html
Canvas/DOM transparente sem bordas
Copy path
runtime.js
Cliente WS, máquina de estados e animações reativas
Copy path
style.css
Fundo 100% transparente e posicionamento
Copy path
assets/
Copy path
icons/
Ícone do app (.ico) e bandeja (tray)
Copy path
default-overlays/
Overlays padrão embutidos (ex.: gato-dev, tecla-viva)
Copy path
<id>/
Copy path
manifest.json
Metadados, mapa de teclas/ações, posição e sprites/SVG
Copy path
media/
Imagens/frames/SVGs das reações (idle, teclando, clique)
Copy path
userData/ (runtime no OS)
%APPDATA%/overlay-free/
Copy path
config.json
Porta HTTP/WS, overlay ativo, escala, alwaysOnTop
Copy path
custom-overlays/
Overlays criados manualmente ou importados via IA
Copy path

Responsabilidades principais

main/input-hook.js: captura eventos globais de teclado/mouse fora do foco no Windows via uiohook-napi e emite eventos normalizados (keydown, keyup, mousemove, mousedown).

main/server.js: sobe HTTP local (ex.: 127.0.0.1:4747) para servir src/overlay/ e mídias ao OBS Browser Source, além do servidor WebSocket na mesma porta para broadcast em tempo real.

main/windows.js: cria a janela do painel e a janela opcional de overlay transparente (transparent: true, frame: false, alwaysOnTop: true, setIgnoreMouseEvents(true)).

main/storage.js: gerencia config.json, une assets/default-overlays com userData/custom-overlays e valida o manifest.json importado da IA.

main/prompt-builder.js: monta o prompt guiado exigindo saída exatamente no schema do manifest.json (com SVG inline ou frames descritos).

overlay/runtime.js: único cliente para janela nativa e OBS; conecta no WS, escuta comandos de tecla/mouse/troca de skin e dispara animações a 60 fps.

Fluxo de dados

Input → Overlay: uiohook-napi (input-hook.js) → normaliza evento no main → broadcast JSON via WebSocket (server.js) → overlay/runtime.js (tanto na janela transparente quanto no OBS Browser Source) aplica a animação correspondente.

Painel ↔ Servidor/Main: renderer/app.js chama window.api.* (preload/index.js) → ipcMain (main/ipc.js) → atualiza storage.js / config.json e dispara evento no server.js via WS (ex.: { type: "reload_overlay", id }) → overlay recarrega instantaneamente sem reiniciar o OBS.