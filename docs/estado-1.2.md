# Estado da revisão na versão 1.2 beta

## Implementado

- Retorno ao gato 2D. Cena procedural com mesa, acabamento dos dispositivos e patas animadas.
- Perspectiva do teclado voltada para o gato. As coordenadas das teclas e dos alvos usam a mesma transformação. A opção de teclado completo acrescenta funções e numérico.
- Separação do desenho, layout do teclado e recebimento de eventos.
- Identificação de modificadores esquerdo/direito, botões laterais e rolagem.
- Reinício do processo de captura com espera progressiva e estado visível no Studio.
- Opções de atalho de pausa com detecção de conflito.
- Backup de presets e configurações, com suporte ao formato anterior de configuração.
- Preferências em JSON na pasta de dados do aplicativo, com migração das preferências existentes.
- Teste guiado de captura no fluxo de configuração do OBS.
- Remoção da implementação web antiga e dos arquivos de backup do repositório. O histórico do Git preserva as versões anteriores.
- Testes de posições e sobreposição das teclas, verificação de sintaxe e workflow de validação Windows.

## Verificado nesta etapa

- Testes automatizados de mapeamento e limites das teclas.
- Compilação do hook .NET.
- Abertura do Studio em perfil e porta isolados, estado de captura ativa e carregamento da prévia.
- Eventos simulados de tecla e botão direito na prévia e inspeção visual da cena.
- Geração do instalador Windows x64.

## Ainda precisa de validação

- Testes físicos de diferentes teclados, incluindo ABNT2, numérico com Num Lock desligado e layouts internacionais.
- Avaliar alcance e suavidade das patas em sequências rápidas e combinações de teclas.
- Testar instalação limpa, atualização e remoção em outras máquinas Windows.
- Medir CPU, memória e fluidez com OBS e jogos, inclusive em múltiplos monitores e diferentes escalas de DPI.
- Validar a nova versão no OBS real. A URL local segue o fluxo anterior.
- Assinatura de código exige certificado apropriado. O instalador beta permanece sem assinatura.
- Atualização automática, suporte a outros sistemas e plugin nativo de OBS continuam como possibilidades futuras.
- Licença de redistribuição e política de contribuição ainda precisam ser definidas.
- O criador de overlays permanece fora do escopo.

## Referência visual

O gato é uma ilustração procedural original. O teclado compacto privilegia a leitura em tamanho reduzido. No modo completo, as teclas ficam menores. As cores, iluminação e espelhamento continuam disponíveis no Studio.
