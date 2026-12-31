# PawFrame

Aplicativo em desenvolvimento para usar um personagem reativo em transmissões. Não requer login ou cadastro.

## Executar no Windows

Instale Node.js e o SDK .NET 8. Execute `npm install`, `npm run build:hook` e `npm start`. O aplicativo precisa permanecer aberto para captar as entradas e servir o overlay localmente.

Em **Configurar stream**, use a URL exibida como fonte de navegador no OBS, com 612 × 354 pixels. Para captura de janela, abra a janela flutuante e selecione-a no OBS. A captura de janela transparente pode variar conforme o método de captura e a versão do Windows/OBS.

Os eventos de teclado e mouse ficam no computador e podem aparecer na transmissão; oculte a fonte antes de digitar informações privadas. O overlay usa a porta local 8787.

O overlay é servido localmente, no computador que capta os comandos. Não é necessário hospedar um servidor no Render.
