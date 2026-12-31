# Ferramentas e viabilidade do PawFrame

Pesquisa para implementação futura. Nenhuma ferramenta foi instalada como parte desta pesquisa. A seleção é uma recomendação técnica, não uma migração aprovada ou uma garantia de compatibilidade.

## Direção recomendada

Manter Electron, a captura Windows em C# e a fonte local do OBS. Evoluir o Studio para componentes reutilizáveis quando o redesenho for implementado. React com TypeScript é uma opção para organizar os controles de personalização. A adoção exige migração do frontend atual em JavaScript puro e deve ser avaliada pelo esforço e pela manutenção.

O acabamento profissional depende de identidade, tipografia, hierarquia, estados e testes de uso. Bibliotecas dão suporte a esses elementos, mas não substituem o projeto de UI/UX.

## Projetos pesquisados no GitHub

| Projeto e fonte | Aplicação proposta | Prioridade e cuidados |
| --- | --- | --- |
| [electron-vite](https://github.com/alex8088/electron-vite) | Organizar o desenvolvimento e a compilação do Electron com Vite | Avaliar na migração. Preservar a separação entre processo principal, preload e interface. |
| [Radix Primitives](https://github.com/radix-ui/primitives) | Componentes para controles, diálogos e menus com suporte de acessibilidade | Candidato para o frontend em React. Aplicar o design próprio do PawFrame e testar foco e teclado. |
| [Lucide](https://github.com/lucide-icons/lucide) | Ícones SVG consistentes para ações e ajustes | Útil mesmo sem migração para React. A logo deve ser criada separadamente como marca original. |
| [react-colorful](https://github.com/omgovich/react-colorful) | Seletores de cores para mouse, teclado e iluminação | Candidato se adotarmos React. Complementar com campo de valor, amostras e contraste legível. |
| [electron-store](https://github.com/sindresorhus/electron-store) | Persistência de preferências e estado do aplicativo | Avaliar para presets e evolução das configurações. Verificar requisitos de Electron, módulos e migrações antes da adoção. |
| [electron-builder](https://github.com/electron-userland/electron-builder) | Empacotamento e instalador do Windows, com suporte a atualização | Alta prioridade para distribuição. Incluir o componente C# e definir como fornecer seu runtime. Atualização automática exige configuração e validação próprias. |
| [Vitest](https://github.com/vitest-dev/vitest) | Testes das regras de teclas, configurações e presets | Adotar conforme a lógica for isolada em módulos. Conferir versões compatíveis de Node e Vite. |
| [Playwright](https://github.com/microsoft/playwright) | Testes dos fluxos da interface e regressões visuais | Testar a integração com Electron na versão escolhida. Manter também testes reais no Windows e no OBS. |
| [PixiJS](https://github.com/pixijs/pixijs) | Renderização de cenas e efeitos gráficos com WebGL/WebGPU | Opcional. Para um gatinho, manter Canvas 2D inicialmente. Só migrar após demonstrar benefício com efeitos de iluminação e medir consumo no OBS. |

As fontes vinculadas foram consultadas para identificar a finalidade dos projetos. Não foi realizada auditoria de segurança, revisão completa de issues ou validação conjunta das versões. Licenças, avisos de atribuição, compatibilidade, manutenção e dependências transitivas devem ser conferidos para as versões efetivamente selecionadas.

## Caminho de implementação

1. Definir a nova identidade e os fluxos do Studio. Criar um protótipo com as configurações de mouse e teclado antes de ampliar a arquitetura.
2. Organizar o estado compartilhado e a validação das configurações entre Studio, janela e OBS. Criar migração das preferências atuais para evitar perdas.
3. Implementar os controles visuais e a correção de perspectiva, mantendo a URL local já usada no OBS.
4. Implementar cores e iluminação progressivamente. Avaliar efeitos decorativos em conjunto com o destaque das teclas pressionadas.
5. Preparar instalador e testes em uma instalação limpa do Windows, sem exigir ferramentas de desenvolvimento do usuário final.
6. Automatizar verificações de código e geração de artefatos. Validar o processo antes de distribuir atualizações automáticas.

## Critérios de viabilidade

- Abrir e funcionar sem conta e sem conexão com serviços externos.
- Preservar os cliques esquerdo, direito e central e identificar teclas conforme o teclado do Windows.
- Não perder configurações após reinício ou atualização.
- Garantir coerência entre prévia, janela flutuante e fonte do OBS.
- Medir CPU, memória, fluidez e resposta com o OBS aberto. Definir metas a partir dessas medições, sem prometer desempenho ainda não testado.
- Verificar a pausa de entradas, reconexão da fonte e comportamento com vários monitores.
- Revisar acessibilidade, contraste, navegação por teclado e legibilidade em janelas menores.

## Limites de escopo

As bibliotecas listadas não exigem login como parte da experiência proposta. Não há decisão de incluir backend hospedado, pagamentos, geração de personagens ou novos personagens nesta etapa. A troca da captura C# por outra biblioteca não é necessária para realizar os pedidos atuais.
