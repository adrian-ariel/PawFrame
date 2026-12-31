# Correção visual da beta 2

A beta 2 reorganiza a cena conforme a referência visual recebida. O mouse aparece à esquerda e o teclado à direita, sobre uma mesa inclinada. A pata do mouse integra o contorno do tronco. A outra pata fica levantada em repouso e alcança as teclas durante a digitação.

O teclado inteiro, incluindo as legendas, está voltado para o gato. A versão anterior invertia as posições e compensava a rotação dos textos, deixando a orientação visual inconsistente. O desenho e os alvos das patas agora compartilham a mesma transformação.

A mesa, o teclado, o mouse e o mousepad usam a mesma perspectiva. A amplitude do mouse mantém o dispositivo dentro do mousepad. Os botões esquerdo, direito e central continuam distintos.

Foram inspecionadas poses de repouso, A, Espaço, Enter e cliques esquerdo e direito. Os testes automatizados verificam a orientação, os alvos das teclas e o espaço disponível no mousepad. A suavização usa o tempo decorrido entre quadros.

Uma única pata reage à tecla mapeada pressionada mais recentemente, priorizando teclas ainda seguradas. Combinações continuam destacando todas as teclas. No modo compacto, teclas ausentes do desenho só aparecem na identificação textual. O modo completo acrescenta funções e numérico.

A aparência ainda depende da avaliação do usuário. Testes físicos em diferentes teclados e testes prolongados com OBS continuam pendentes.
