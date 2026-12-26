# D-03 · Registro aberto, com apagar

Situação: aprovado por Eli em 02/12/2026. Prancha no projeto do claude.ai: "Livre Arbítrio — D-03 Registro aberto".

## Arquivos

| Arquivo | O que mostra |
| --- | --- |
| `registro-aberto.png` | Vivência, escolha com retorno e retorno, no modo claro |
| `outros-casos.png` | Escolha à espera do retorno, registro sem anotação e continuação |
| `apagar-registro.png` | A confirmação para vivência, escolha com retorno e retorno |
| `depois-de-apagar-e-modo-escuro.png` | A lista com o aviso depois de apagar, e o registro aberto e a confirmação no modo escuro |
| `textos-registro-aberto.png` | Os textos aprovados (tabela no fim) |

## Como funciona

### Registro aberto (MD-02)

- **De onde abre:** linha do tempo, detalhe do dia no calendário, área Escolhas e retornos e os cartões ligados de outro registro. É uma página própria, com "Voltar" (44 px de altura) no topo, que volta para onde a pessoa estava. **"Página própria" substituída em parte em 18/12/2026 (C1, RD-09):** na Lista de Meu diário, a partir de 1.200 px, o registro abre ao lado da lista. Ver `../redesenho/LEIAME.md`.
- **Ordem**, como no "Registro guardado" do guia (p. 15):
  1. "Voltar".
  2. Título com o tipo: "Vivência", "Escolha" ou "Retorno" (30 px, negrito).
  3. Dia e hora: "Sexta-feira, 20 de novembro de 2026 · 09h20".
  4. A anotação numa caixa com borda. Sem texto: "Nenhuma anotação feita no registro", em itálico na cor de apoio.
  5. Uma linha por parte marcada: ícone do pilar, traço e "Pilar · Parte".
  6. Uma linha com as emoções: flor de lótus, traço e uma emoção por linha ("Calma · Média", ou só o nome quando a intensidade ficou em branco).
  7. Na escolha que ainda espera o retorno: a linha "Retorno em <data>", com o calendário.
  8. "Peso deste registro".
  9. As ligações.
  10. "Apagar registro".
- **Ordem do catálogo:** partes e emoções aparecem na ordem do catálogo, como no D-02. O ícone do registro (na linha do tempo e nos cartões ligados) é o do primeiro pilar nessa ordem.
- **Sem edição:** nenhum campo, botão ou menu muda texto, pilares ou emoções. A única ação é "Apagar registro"; os cartões ligados só abrem o outro registro.
- **Peso deste registro:** barra de Leve (`#5A846A`) e Pesado (`#C56F5D`), 14 px de altura, com nome acessível ("Leve 75%, Pesado 25%"); os números embaixo ficam ocultos do leitor de tela para não repetir. Na 1a, a frase "O peso considera apenas as emoções." fica embaixo da barra em todo registro. Na 1b entram a descrição e os estados da leitura (guia, p. 18).
- **Ligações:** a escolha mostra "Retorno desta escolha", e o retorno mostra "Escolha deste retorno". Na continuação (`continuacao_de`), o registro seguinte mostra "Continuação de", e o anterior mostra "Continua em". Cada ligação é um link de 56 px ou mais, no painel, com o ícone do primeiro pilar, "Tipo · dia, hora" em negrito, até duas linhas do texto e a seta. O nome acessível junta a ligação, o tipo, o dia e o trecho.
- **Escolha à espera:** antes do prazo, só a data do retorno. O pedido depois do prazo, a resposta e o retorno antes do prazo ficam no D-04.
- **Aviso de apoio (CVV):** se ele também aparece no registro aberto, isso se decide no D-09.
- **Apagar registro:** botão de contorno de 48 px no fim da página, com a lixeira, em Terracota escura `#A34F40` no claro e Terracota Pesado `#C56F5D` no escuro. Abre a confirmação.

### Confirmação de apagar (MD-02, DA-02)

- Página própria, como "Apagar esta escolha?" no guia (p. 17), sem "Voltar": Cancelar faz esse papel. Ao abrir, o foco vai para o título.
- Conteúdo: o título conforme o tipo; o registro em resumo no painel (ícone do primeiro pilar, "Tipo · dia, hora" e o texto, ou "Nenhuma anotação feita no registro"); as frases do que acontece; e os botões.
- **Frases, conforme o caso:**
  - Escolha com retorno: "O retorno desta escolha também será apagado."
  - Escolha que ainda espera o retorno: "O lembrete do retorno também será apagado."
  - Retorno: "A escolha continua guardada e volta a pedir um retorno." Só o retorno é apagado; a escolha fica e, sem retorno, volta a pedir um (R-07). Assim a pessoa pode registrar o retorno de novo.
  - Registro com continuação: "O registro de continuação fica guardado." Apagar um registro não apaga a continuação dele; a ligação some do registro que fica.
  - Sempre, por último: "Não há como desfazer."
  - Na 1b: se o registro foi usado em análises, entra a frase delas, com "Ver análise" e "Ver resumo", como no guia (p. 17).
- **Botões:** "Cancelar" (contorno no azul ardósia) volta ao registro sem apagar nada. O botão de apagar ("Apagar registro", "Apagar escolha" ou "Apagar retorno") tem fundo Terracota escura `#A34F40`, com texto branco no claro (5,6:1) e marfim `#FCFAF5` no escuro (5,4:1).

### Depois de apagar

