# Overlay Free

> **Status: em desenvolvimento.** A implementação ainda está em andamento e algumas funcionalidades podem mudar.

Overlay interativo para transmissões no OBS, com aplicativo desktop em Electron. O projeto inclui uma janela transparente para captura, um servidor local em Node.js e um componente de entrada para Windows.

## Executar no Windows

Com Node.js, npm e o SDK do .NET 8 instalados, execute na raiz do repositório:

```sh
npm install
npm run build:hook
npm start
```

## Estrutura

- `app/` contém o aplicativo Electron e a janela do overlay.
- `input-hook/` contém o componente de entrada em C#.
- `server/` e `overlay/` contêm o servidor e a interface web. Para iniciar o servidor separadamente, use `npm run server`.
