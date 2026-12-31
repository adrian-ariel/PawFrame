# Melhorias planejadas do PawFrame

## Objetivo do produto

O PawFrame será um aplicativo gratuito, destinado à distribuição pública quando estiver pronto, para ajudar streamers a personalizar suas transmissões. O acesso deve ser simples, com instruções claras e instalação acessível a pessoas sem conhecimento técnico.

A gratuidade é uma diretriz confirmada do produto. A definição de licença do código, autorização de redistribuição e eventual suporte a outros sistemas operacionais permanece em aberto. Distribuição gratuita não define automaticamente essas escolhas.

Antes da distribuição pública, preparar instalador, documentação de uso, canal para relatos de problemas e testes em computadores com configurações diferentes. O suporte inicial existente é Windows com integração ao OBS.

Este documento reúne o histórico dos pedidos. A versão de teste ProFrame 1.1 implementa parte deles. O estado atualizado está no README. Permanecem pendentes o teclado ABNT2 completo, a confirmação da perspectiva do teclado, atalho configurável, atualização automática, validação em instalação limpa e medições de desempenho com OBS. Manter um único gatinho e dispensar login nesta etapa.

A pesquisa de ferramentas e a proposta de evolução técnica estão em [Ferramentas e viabilidade](ferramentas-e-viabilidade.md). A seleção inclui alternativas para frontend, personalização, distribuição e testes, sem instalação nesta etapa.

## Identidade visual


- Substituir a logo atual por uma marca original e reconhecível.
- Usar o GitHub como referência de simplicidade e personalidade, sem copiar o símbolo.
- A logo não precisa representar um gato.
- Garantir leitura em tamanhos pequenos e compatibilidade com a interface escura.

## Frontend e UI/UX

O usuário considera a interface atual genérica e com aparência de template gerado por IA. Redesenhar com identidade própria, acabamento profissional e foco na usabilidade.

- Manter um design limpo e predominantemente preto.
- Organizar os controles conforme as tarefas de configuração, prévia e uso no OBS.
- Trabalhar hierarquia visual, espaçamento, consistência e clareza dos estados.
- Validar os fluxos com a prévia e os controles em uso, incluindo tamanhos menores de janela.

## Personalização do mouse

Permitir configurar a aparência do mouse, incluindo sua cor. Hoje a cor do corpo e dos botões é fixa no desenho. O seletor existente altera somente o destaque das reações.

Critérios previstos para a implementação

- Alterar a cor do mouse e visualizar o resultado na prévia, na janela flutuante e no OBS.
- Preservar a distinção entre cliques esquerdo, direito e central.
- Salvar a configuração entre sessões e permitir restaurar o padrão.

Opções adicionais de personalização ainda precisam ser definidas com o usuário. Cores separadas de carcaça, botões, roda e mousepad são possibilidades, não requisitos confirmados.

## Personalização do teclado

Permitir configurar a aparência do teclado, incluindo troca de cores e opções de iluminação.

Requisitos confirmados pelo usuário

- Personalização das cores do teclado.
- Opção de teclado com luzes.

Detalhamento proposto para a implementação

- Controles separados para a cor da base, das teclas e dos caracteres.
- Possibilidade de ligar e desligar a iluminação e ajustar sua cor e intensidade.
- Manter o destaque da tecla pressionada claramente distinguível da iluminação decorativa.
- Aplicar as alterações na prévia, na janela flutuante e na fonte do OBS.
- Salvar as preferências entre sessões e permitir restaurar o padrão.
- Preservar a legibilidade das teclas em temas claros e escuros e em escala reduzida no OBS.

Efeitos como RGB, ondas, pulsação e iluminação individual por tecla são possibilidades para avaliar. Os efeitos específicos ainda não foram escolhidos pelo usuário.

## Orientação do teclado

O usuário percebe o teclado como estando ao contrário e solicita avaliação antes de corrigir.

Inspeção do código atual em `app/overlay.js`

