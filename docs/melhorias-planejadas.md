# Melhorias planejadas do ProFrame

O produto antes se chamava PawFrame. Este documento preserva o histórico dos pedidos e indica o estado da versão de teste 1.1.

## Objetivo do produto

O ProFrame será um aplicativo gratuito, destinado à distribuição pública quando estiver pronto, para ajudar streamers a personalizar suas transmissões. O acesso deve ser simples, com instruções claras e instalação acessível a pessoas sem conhecimento técnico.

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

**Estado na versão 1.1:** o frontend recebeu ajustes no layout já existente, não uma substituição completa. A marca no cabeçalho mudou, o painel de ajustes ficou rolável, os controles foram agrupados e foram acrescentadas opções de cores, iluminação, FPS e presets. A interface continua escura, com prévia à esquerda e ajustes à direita. Ainda é necessário avaliar se o resultado atende à identidade e ao acabamento profissional desejados, especialmente em janelas menores.

O usuário considera a interface atual genérica e com aparência de template gerado por IA. Redesenhar com identidade própria, acabamento profissional e foco na usabilidade.

- Manter um design limpo e predominantemente preto.
- Organizar os controles conforme as tarefas de configuração, prévia e uso no OBS.
- Trabalhar hierarquia visual, espaçamento, consistência e clareza dos estados.
- Validar os fluxos com a prévia e os controles em uso, incluindo tamanhos menores de janela.

## Personalização do mouse

**Estado na versão 1.1:** existe um seletor para a cor visível dos botões do mouse. O destaque dos cliques usa uma cor configurável compartilhada com outras reações. Outras partes, como a roda e o mousepad, continuam com cores fixas.

Critérios previstos para a implementação

- Alterar a cor do mouse e visualizar o resultado na prévia, na janela flutuante e no OBS.
- Preservar a distinção entre cliques esquerdo, direito e central.
- Salvar a configuração entre sessões e permitir restaurar o padrão.

Opções adicionais de personalização ainda precisam ser definidas com o usuário. Cores separadas de carcaça, botões, roda e mousepad são possibilidades, não requisitos confirmados.

## Personalização do teclado

**Estado na versão 1.1:** há seletores de cor da base, teclas, letras e luz, além de ativação e intensidade da iluminação. É necessário validar contraste e aparência no OBS em diferentes combinações de cor.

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

Comparação do código anterior com a versão 1.1 em `app/overlay.js`

- As fileiras seguem números, QWERTY, ASDF e ZXCV de cima para baixo, orientadas para quem assiste.
- Como o gato está atrás do teclado, voltado para a câmera, essa orientação não corresponde à visão de um teclado apontado para ele. A observação do usuário faz sentido como problema de perspectiva da cena.
- Antes, a barra de espaço ficava à direita da última fileira. Na versão 1.1, ela foi movida para uma linha separada abaixo das letras. Também foi desenhada a tecla Ç.
- A opção de espelhar inverte horizontalmente toda a cena. Os textos têm compensação para continuar legíveis, mas a posição das teclas também se inverte. Isso é outra possível causa se a percepção for uma inversão da esquerda para a direita.

Direção proposta, ainda sujeita à confirmação visual do usuário

- Ajustar a perspectiva e a orientação para que teclado, gato e mouse pertençam à mesma cena coerente.
- Corrigir a disposição da barra de espaço e revisar as proporções do teclado.
- Manter a identificação da tecla real pressionada, inclusive quando a cena estiver espelhada.
- Conferir o alcance das patas e os destaques após a mudança.
- Validar a legibilidade na escala real usada no OBS.

Exemplo: antes a barra SPACE aparecia ao lado da fileira Z–M; agora aparece abaixo dela. Essa alteração corrige a posição da barra, mas **não inverteu nem corrigiu por completo a perspectiva do teclado**. As fileiras ainda são desenhadas para leitura do espectador. Não foi confirmado se a percepção de teclado ao contrário se refere à perspectiva, ao espelhamento ou a ambos. A correspondência da tecla Ç e dos demais layouts ainda requer teste com teclados reais.

## Ideia futura — criação de overlays pelo usuário

Avaliar futuramente a possibilidade de o usuário criar seus próprios overlays para ampliar a personalização do PawFrame.

Esta é uma ideia exploratória, sem decisão de implementação, prazo ou inclusão no escopo atual. O formato da criação, os recursos de edição e a possibilidade de importar ou compartilhar overlays serão discutidos posteriormente. Não presumir uso de IA, serviços externos ou cadastro.

A etapa atual continua focada em um único gatinho, na identidade visual, na experiência do Studio e na personalização do mouse e do teclado já documentadas.

## Propostas futuras para evolução do aplicativo

O usuário autorizou a implementação das melhorias, exceto a criação de overlays. A lista abaixo preserva o objetivo de cada item; o estado real está resumido a seguir.

### Estado e pendências após a versão 1.1 beta

- **Parcial — identidade e frontend:** novo símbolo no Studio e ícone do instalador, além de ajustes no layout existente. Falta avaliação do usuário, revisão da consistência dos ícones e testes de acessibilidade e tamanhos de janela.
- **Parcial — presets:** salvar, aplicar e excluir presets. Falta uma prévia antes de substituir um preset e testes de persistência após atualizar ou reinstalar.
- **Parcial — pausa:** Ctrl + Shift + P pausa e retoma. Falta permitir escolher o atalho e informar quando o registro conflita com outro aplicativo.
- **Parcial — teclado:** Ç e barra de espaço separada. Faltam ABNT2 completo, outras disposições, acentos, teclas de função e numérico, além de validar a orientação e os mapeamentos com dispositivos reais.
- **Parcial — OBS:** instruções e botão para copiar a URL. Falta um teste guiado de recebimento de entradas e diagnóstico de problemas. A nova versão beta ainda não foi validada dentro do OBS.
- **Parcial — instalação:** instalador Windows x64 gerado com o runtime da captura incluído. Falta testar instalação, reinstalação e remoção em Windows limpo. O instalador não está assinado e não há atualização automática.
- **Parcial — backup:** exportação e importação validadas da configuração ativa. Falta exportar e importar a biblioteca de presets e mostrar uma comparação das alterações antes de aplicá-las.
- **Parcial — desempenho:** controle de FPS e intensidade da iluminação. Faltam medições de CPU, memória e fluidez com OBS e jogos.
- **Pendente — criador de overlays:** continua fora do escopo atual, conforme pedido do usuário.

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
