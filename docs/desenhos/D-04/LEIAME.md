# D-04 · Escolhas e retornos

Situação: aprovado por Eli em 03/12/2026. Prancha no projeto do claude.ai: "Livre Arbítrio — D-04 Escolhas e retornos".

Decisões de Eli em 03/12/2026, que o guia (p. 22) deixava em aberto:

- **Retorno antes do prazo:** permitido, pelo link "Responder antes do prazo" na escolha aberta.
- **Prazo que passa sem retorno:** a escolha fica "Aguardando preenchimento do retorno" (texto de Eli), sem data para acabar. A pessoa pode não preencher ("Agora não", no cartão de Meu diário) ou apagar o pedido de retorno.

Complementa o D-03 (registro aberto, com apagar).

## Arquivos

| Arquivo | O que mostra |
| --- | --- |
| `area-escolhas-e-retornos.png` | A área com as quatro situações (claro e escuro) e a área vazia |
| `pedido-do-retorno.png` | O cartão "Como foram suas escolhas?" em Meu diário, e a escolha aberta depois e antes do prazo |
| `responder-o-retorno.png` | O formulário do retorno, a revisão e o retorno guardado |
| `sem-retorno-e-modo-escuro.png` | A confirmação de apagar o pedido, a escolha sem retorno e o formulário no modo escuro |
| `textos-escolhas-e-retornos.png` | Os textos aprovados (tabela no fim) |

## Como funciona

### Situações de uma escolha (R-07)

| Situação | Quando | O que aparece |
| --- | --- | --- |
| Antes do prazo | A data do retorno não chegou e não há retorno | "Retorno em 26 de dezembro" |
| Aguardando preenchimento do retorno | A data chegou, não há retorno e o pedido não foi apagado | "Prazo: 29 de novembro"; cartão em Meu diário, até "Agora não" |
| Com retorno | Há um retorno ligado | O retorno ligado, como no D-03 |
| Sem retorno | A pessoa apagou o pedido de retorno | "Pedido de retorno apagado" |

- Apagar o retorno (D-03) devolve a escolha para "Antes do prazo" ou "Aguardando preenchimento do retorno", conforme a data.
- O pedido apagado e o "Agora não" ficam guardados à parte, sem mudar o conteúdo da escolha, que continua sem edição. Onde guardar (campos próprios na escolha ou uma tabela) fica para o código (R-07 e DA-01).

### Área Escolhas e retornos (ER-03)

- Começa com o título "Escolhas e retornos" e o texto "Suas escolhas e os retornos ligados a elas.".
- **Seções, nesta ordem:** "Aguardando preenchimento do retorno", "Antes do prazo", "Com retorno" e "Sem retorno". Seção sem escolhas não aparece. Cada seção é uma lista com título (`h2`, `ul`, `li`). **"Uma lista por seção" substituído em 24/12/2026 (tech lead, RD-08):** a área usa uma lista só, com os títulos de seção em `h2` e cada item informando o lugar e o total da sua seção; na tela nada muda. Motivo: o critério aprovado pelo Eli em 18/12/2026, posterior, pede que a área só desenhe o que está perto da tela, "como a Linha do tempo", que usa uma lista só. Limite conhecido: quem navega por títulos com o leitor de tela só encontra as seções já desenhadas, como acontece com os dias na Lista do diário. Fica para o Eli conferir.
- **Ordem dentro das seções:** em Aguardando e em Antes do prazo, o prazo mais próximo vem primeiro. Em Com retorno e em Sem retorno, a escolha mais recente vem primeiro.
- **Cartão da escolha:** link de 56 px ou mais, no painel, com o ícone do primeiro pilar (ordem do catálogo), "Escolha · dia, hora" em negrito, até duas linhas do texto, a linha da situação com o ícone (ampulheta, calendário ou círculo com traço) e a seta. Abre a escolha (D-03). Os cartões continuam no redesenho, pelo critério "as seções e os textos de hoje" (tech lead, 24/12/2026, RD-08).
- **Aguardando:** o cartão tem o botão "Responder" (44 px), fora do link.
- **Com retorno:** a escolha e o retorno ficam em cartões separados, unidos por uma linha vertical de 2 px (Verde Leve `#5A846A` no claro, `#6F8F72` no escuro). A linha é decorativa e mostra a relação no tempo (guia, p. 8). Cada cartão abre o próprio registro.
- **Área vazia:** "Nenhuma escolha registrada ainda." e, embaixo, na cor de apoio, "Para registrar uma escolha, ligue “É uma escolha” no Novo registro e escolha o prazo do retorno.".

