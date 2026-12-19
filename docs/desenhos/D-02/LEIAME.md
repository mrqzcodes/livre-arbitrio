# D-02 · Seletores do registro

> **Substituído em parte em 18/12/2026 (F1, RD-00):** pilares, partes, emoções, intensidade e prazo passam a ficar na página do passo Marcar, sem Confirmar. A seleção das partes segue o desenho aprovado em 18/12/2026, `../redesenho/partes.html`. Este desenho fica como histórico. Ver `../redesenho/LEIAME.md`.

Situação: aprovado por Eli em 02/12/2026. Prancha no projeto do claude.ai: "Livre Arbítrio — D-02 Seletores do registro".

Aprovar o D-02 aprovou também o C-01: os textos de ajuda das 21 partes são os de `compartilhado/catalogo.json` (R-01), sem mudança.

## Arquivos

- `seletores-do-registro.png`: Novo registro preenchido, a lista "Pilar e parte" e a lista "Emoções", no modo claro.
- `erros-e-modo-escuro.png`: o registro sem pilar e sem emoção, e o Novo registro e a lista "Emoções" no modo escuro.
- `textos-ajuda-e-seletores.png`: os textos de ajuda das partes (C-01) e os textos novos da interface.

## Como funciona

### No Novo registro

- **Campos:** "Pilar e parte" e "Emoções" são botões que abrem a lista de cada um (`aria-haspopup="dialog"`). Fundo de painel (sálvia clara `#E8EEE2` no claro, `#232A27` no escuro), 8 px de raio, 12 px de espaço interno e seta à direita.
- Nota: vale 12 px em painel e aviso e 8 px nos blocos internos, por decisão do Eli de 05/12/2026 (#157, decisão 7).
- **Campo vazio:** "Escolher pilar e parte" e "Escolher emoções", na cor de apoio.
- **Campo preenchido:** cada parte marcada aparece com o ícone do pilar, "Pilar · Parte" em negrito e o texto de ajuda embaixo. As emoções aparecem como etiquetas. Partes e emoções seguem a ordem do catálogo.
- **Intensidade (opcional):** uma linha para cada emoção marcada, com Baixa, Média e Alta (botões com `aria-pressed`, 44 px de altura). A opção marcada fica no Verde de seleção (`#4A6C57`, texto branco) com o sinal de marcado. Tocar de novo na opção marcada deixa a intensidade em branco. Cada linha é um grupo com o nome "Intensidade de <emoção>". Desmarcar uma emoção na lista tira a linha dela, com a intensidade que estava marcada.

### Listas "Pilar e parte" e "Emoções"

- **Abertura:** no celular, cobrem a tela inteira, sem animação, como o menu do D-05. São diálogos (`role="dialog"`, `aria-modal="true"`) com o nome dado pelo título.
- **Topo:** título de 22 px em negrito e botão X de 44 × 44 px com o nome "Fechar sem mudar". Embaixo, a instrução.
- **Pilar e parte:** os 7 pilares na ordem do catálogo. Cada pilar é um botão que abre e fecha (`aria-expanded`), com ícone, nome e, quando tem partes marcadas, "1 marcada", "2 marcadas" ou "3 marcadas". Ao abrir a lista, ficam abertos os pilares que já têm parte marcada. As partes são caixas de seleção (linha de 56 px ou mais, caixa de 22 px) com o nome e o texto de ajuda. Dá para marcar várias, inclusive do mesmo pilar.
- **Emoções:** três grupos, Leves, Pesadas e Neutra, com as emoções como botões com `aria-pressed` (44 px de altura). Marcada: Verde de seleção com o sinal de marcado.
- **Rodapé fixo:** o total marcado ("2 partes marcadas", "2 emoções marcadas"), anunciado pelo leitor de tela (`aria-live="polite"`), e o botão Confirmar, de 48 px de altura. A lista rola por baixo do rodapé.
- **Confirmar:** guarda as marcações e volta ao registro. Como o "Revisar registro", nunca fica desativado: sem nada marcado, o campo volta vazio.
- **Fechar:** o X e o Esc voltam ao registro com as marcações de antes de abrir a lista.
- **Foco:** ao abrir, vai para o título. Tab e Shift+Tab ficam dentro da lista, e o resto da tela fica inativo (`inert`). Ao confirmar ou fechar, o foco volta ao campo que abriu a lista.
- **Computador:** o desenho é do celular. Proposta para o computador: a mesma lista abre como janela no meio da tela, com o mesmo conteúdo, a mesma ordem e as mesmas regras.

### Erros

- "Revisar registro" nunca fica desativado. Ao tocar nele sem pilar ou sem emoção, cada campo vazio ganha borda de 1,5 px na cor do erro e a mensagem embaixo, com ícone: "Escolha ao menos um pilar." e "Escolha ao menos uma emoção.".
- O foco vai para o primeiro campo com erro. A mensagem fica ligada ao campo por `aria-describedby` e some quando o campo é preenchido.
- Cor do erro: Terracota escura `#A34F40` no claro (5,4:1 sobre o fundo) e Terracota Pesado `#C56F5D` no escuro (4,6:1 sobre o fundo `#1A201D`). No escuro, a mensagem fica sobre o fundo, nunca sobre o painel `#232A27`, onde o contraste cai para 4,0:1. Sempre com ícone e texto, nunca só a cor.

### Tamanhos e cores

- Toques de 44 px ou mais.
- Source Serif 4: título da lista 22 px, pilar 18 px, parte 17 px, emoções 16 px, texto de ajuda 14 px.
- Nota: o texto auxiliar (ajuda, aviso, etiqueta) vale sem serifa (Source Sans 3) por decisão do Eli de 05/12/2026 (#157, decisão 3).
- Caixa de seleção vazia: borda de 1,5 px em `#6A756E` no claro (4,6:1) e `#B5BFB8` no escuro (8,8:1). Marcada: Verde de seleção com o sinal de marcado em branco.

## Textos novos da interface

| Onde aparece | Texto |
| --- | --- |
| Campo vazio, pilar | Escolher pilar e parte |
| Campo vazio, emoções | Escolher emoções |
| Título da lista de pilares | Pilar e parte |
| Instrução da lista de pilares | Marque uma ou mais partes. |
| Pilar com partes marcadas | 1 marcada · 2 marcadas · 3 marcadas |
| Contador da lista de pilares | 1 parte marcada · 2 partes marcadas |
| Título da lista de emoções | Emoções |
| Instrução da lista de emoções | Marque uma ou mais emoções. |
| Grupos de emoções | Leves · Pesadas · Neutra |
| Contador da lista de emoções | 1 emoção marcada · 2 emoções marcadas |
| Botão das listas | Confirmar |
| Nome do X das listas (leitor de tela) | Fechar sem mudar |
| Grupo de intensidade (leitor de tela) | Intensidade de calma |
| Erro sem pilar | Escolha ao menos um pilar. |
| Erro sem emoção | Escolha ao menos uma emoção. |
