# Relatório de Revisão Sênior — ProFrame (repositório PawFrame)

- **Repositório:** [github.com/adrian-ariel/PawFrame](https://github.com/adrian-ariel/PawFrame)
- **Data da revisão:** 31 de dezembro de 2026
- **Revisor:** Análise automatizada com critérios de engenharia sênior

---

## 1. Visão geral do projeto

- **Estado atual:** protótipo/experimental em desenvolvimento (versão de teste `~1.1` + overlay experimental com gato realista). Renomeado de *PawFrame* para *ProFrame*, mas o repositório, `package name` e vários artefatos ainda usam o nome antigo.
- **Stack:**
  - Electron (app desktop + Studio)
  - Servidor local Express + WebSocket (porta `8787`)
  - Overlay canvas 2D
  - Input-hook em C# (.NET 8) com low-level hooks de teclado/mouse no Windows
- **Commits recentes:** poucos (≈9), foco em protótipo visual, docs de melhorias planejadas e preparação de release de teste.

O projeto já tem uma base funcional interessante para streamers: overlay reativo de gatinho + teclado/mouse para OBS, sem login, tudo local. A documentação interna (`docs/melhorias-planejadas.md`) mostra maturidade de produto e alinhamento com o usuário.

---

## 2. Pontos fortes

- **Arquitetura simples e adequada ao caso de uso:** captura nativa (C#) → processo Electron → WS local → canvas overlay. Isolamento de porta em `127.0.0.1` + `verifyClient` por `origin` ajuda a evitar exposição acidental.
- **Security basics no Electron:** `contextIsolation: true`, `nodeIntegration: false`, `preload` com `contextBridge`.
- **Recursos úteis já presentes:** presets (`localStorage`), export/import de config, controle de FPS, pause global (`Ctrl+Shift+P`), click-through, always-on-top, personalização de cores/iluminação, suporte a Browser Source e janela flutuante.
- **Hook de input:** com throttling de `mousemove` (`~60 fps`) e tratamento de teclas estendidas.
- **Transparência:** README e docs internos claros sobre limitações (teclado incompleto, patas a refinar, instalador sem assinatura, etc.).

---

## 3. Problemas e riscos principais

### 3.1. Identidade e consistência de produto (alta prioridade)
- Nome misturado: `PawFrame` no repo, package, `.bat`, chaves `localStorage` (`pawframe-*`); `ProFrame` no `productName`, título e README.
- Artefatos legados (`server/`, `overlay/` antigos, `styles.css.bak2`, `.bat` com nome antigo).
- Isso confunde usuários e futuros contribuidores. Renomear de forma completa (ou manter um nome só) e limpar o legado.

### 3.2. Qualidade de código e manutenibilidade
- `app/overlay.js` e `app/app.js` são monolíticos, com variáveis curtas, lógica de desenho, mapeamento de teclas e animação tudo misturado. Difícil de testar e evoluir.
- Duplicação de responsabilidades: o servidor Express + WS existe tanto no `main.js` do Electron quanto no `server/index.js` legado (com personagens JoJo etc.).
- Pouca separação de concerns (`config`, `input`, `rendering`, `UI`). Sem módulos, sem TypeScript, sem testes.
- Config default espalhada; `localStorage` sem versionamento robusto além do export.
- Arquivos de backup e estrutura com pastas legadas aumentam ruído.

### 3.3. Robustez e edge cases do input-hook / runtime
- O hook C# usa low-level hooks + `Application.Run()` (Windows Forms). Funciona, mas:
  - Sem restart automático robusto no caminho Electron (o legado `server` tem restart; o `main.js` não reinicia o hook se ele cair).
  - Erros de spawn/parse são engolidos (`catch (_)`).
  - Coordenadas de mouse normalizadas por display; multi-monitor e DPI altos podem gerar inconsistências.
  - Teclas: mapeamento parcial (não ABNT2 completo, `Ç` especial, nomes via `GetKeyNameText`). Teclas de função, numérico, acentos e layouts diferentes quebram a animação das patas.
- Single-instance lock existe, mas a porta `8787` falha de forma abrupta se ocupada.
- Sem health-check persistente do hook nem feedback claro no UI quando a captura falha.

### 3.4. Overlay / rendering
- Canvas 2D puro com desenho procedural + imagens. Performático o suficiente para 60 fps em casos simples, mas:
  - Sem `requestAnimationFrame` cancelável / pause real de loop.
  - Softening da pata feito em canvas offscreen a cada load; possível otimização.
  - Perspectiva do teclado ainda questionável (já documentada): fileiras voltadas para o espectador enquanto o gato está "atrás".
  - Patas e targets de teclas calculados de forma ad-hoc; só teclas desenhadas têm target → movimento incompleto.
  - Sem suporte a high-DPI além do `devicePixelRatio` básico; possível aliasing.
  - Labels e animações de clique/respiração hard-coded.

### 3.5. UX / Studio
- Interface funcional, mas genérica (o próprio doc interno reconhece aparência de "template de IA"). Hierarquia visual e polish ainda insuficientes para um produto público.
- Atalhos fixos (não configuráveis). Conflitos possíveis com jogos/OBS não tratados.
- Export cobre só a config ativa (não a biblioteca de presets). Import tem validação básica, mas feedback de erro genérico.
- Sem onboarding guiado robusto para OBS (além de copiar URL).
- Persistência só em `localStorage` → some em limpeza de dados / outro perfil.

### 3.6. Build, distribuição e segurança de release
- `electron-builder` + self-contained .NET hook. Instalador NSIS sem assinatura digital → SmartScreen / avisos de segurança no Windows.
- Sem auto-update.
- Dependências mínimas (bom), mas Electron 33 + .NET 8 exigem toolchain no build (Node + SDK). Documentação de build ok, mas falta CI.
- `.gitignore` razoável; ainda assim há backups e possíveis artefatos de build.

### 3.7. Segurança e privacidade
- Eventos de teclado/mouse ficam locais (bom). Aviso no README para pausar antes de digitar senhas é correto e importante.
- Hook global de teclado é poderoso: qualquer bug ou comprometimento futuro pode expor inputs. Manter o processo o mais isolado possível e considerar filtros (ex.: ignorar certas teclas quando o Studio não está em foco, se fizer sentido).
- WS protegido por `origin`, mas ainda é um servidor local; documentar claramente o que escuta a porta.

### 3.8. Documentação e processo
- README e `docs/melhorias-planejadas.md` são honestos e úteis. Falta:
  - `CONTRIBUTING` / issue templates.
  - Changelog formal.
  - Diagrama de arquitetura simples.
  - Instruções de troubleshooting (porta ocupada, hook não inicia, transparência no OBS, multi-monitor).
- Poucos commits, mensagens curtas. Falta histórico de decisões técnicas.

---

## 4. Recomendações priorizadas (roadmap sugerido)

### 4.1. Curto prazo (estabilidade + polish da 1.1/1.2)
1. Unificar nomenclatura (`ProFrame` ou `PawFrame`) em todo o código, assets, `localStorage` e docs.
2. Remover ou arquivar claramente as pastas legadas (`server/`, `overlay/` antigos) e arquivos `.bak*`.
3. Extrair módulos no overlay: `input.js`, `keyboard.js`, `renderer.js`, `config.js`. Considerar TypeScript gradual.
4. Melhorar o ciclo de vida do hook: restart automático, status claro no UI, logs estruturados.
5. Completar mapeamento de teclado ABNT2 (pelo menos as teclas mais usadas) e validar targets das patas.
6. Ajustar perspectiva do teclado (já documentado) e refinar visual das patas.
7. Tornar o atalho de pause configurável + feedback visual de conflito.
8. Export/import de presets + validação mais amigável.
9. Testes manuais documentados: instalação limpa, multi-monitor, OBS Browser Source vs Window Capture, jogos em fullscreen.
10. Assinar o instalador (mesmo que self-signed + instruções) e preparar página de download simples.

### 4.2. Médio prazo
- Medições de performance (CPU/memória com OBS + jogo rodando) e defaults sensatos de FPS/efeitos.
- Onboarding guiado no Studio ("Testar captura", checklist OBS).
- Persistência mais robusta (arquivo JSON na pasta de dados do app em vez de só `localStorage`).
- Auto-update (`electron-updater`) + canal de feedback (Issues ou Discord).
- Melhorias de acessibilidade e responsividade da UI do Studio.
- CI básico (GitHub Actions): build do hook + lint + packaging de teste.

### 4.3. Longo prazo / produto
- Identidade visual profissional (logo, tipografia, consistência de ícones).
- Mais personagens/temas ou sistema de skins (sem virar "criador de overlays" complexo ainda).
- Suporte a mais layouts de teclado e, eventualmente, macOS/Linux (hooks diferentes).
- Licença clara (MIT/GPL/etc.) e política de contribuição.
- Possível empacotamento como plugin OBS nativo no futuro (mais complexo, mas elimina a camada Browser Source).

---

## 5. Métricas / checklist de "pronto para público"

- [ ] Instalação limpa em Windows 10/11 sem ferramentas de desenvolvedor.
- [ ] Hook inicia de forma confiável e se recupera de falhas.
- [ ] Overlay estável em 30–60 fps com OBS + jogo.
- [ ] Teclado cobre o layout brasileiro principal + feedback visual correto.
- [ ] Zero confusão de nomes.
- [ ] Documentação de uso + troubleshooting completa.
- [ ] Canal de report de bugs.

---

## 6. Conclusão

O projeto já entrega o core value (gatinho reativo local para OBS) de forma clever e com bom senso de privacidade. O maior gap hoje não é a ideia, e sim maturidade de engenharia e acabamento de produto: limpeza de legado, modularização, robustez do hook, completude do teclado, identidade visual e distribuição confiável.

A documentação de melhorias planejadas já aponta a maior parte dos problemas certos. Priorize estabilidade + instalador + teclado/perspectiva antes de novas features de personalização. Com 2–4 sprints focados nisso, o ProFrame fica bem mais próximo de algo que streamers podem baixar e usar sem fricção.

---

## 7. Próximos passos sugeridos

- Detalhar um plano de refatoração concreto (estrutura de pastas sugerida, exemplos de extração de módulos ou mudanças no hook C#).
- Revisar um arquivo específico em profundidade.
- Criar issues no GitHub para cada item do roadmap de curto prazo.