### Pedido em Meu diário (ER-01)

- O cartão "Como foram suas escolhas?" aparece no topo de Meu diário, entre o título e o cartão das baterias, a partir do dia do prazo (ao abrir o app no dia ou depois).
- Mostra a escolha que aguarda há mais tempo: ícone, "Sua escolha de 18 de novembro", o texto entre aspas, as etiquetas das partes e das emoções e "Prazo: 25 de novembro".
- **Responder** abre o formulário do retorno.
- **Agora não** tira o cartão de Meu diário só para essa escolha. Se houver outra aguardando, ela aparece no lugar. A escolha continua aguardando na área.
- **Outras escolhas aguardando:** link "Mais 1 escolha aguardando preenchimento do retorno" (no plural: "Mais 2 escolhas aguardando preenchimento do retorno"), que leva à área.
- Na 1b, com permissão, a notificação "Como foram suas escolhas?" chega no dia do prazo (guia, p. 9). O cartão continua igual.

### Escolha aberta (complementa o D-03)

A linha do retorno fica depois das emoções, onde o D-03 já mostrava "Retorno em".

- **Antes do prazo:** "Retorno em <data>", com o calendário, e embaixo os links "Responder antes do prazo" (azul ardósia) e "Apagar pedido de retorno" (terracota).
- **Aguardando:** "Aguardando preenchimento do retorno" e "Prazo: <data>", com a ampulheta, e embaixo o botão "Responder" (48 px) e o link "Apagar pedido de retorno".
- **Sem retorno:** "Sem retorno" e "O pedido de retorno foi apagado.", com o círculo com traço, sem ações.
- **Com retorno:** "Retorno desta escolha", como no D-03.

### Responder o retorno (ER-02)

- Abre por "Responder" (no cartão de Meu diário, na área ou na escolha aberta) ou por "Responder antes do prazo".
- **Tela "Retorno":**
  1. "Voltar".
  2. Título "Retorno".
  3. A escolha de origem no painel: ícone, "Sua escolha de 22 de novembro" e o texto entre aspas.
  4. "Anotação (opcional)", começando vazia, com o contador "x / 5.000".
  5. A ajuda "Os pilares e as emoções vêm marcados da escolha. Você pode mudar.".
  6. Os campos "Pilar e parte" e "Emoções" (seletores do D-02), já preenchidos com as partes, as emoções e as intensidades da escolha.
  7. "Intensidade (opcional)".
  8. "Revisar retorno".
