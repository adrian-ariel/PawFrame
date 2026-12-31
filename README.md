# PawFrame

> **Status: em desenvolvimento.** A implementação ainda está em andamento e algumas funcionalidades podem mudar.

Aplicativo desktop em Electron para usar um gatinho reativo ao teclado e mouse em transmissões no OBS. Não requer login ou cadastro.

## Executar no Windows

Com Node.js, npm e o SDK .NET 8 ou posterior instalados, execute na raiz do repositório:

```sh
npm install
npm run build:hook
npm start
```

Também é possível usar `Iniciar PawFrame.bat`. Mantenha o aplicativo aberto durante a transmissão.

## Usar no OBS

Em **Configurar stream**, copie a URL local para uma fonte **Navegador**, com 612 × 354 pixels. Para captura de janela, abra a janela flutuante e selecione **PawFrame Overlay** no OBS. A transparência na captura de janela depende do método de captura e da versão do Windows/OBS.

O Studio permite ajustar opacidade, cor de destaque, espelhamento, respiração, duração das reações e identificação de teclas e cliques. A janela flutuante tem controles de tamanho, sempre no topo e passagem de cliques.

Os eventos ficam no computador. Pause as reações antes de digitar informações privadas. O servidor do aplicativo usa a porta local 8787. Não é necessário hospedar um servidor no Render.

## Estrutura

- `app/` contém o Studio Electron, o servidor local e o overlay atual.
- `input-hook/` contém a captura de entrada para Windows em C#.
- `server/` e `overlay/` preservam a implementação web anterior. O comando `npm run server` inicia essa versão separadamente e usa a mesma porta padrão do aplicativo. Para a experiência atual, use `npm start`.
