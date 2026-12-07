# D-09 · Aviso de apoio (CVV)

Situação: aprovado por Eli em 03/12/2026. Prancha no projeto do claude.ai: "Livre Arbítrio — D-09 Aviso de apoio (CVV)".

Decisões de Eli em 03/12/2026:

- **Onde aparece:** o aviso aparece na tela "Registro guardado" e no registro aberto, sem mudar o peso.
- **Texto:** ganha duas frases, um convite para conversar com o CVV e a indicação de acompanhamento com um psicólogo ou uma unidade de saúde. Com isso, muda o texto fixado na PU-03.

O texto do aviso passa pela revisão do profissional de saúde mental que vai revisar a lista de termos (C-02). Ele também pode dizer se vale incluir o SAMU (192) para emergências.

## Arquivos

| Arquivo | O que mostra |
| --- | --- |
| `aviso-de-apoio.png` | O aviso na tela Registro guardado e no registro aberto (claro e escuro) |
| `aviso-de-perto-e-textos.png` | O painel de perto nos dois temas, e os textos |

## Como funciona (PU-03)

- **Quando aparece:** ao guardar, se o detector (R-10) encontra no texto um termo da lista aprovada no C-02. O registro guarda a marca (`alerta_apoio`), e a marca não muda o peso nem as baterias. Na 1b, o sinal de apoio da leitura pela IA (B-03) também liga o aviso.
- **Onde aparece:** na tela "Registro guardado" e no registro aberto (D-03), logo depois da anotação, para ser visto sem rolar.
- **Onde não aparece:** na revisão, na linha do tempo, no calendário e na Evolução. Registro sem anotação não tem aviso.
- **Quando some:** no registro aberto, o aviso fica enquanto o registro existir. Some só se o registro for apagado.
- **Discreto:** é um painel igual aos outros, sem cor de alerta e sem janela por cima.
- **Estrutura:** um `aside` com o título "Apoio emocional" (`h2`), ligado por `aria-labelledby`. Dentro, na ordem:
  - o ícone de fone (Lucide `headset`, decorativo) e o traço;
  - o título;
  - a primeira frase;
  - a linha "CVV · 188 · cvv.org.br";
  - a última frase.
- **Ligações:** "188" é um link `tel:188`, com o nome "Ligar para o CVV, 188". "cvv.org.br" abre `https://cvv.org.br` em outra aba (`rel="noopener"`), com o nome "Site do CVV, cvv.org.br, abre em outra aba". As duas têm 44 px de altura de toque e usam o azul ardósia sublinhado (`#45677A` no claro, `#A7C0CE` no escuro). Os pontos entre os itens ficam ocultos do leitor de tela.
- **Tamanhos:** título em 18 px negrito, frases em 15 px, linha do CVV em 16 px, Source Serif 4. Painel em sálvia clara `#E8EEE2` no claro e `#232A27` no escuro, com 8 px de raio.
- Nota: vale 12 px em painel e aviso e 8 px nos blocos internos, por decisão do Eli de 05/12/2026 (#157, decisão 7).
- Nota: o texto auxiliar (ajuda, aviso, etiqueta) vale sem serifa (Source Sans 3) por decisão do Eli de 05/12/2026 (#157, decisão 3).

## Textos aprovados

| Onde aparece | Texto |
| --- | --- |
| Título do aviso | Apoio emocional |
| Primeira frase | Se quiser conversar com alguém agora, o CVV atende de graça e a qualquer hora. |
| Linha do aviso | CVV · 188 · cvv.org.br |
| Última frase | Para acompanhamento, procure um psicólogo ou a unidade de saúde mais próxima. |
| Nome do 188 (leitor de tela) | Ligar para o CVV, 188 |
| Nome do site (leitor de tela) | Site do CVV, cvv.org.br, abre em outra aba |
