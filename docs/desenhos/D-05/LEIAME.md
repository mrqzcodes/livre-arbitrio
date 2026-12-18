# D-05 · Menu aberto no celular

> **Substituído em parte em 18/12/2026 (N1, RD-00):** no celular, a barra inferior (Diário, Evolução, Escolhas e Mais) substitui o menu recolhido; o que não cabe na barra fica em Mais. Este desenho fica como histórico. Ver `../redesenho/LEIAME.md`.

Situação: aprovado por Eli em 02/12/2026. Prancha no projeto do claude.ai: "Livre Arbítrio — D-05 Menu aberto no celular".

## Arquivo

- `menu-aberto-celular.png`: menu fechado, aberto no modo claro e aberto no modo escuro, com as regras abaixo.

## Como funciona

- **Cabeçalho:** o mesmo do D-01: 64 px de altura, logo de 48 px à esquerda e botão de 44 × 44 px à direita.
- **Botão:** o mesmo botão abre e fecha o menu. Fechado: ícone de três linhas e nome "Abrir menu". Aberto: ícone X e nome "Fechar menu". `aria-expanded` acompanha o estado.
- **Abertura:** sem animação. O menu cobre a tela abaixo do cabeçalho, inclusive a faixa das baterias.
- **Itens:** as seis áreas, na ordem e nos grupos do menu do computador: Meu diário, Escolhas e retornos e Leituras; uma linha divisória; Pilares, Modo vitrine e Privacidade e dados. Ícone de 24 px, texto de 18 px na Source Serif 4, altura mínima de 52 px, 12 px de margem no menu e 4 px entre os itens.
- Nota: vale 48 px no computador e 52 px no celular, por decisão do Eli de 05/12/2026 (#157, decisão 10).
- **Área atual:** fundo de navegação atual (sálvia de seleção `#C8D4BD` no claro, sálvia noturna `#3A4840` no escuro) e `aria-current="page"`.
- **Teclado:** ao abrir, o foco vai para o primeiro item. Tab e Shift+Tab circulam só entre o botão "Fechar menu" e os itens. Esc fecha o menu e devolve o foco ao botão.
- **Leitor de tela:** enquanto o menu está aberto, o resto da tela fica inativo (`inert`) e não é lido.
- **Navegar:** tocar num item abre a área e fecha o menu.
