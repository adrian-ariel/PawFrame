# ProFrame

Overlay gratuito para streamers, em desenvolvimento para Windows. O Studio funciona sem login e fornece uma fonte de navegador local para OBS e uma janela transparente.

## ProFrame 1.3.0 beta 1

- Gato clássico 2D com patas integradas ao corpo, mouse à esquerda e teclado à direita. Mesa, teclado e mousepad compartilham a perspectiva inclinada.
- Três formatos de teclado com cinco acabamentos, iluminação RGB e cores personalizadas.
- Galeria com 12 gatos, cinco ambientes, cinco mesas e cinco mousepads.
- Patas reagem à posição das teclas desenhadas e aos botões do mouse. Cliques laterais e rolagem têm identificação.
- Atalho global de pausa selecionável entre opções predefinidas, com aviso de conflito.
- Recuperação automática do processo de captura, teste guiado de entrada e preferências salvas em arquivo.
- Backup JSON inclui configuração e presets. A importação de configurações da versão 1 continua disponível.
- Testes automatizados do teclado e validação de build no GitHub Actions.

## Instalar e usar

Baixe o instalador Windows x64 em [Releases](https://github.com/adrian-ariel/PawFrame/releases). O instalador beta não tem assinatura digital e o Windows pode exibir um aviso do SmartScreen.

Abra o ProFrame e escolha **Configurar stream**. No OBS, adicione uma fonte **Navegador**, cole a URL copiada e use 612 × 354 pixels. Mantenha o ProFrame aberto. Para captura de janela, abra **Janela flutuante** e selecione ProFrame Overlay no OBS.

Em **Reações**, pause antes de digitar senhas ou outros dados privados. A captura é local. O atalho padrão é Ctrl + Shift + P. O modo de captura de janela depende do método de captura disponível no OBS e no Windows.

## Diagnóstico

- **Captura indisponível**: confira o estado no Studio e execute o teste em Configurar stream. O processo tenta reiniciar automaticamente. Se continuar indisponível, reinicie ou reinstale o aplicativo.
- **Porta ocupada**: feche outras instâncias que estejam usando a porta local 8787 e abra o ProFrame novamente.
- **Fonte sem imagem**: confirme que o ProFrame está aberto, confira a URL e atualize o cache da fonte no OBS. O fundo da prévia não aparece na fonte.
- **Janela não recebe cliques**: desative Ignorar cliques em Janela para movê-la.
- **Tecla diferente da esperada**: confira a disposição do Windows. O desenho representa o ABNT2 TKL da referência. Outros layouts ainda precisam de validação.

## Desenvolvimento

Requer Node.js e SDK .NET 8 no Windows.

~~~sh
npm ci
npm run build:hook
npm test
npm start
~~~

Para gerar o instalador x64, execute npm run dist:win.

## Estrutura

- app/main.js gerencia o Studio, o servidor local e o processo de captura.
- app/keyboard.js descreve as posições físicas das teclas.
- app/scene.js desenha o gato, a mesa e os dispositivos.
- app/overlay.js recebe eventos e anima a cena.
- input-hook contém a captura nativa em C#.

A versão preserva a pasta de dados anterior para manter preferências. A porta e o perfil de teste podem ser isolados em desenvolvimento com PROFRAME_TEST_PORT e PROFRAME_TEST_USER_DATA.

## Documentação

- [Revisão sênior recebida](docs/revisao-senior-2026-12-31.md)
- [Implementação e pendências](docs/estado-1.2.md)
- [Personalização e referências da 1.3](docs/personalizacao-1.3.md)
- [Teclado TKL da beta 3](docs/teclado-tkl-beta-3.md)
- [Correção visual da beta 2](docs/correcao-visual-beta-2.md)
- [Prompt para criar outros gatos 2D](docs/prompt-gatos-2d.md)
- [Histórico de melhorias](docs/melhorias-planejadas.md)

A criação de overlays pelo usuário permanece fora do escopo atual.