- O retorno não tem "É uma escolha" nem prazo. Erros, como no D-02: ao menos uma parte e uma emoção.
- O limite de 5.000 caracteres e a continuação em novo registro estão na ER-04 (#297), no `backlog-fase-1.md`.
- **Revisar retorno:** o título, "Retorno da escolha de 22 de novembro", a anotação, as partes, as emoções e o texto da revisão: "Depois de guardar, o registro pode ser consultado ou apagado, mas não pode ser editado.". Os botões são "Guardar para sempre" e "Voltar ao retorno", que volta sem perder nada.
- **Retorno guardado:** "Retorno guardado", "Salvo neste aparelho", a anotação, as partes, as emoções, o peso, "Escolha deste retorno" e "Voltar ao diário". A escolha passa para "Com retorno", e o cartão sai de Meu diário.

### Apagar o pedido de retorno

- A confirmação segue o padrão de apagar do D-03, com:
  - o título "Apagar o pedido de retorno?";
  - a escolha em resumo;
  - "A escolha continua guardada, sem retorno, e o app não vai mais pedir o retorno dela." e "Não há como desfazer.";
  - os botões "Cancelar" e "Apagar pedido".
- Depois, o app volta à escolha aberta, com o aviso "Pedido de retorno apagado." (`role="status"`). O aviso é o pop-up da D-03 ("Depois de apagar"), e não mais o painel do topo: proposta do tech lead, para o Eli conferir na tela (#321, VF-25).
- Só o pedido sai: texto, partes, emoções e peso da escolha não mudam. Na 1b, o lembrete no servidor também é apagado.

### Computador

As mesmas telas abrem na área de conteúdo, ao lado do menu lateral, em uma coluna, como no D-03 e no D-06.

### Tamanhos, cores e ícones

- Toques de 44 px ou mais; botões de 48 px (o "Responder" do cartão da área tem 44 px).
- Painéis, caixa da anotação, cores e tipografia como no D-03.
- Ícones da Lucide: `hourglass` (aguardando), `calendar` (antes do prazo), `circle-minus` (sem retorno) e `circle-check` (aviso depois de apagar).

## Textos aprovados

### Área Escolhas e retornos

| Onde aparece | Texto |
| --- | --- |
| Título | Escolhas e retornos |
| Texto | Suas escolhas e os retornos ligados a elas. |
| Seções | Aguardando preenchimento do retorno · Antes do prazo · Com retorno · Sem retorno |
| Situação, depois do prazo | Prazo: 29 de novembro |
| Situação, antes do prazo | Retorno em 26 de dezembro |
| Situação, sem retorno | Pedido de retorno apagado |
| Botão | Responder |
| Se a leitura falha | Não foi possível carregar suas escolhas e retornos. Tente novamente. (aprovado pelo Eli em 15/12/2026; `role="alert"` sob o texto da área) |
| Área vazia | Nenhuma escolha registrada ainda. · Para registrar uma escolha, ligue “É uma escolha” no Novo registro e escolha o prazo do retorno. |

### Pedido em Meu diário

| Onde aparece | Texto |
| --- | --- |
| Título do cartão | Como foram suas escolhas? |
| Escolha | Sua escolha de 18 de novembro · “texto da escolha” |
| Prazo | Prazo: 25 de novembro |
| Botões | Responder · Agora não |
| Outras escolhas | Mais 1 escolha aguardando preenchimento do retorno · Mais 2 escolhas aguardando preenchimento do retorno |

### Escolha aberta

| Onde aparece | Texto |
| --- | --- |
| Depois do prazo | Aguardando preenchimento do retorno · Prazo: 29 de novembro · Responder · Apagar pedido de retorno |
| Antes do prazo | Retorno em 1º de março de 2027 · Responder antes do prazo · Apagar pedido de retorno |
| Sem retorno | Sem retorno · O pedido de retorno foi apagado. |

### Responder o retorno

| Onde aparece | Texto |
| --- | --- |
| Título | Retorno |
| Escolha de origem | Sua escolha de 22 de novembro · “texto da escolha” |
| Ajuda | Os pilares e as emoções vêm marcados da escolha. Você pode mudar. |
| Botão | Revisar retorno |
| Revisão | Revisar retorno · Retorno da escolha de 22 de novembro · Guardar para sempre · Voltar ao retorno |
| Texto da revisão (backlog) | Depois de guardar, o registro pode ser consultado ou apagado, mas não pode ser editado. |
| Guardado | Retorno guardado · Salvo neste aparelho · Escolha deste retorno · Voltar ao diário |

### Apagar o pedido de retorno

| Onde aparece | Texto |
| --- | --- |
| Título | Apagar o pedido de retorno? |
| Texto | A escolha continua guardada, sem retorno, e o app não vai mais pedir o retorno dela. · Não há como desfazer. |
| Botões | Cancelar · Apagar pedido |
| Aviso depois | Pedido de retorno apagado. |
| Se apagar falha | Não foi possível apagar o pedido de retorno. Tente novamente. (aprovado pelo Eli em 15/12/2026; `role="alert"` acima dos botões) |