- O app volta à lista de onde o registro foi aberto (Linha do tempo, Calendário ou Escolhas e retornos), na mesma posição. Se a origem era um registro que também foi apagado (por exemplo, o retorno de uma escolha apagada), volta a Meu diário.
- Um pop-up mostra o sinal de feito e o texto do que foi apagado, anunciado pelo leitor de tela (`role="status"`), por alguns segundos, e some. Substitui o painel do topo da lista, que está nas pranchas (Eli, 25/12/2026; #321, VF-25). **O resto é proposta do tech lead, para o Eli conferir na tela:**
  - **Pedido de retorno:** vale também para "Pedido de retorno apagado." (D-04), na escolha aberta.
  - **Lugar:** embaixo do conteúdo, a 16 px das bordas, acima da barra inferior e da área segura. Largura de até 368 px, a da coluna da lista no computador; ali, fica embaixo dela. Não empurra nem rola a tela: por alguns segundos, cobre o que a lista mostra ali. Na escolha aberta, pode cobrir um botão por alguns segundos (em 320 px, "Apagar registro").
  - **Tempo:** 6 segundos. Para enquanto o mouse está em cima do aviso, e depois segue de onde estava. O toque com o dedo não para o tempo. Some antes se a pessoa sai da tela.
  - **Aparência:** o painel de aviso de antes, com uma borda de 1 px na cor da borda da opção (`#6A756E`). Sem ela, o painel tem só 1,13:1 contra o fundo, nos dois temas; com ela, 4,6:1 no claro e 3,5:1 no escuro.
  - **Movimento:** sobe 12 px com fade, em 250 ms, e sai pelo mesmo caminho (tempos do registro ao lado da lista). Com "reduzir movimento", só aparece e some.
  - **Teclado e leitor de tela:** o foco vai ao título da tela e fica lá quando o aviso some. O aviso não tem ação e não recebe foco, nem pelo Tab.
  - **Outro aviso em seguida:** toma o lugar do primeiro e recomeça o tempo.
  - Sem botão, sem "desfazer" e sem X para fechar.

### Computador

O registro aberto e a confirmação abrem na área de conteúdo, ao lado do menu lateral, em uma coluna. **Substituído em parte em 18/12/2026 (C1, RD-09):** na Lista de Meu diário, a partir de 1.200 px, só o registro aberto passa à terceira coluna; a confirmação de apagar continua como hoje.

### Tamanhos e cores

- Toques de 44 px ou mais; botões de 48 px.
- Linhas de informação e ligações no painel (sálvia clara `#E8EEE2` no claro, `#232A27` no escuro), 8 px de raio. O traço entre o ícone e o texto é decorativo (`#B9C4B1` no claro, `#56625B` no escuro).
- Nota: vale 12 px em painel e aviso e 8 px nos blocos internos, por decisão do Eli de 05/12/2026 (#157, decisão 7).
- Caixa da anotação: fundo `#FFFFFF` no claro e `#121715` no escuro, borda `#D3C8B6` no claro e `#6A756E` no escuro.
- Source Serif 4: título 30 px, dia e hora 16 px, anotação 17 px, linhas 17 px, títulos de seção 19 px, frase do peso 15 px.
- **Ícone das emoções:** a flor de lótus do guia (p. 12 e 15). A Lucide não tem esse ícone, então ele vai como SVG próprio, no mesmo traço (24 × 24, contorno, pontas arredondadas):

```svg
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M12 20c-2.1-2.4-3.4-5.1-3.4-8.3 0-3 1.2-5.6 3.4-8 2.2 2.4 3.4 5 3.4 8 0 3.2-1.3 5.9-3.4 8.3Z"/>
  <path d="M12 20c-4.9 0-8.7-3.1-9.6-8.6 2.6-.1 4.9.6 6.6 2"/>
  <path d="M12 20c4.9 0 8.7-3.1 9.6-8.6-2.6-.1-4.9.6-6.6 2"/>
</svg>
```

## Textos aprovados

### Registro aberto

| Onde aparece | Texto |
| --- | --- |
| Voltar | Voltar |
| Título (o tipo) | Vivência · Escolha · Retorno |
| Dia e hora | Sexta-feira, 20 de novembro de 2026 · 09h20 |
| Sem anotação | Nenhuma anotação feita no registro |
| Parte | Pilar · Parte (ex.: Lazer · Descanso) |
| Emoção | Emoção · Intensidade (ex.: Calma · Média); sem intensidade, só o nome |
| Escolha à espera | Retorno em 26 de dezembro |
| Peso | Peso deste registro · Leve 75% · Pesado 25% |
| Embaixo do peso, na 1a | O peso considera apenas as emoções. |
| Ligações | Retorno desta escolha · Escolha deste retorno · Continua em · Continuação de |
| Cartão ligado | Retorno · 27 de novembro, 18h10 · até duas linhas do texto |
| Botão | Apagar registro |

### Confirmação

| Onde aparece | Texto |
| --- | --- |
| Títulos | Apagar este registro? · Apagar esta escolha? · Apagar este retorno? |
| Escolha com retorno | O retorno desta escolha também será apagado. |
| Escolha à espera do retorno | O lembrete do retorno também será apagado. |
| Retorno | A escolha continua guardada e volta a pedir um retorno. |
| Só se houver continuação | O registro de continuação fica guardado. |
| Sempre | Não há como desfazer. |
| Botões | Cancelar · Apagar registro / Apagar escolha / Apagar retorno |
| Se apagar falha | Não foi possível apagar o registro. Tente novamente. (aprovado pelo Eli em 15/12/2026; `role="alert"` acima dos botões, a pessoa continua na confirmação) |

### Depois de apagar

| O que foi apagado | Texto |
| --- | --- |
| Vivência | Registro apagado. |
| Escolha sem retorno | Escolha apagada. |
| Escolha com retorno | Escolha e retorno apagados. |
| Retorno | Retorno apagado. |
