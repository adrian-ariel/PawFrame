Módulos e Assinaturas (1 linha)

main/inputHook.ts: startInputHook(onEvent: (e: InputEvent) => void): () => void (wrapper uiohook-napi com debounce/throttle).

main/wsServer.ts: startOverlayServer(port: number): { broadcast(msg: WsMsg): void; close(): void } (HTTP estático + WS em 127.0.0.1).

main/configStore.ts: loadConfig(): AppConfig / saveConfig(patch: Partial<AppConfig>): AppConfig (JSON atômico em app.getPath('userData')).

main/overlayManager.ts: createOverlayWindow(cfg: OverlayConfig): BrowserWindow / setActiveOverlay(id: string): void.

main/aiGenerator.ts: generateOverlayAssets(prompt: string, opts: GenOpts): Promise<OverlayManifest> (BYO-key local, sem login).

overlay/renderer.ts: initCanvas(canvas: HTMLCanvasElement, manifest: OverlayManifest): { updateState(s: InputState): void; destroy(): void }.

Canais IPC (contextBridge.exposeInMainWorld('api', ...))

config:get (invoke) → AppConfig | config:update (invoke, patch) → AppConfig

overlay:list (invoke) → OverlayManifest[] | overlay:select (invoke, id) → void

overlay:create (invoke, draft) → OverlayManifest | overlay:delete (invoke, id) → void

overlay:openFolder (invoke, id) → void | overlay:setInteractive (send, boolean)

ai:generate (invoke, prompt, opts) → OverlayManifest | ai:status (on, progress)

app:getObsUrl (invoke) → string ([http://127.0.0.1](http://127.0.0.1):<port>/overlay/<id>)

hook:toggle (invoke, enabled) → boolean | hook:state (on, InputEvent para preview no app)

Mensagens WebSocket (127.0.0.1:<port>)

hello (server → client): { type: 'hello', activeOverlayId: string, config: OverlayConfig }

overlay:switch (server → client): { type: 'overlay:switch', manifest: OverlayManifest }

input:key (server → client): { type: 'input:key', code: number, pressed: boolean, ts: number }

input:mouse (server → client): { type: 'input:mouse', x: number, y: number, buttons: number, ts: number }

config:sync (server → client): { type: 'config:sync', scale: number, fps: number, mirrorX: boolean }

ping / pong: { type: 'ping' | 'pong', ts: number } (reconexão automática com backoff)

Melhores Práticas por Área

Performance do Canvas: Use requestAnimationFrame com delta time e frame limiter opcional (30/60 FPS); ajuste canvas.width = w * Math.min(window.devicePixelRatio, 2) e ctx.scale(dpr, dpr); pré-carregue sprites (createImageBitmap), evite criar objetos no loop e pause renderização quando oculto.

Segurança Electron: Ative contextIsolation: true, nodeIntegration: false e sandbox: true; defina Content-Security-Policy estrita (default-src 'self'; connect-src ws://127.0.0.1:* [http://127.0.0.1](http://127.0.0.1):*; img-src 'self' data: file:); valide todo input IPC no main e exponha apenas funções mínimas no preload.

Hook Global no Windows: Use uiohook-napi no main (nunca no renderer), faça throttle de mousemove (ex.: ~60 Hz), ignore auto-repeat de teclas já pressionadas (pressedMap) e garanta uIOhook.stop() no before-quit para não travar eventos ou vazar processos.

Janela Transparente / Click-Through (OBS): Configure transparent: true, frame: false, alwaysOnTop: true, skipTaskbar: true, hasShadow: false e win.setIgnoreMouseEvents(true, { forward: true }); desative backgroundThrottling: false; no OBS prefira Browser Source apontando para [http://127.0.0.1](http://127.0.0.1):<port> (melhor alpha e zero overhead de Window Capture).

Persistência de Config: Salve JSON versionado (schemaVersion) em app.getPath('userData') usando escrita atômica (.tmp + fs.rename); mantenha overlays padrão em resources/overlays (somente leitura) e overlays criados/IA em userData/overlays.

Empacotamento: Use electron-builder (alvo nsis + portable) com asarUnpack para módulos nativos (uiohook-napi), extraResources para assets padrão, npmRebuild: true e ícone .ico multi-resolução (16–256px).