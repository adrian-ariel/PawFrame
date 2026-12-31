# ProFrame

> **Status: em desenvolvimento.** A implementação ainda está em andamento e algumas funcionalidades podem mudar.

Aplicativo desktop em Electron para usar um gatinho reativo ao teclado e mouse em transmissões no OBS. Não requer login ou cadastro. O produto foi renomeado de PawFrame para ProFrame; o repositório mantém seu endereço atual.

## Versão de teste 1.1

**Protótipo no código-fonte:** o repositório contém uma versão experimental posterior ao instalador 1.1, com gato realista de óculos, teclado voltado para o personagem e ajustes organizados por categoria. As patas ainda precisam de refinamento visual. O teclado desenhado não representa todas as teclas físicas, e o movimento até a tecla só é mapeado para as teclas desenhadas. O instalador do release existente não contém esse protótipo.

A versão inclui nova marca no Studio, cores de mouse e teclado, iluminação ajustável, presets, exportação e importação da configuração atual, controle de FPS e pausa com Ctrl + Shift + P. O desenho inclui a tecla Ç e uma barra de espaço separada.

O teclado desenhado ainda não é um ABNT2 completo. A perspectiva permanece em avaliação. O atalho de pausa ainda não é configurável, a exportação cobre a configuração ativa e não a biblioteca de presets, e não há atualização automática. A versão é experimental e precisa de testes adicionais em outras máquinas e no OBS.

## Executar no Windows

Com Node.js, npm e o SDK .NET 8 ou posterior instalados, execute na raiz do repositório:

```sh
npm install
npm run build:hook
npm start
```

Também é possível usar `Iniciar PawFrame.bat`, nome ainda mantido no projeto. Mantenha o aplicativo aberto durante a transmissão.

## Usar no OBS

Em **Configurar stream**, copie a URL local para uma fonte **Navegador**, com 612 × 354 pixels. Para captura de janela, abra a janela flutuante e selecione **ProFrame Overlay** no OBS. A transparência na captura de janela depende do método de captura e da versão do Windows/OBS.

O Studio permite ajustar opacidade, cor de destaque, espelhamento, respiração, duração das reações e identificação de teclas e cliques. A janela flutuante tem controles de tamanho, sempre no topo e passagem de cliques.

Também é possível personalizar as cores do mouse e do teclado, ativar a iluminação, ajustar FPS, salvar presets e exportar ou importar a configuração atual em JSON. O atalho Ctrl + Shift + P pausa ou retoma as reações.

Para gerar um instalador Windows x64 a partir do projeto, execute `npm run dist:win`. A compilação inclui o runtime necessário para o componente de captura. O instalador gerado nesta fase não possui assinatura digital e ainda deve ser testado em uma instalação limpa.

Os eventos ficam no computador. Pause as reações antes de digitar informações privadas. O servidor do aplicativo usa a porta local 8787. Não é necessário hospedar um servidor no Render.

## Estrutura

- `app/` contém o Studio Electron, o servidor local e o overlay atual.
- `input-hook/` contém a captura de entrada para Windows em C#.
- `server/` e `overlay/` preservam a implementação web anterior. O comando `npm run server` inicia essa versão separadamente e usa a mesma porta padrão do aplicativo. Para a experiência atual, use `npm start`.