- As fileiras seguem números, QWERTY, ASDF e ZXCV de cima para baixo, orientadas para quem assiste.
- Como o gato está atrás do teclado, voltado para a câmera, essa orientação não corresponde à visão de um teclado apontado para ele. A observação do usuário faz sentido como problema de perspectiva da cena.
- O espaço foi colocado à direita da última fileira, em vez de uma fileira inferior própria, reforçando a aparência pouco natural.
- A opção de espelhar inverte horizontalmente toda a cena. Os textos têm compensação para continuar legíveis, mas a posição das teclas também se inverte. Isso é outra possível causa se a percepção for uma inversão da esquerda para a direita.

Direção proposta, ainda sujeita à confirmação visual do usuário

- Ajustar a perspectiva e a orientação para que teclado, gato e mouse pertençam à mesma cena coerente.
- Corrigir a disposição da barra de espaço e revisar as proporções do teclado.
- Manter a identificação da tecla real pressionada, inclusive quando a cena estiver espelhada.
- Conferir o alcance das patas e os destaques após a mudança.
- Validar a legibilidade na escala real usada no OBS.

Não foi confirmado se o usuário se refere à perspectiva, ao espelhamento ou a ambos. A análise acima registra as evidências sem assumir uma correção já aprovada.

## Ideia futura — criação de overlays pelo usuário

Avaliar futuramente a possibilidade de o usuário criar seus próprios overlays para ampliar a personalização do PawFrame.

Esta é uma ideia exploratória, sem decisão de implementação, prazo ou inclusão no escopo atual. O formato da criação, os recursos de edição e a possibilidade de importar ou compartilhar overlays serão discutidos posteriormente. Não presumir uso de IA, serviços externos ou cadastro.

A etapa atual continua focada em um único gatinho, na identidade visual, na experiência do Studio e na personalização do mouse e do teclado já documentadas.

## Propostas futuras para evolução do aplicativo

Sugestões apresentadas pelo assistente e registradas a pedido do usuário. A autorização é para documentar as ideias. Sua implementação, sequência e prazos ainda serão decididos.

### Presets de aparência

Salvar combinações de cores, teclado, mouse e iluminação com nomes escolhidos pelo usuário. Permitir alternar rapidamente entre elas e visualizar o resultado antes de substituir uma configuração salva.

### Pausa por atalho

Complementar o botão de pausa existente com um atalho para suspender e retomar as reações sem abrir o Studio. Exibir claramente o estado de pausa e permitir escolher um atalho que não conflite com o jogo ou o OBS.

### Teclados completos e layouts corretos

Avaliar suporte a ABNT2 e outros layouts, incluindo Ç, acentos, teclas de função e teclado numérico. Validar a correspondência entre a tecla física, a identificação recebida do Windows e a tecla exibida no overlay.

### Configuração guiada do OBS

Criar um fluxo curto para copiar a URL, conferir dimensões e testar o recebimento de entradas no overlay. A orientação deve ajudar a identificar problemas comuns sem pressupor controle automático do OBS.

### Instalador e atualizações simples

Distribuir o aplicativo para uso sem terminal ou ferramentas de desenvolvimento. Preservar configurações durante atualizações e oferecer mensagens claras quando a instalação ou atualização não puder ser concluída.

### Exportação e importação de configurações

Permitir backup das preferências e compartilhamento de temas entre streamers. Validar arquivos importados e apresentar o que será alterado antes de substituir preferências. Essa proposta trata das configurações existentes e não implica implementar o criador de overlays.

### Ajustes de desempenho

Avaliar controles de FPS e intensidade dos efeitos. Medir uso de CPU, memória, fluidez e resposta junto ao OBS e a jogos para orientar os padrões do aplicativo. As metas serão definidas após medições, sem promessa de impacto nulo no desempenho.

### Prioridade sugerida

Priorizar estabilidade, instalador e presets de aparência. Organizar os demais itens conforme testes de uso e esforço de implementação. Avaliar o criador de overlays posteriormente. Essa ordem é uma recomendação para discussão e não altera o escopo aprovado.
