# Livre Arbítrio — Cobertura do guia visual

23/11/2026 · Eli · comparação feita pelo Claude entre o guia "Livre Arbítrio — Design system e telas" (PDF de 21/11/2026, nos arquivos do projeto) e a documentação do projeto: Ideação da versão para produção, Arquitetura da fase 1 e IA do analista. Atualizado em 24/11/2026 com as decisões da fundação e da etapa 1a.

Para que serve: montar o backlog. Cada funcionalidade aponta para a tela ou o estado do guia que a mostra. O que falta ou diverge precisa de decisão de Eli antes de virar tarefa de front. O backlog que saiu desta comparação está em "Livre Arbítrio — Backlog da fase 1"; os IDs entre parênteses (D-01, D-02…) são as tarefas de desenho de lá.

## Resumo

- O guia cobre o caminho principal (novo registro → revisar → guardado), Meu diário nas três abas no computador e no celular, pilares, modo vitrine, os estados do registro e da IA, o consentimento, Privacidade e dados e a confirmação de apagar uma escolha.
- Faltam sete telas ou fluxos, mais o menu aberto no celular e a arte em vetor (seção "O que falta desenhar").
- Das sete divergências anteriores à #157, quatro foram decididas (calendário, Evolução e ícones em 24/11; o pilar Fé em 28/11); as outras três são da etapa 1b (seção "Divergências"). As decisões da auditoria visual de 05/12/2026 (#157) estão na mesma seção.
- O guia responde a uma pergunta que estava aberta: a bateria principal usa só a recência (p. 7).
- Os links do guia (kit da marca na p. 3, PNGs originais nas p. 11 a 18 e "especificação funcional da fase 1" na p. 22) apontam para a biblioteca de Eli no ChatGPT, que o Claude e o Claude Code não conseguem abrir. O kit da marca chegou em PNG em 24/11 (ver "Livre Arbítrio — Identidade visual"); a versão em vetor fica com o Claude (D-01).

## Cobertura por funcionalidade

Situação: **Coberta** (tela e estados desenhados) · **Parcial** (a tela existe, falta parte do fluxo ou da regra) · **Falta** (sem tela) · **Diverge** (o guia difere da documentação) · **Decidido** (divergência resolvida por Eli).

### Registrar (etapa 1a)

| Funcionalidade | Guia | Situação | Observação |
| --- | --- | --- | --- |
| Anotação opcional até 5.000 caracteres, com contador | p. 15 | Coberta | |
| Pilar e parte: vários, ao menos 1, com texto de ajuda | p. 6 e 15 | Parcial | A prancha mostra um pilar só; o seletor não está desenhado (D-02). Dos 21 textos de ajuda, só o de Descanso ("Pausa ou folga.") aparece (C-01) |
| Emoções: várias, ao menos 1, lista fixa, intensidade opcional por emoção | p. 6, 8 e 15 | Parcial | A prancha mostra uma emoção e um controle de intensidade; faltam o seletor das 22 emoções e a intensidade de cada uma (D-02) |
| "É uma escolha" e prazo (7 dias, 30 dias, 3 meses) | p. 15 | Coberta | |
| Revisão sem sugestões, com "Guardar para sempre" e "Voltar ao registro" | p. 15 | Coberta | Texto a corrigir (seção "Ajustes no guia") |
| Registro guardado: salvo no aparelho, peso, descrição e data do retorno | p. 15 | Coberta | |
| Sem anotação: "Nenhuma anotação feita no registro", sem IA | p. 9 e 18 | Coberta | |
| Limite de 5.000 e "Continuar em novo registro" com pilares e emoções marcados | p. 9 e 18 | Coberta | |
| Sem internet: guardar no aparelho | p. 9 e 18 | Coberta | |
| Aviso de apoio (CVV) | p. 18 | Parcial | O aviso está desenhado; falta definir quando e em que tela aparece (D-09) |

### Meu diário (1a)

| Funcionalidade | Guia | Situação | Observação |
| --- | --- | --- | --- |
| Cartão com as duas baterias (recência, meia-vida de 30 dias) | p. 7, 11 e 19 | Coberta | |
| Faixa compacta das baterias no cabeçalho | p. 12 a 18, 20 e 21 | Coberta | As p. 16 e 17 divergem da prancha D-01 na faixa (52 e 59 px contra 44) e na bateria compacta (cerca de 34 por 38 e 38 por 41 contra 16 por 23); vale a D-01, por decisão do Eli de 05/12 (#157, decisão 18). A p. 16 mostra a faixa em Meu diário, mas por decisão do Eli de 05/12 ela não aparece nessa área no celular: lá as baterias ficam só no cartão grande (MD-01) |
| Linha do tempo por dia: descrição, horário, tipo e etiquetas | p. 11 e 19 | Coberta | Decidido em 24/11: cada registro usa o ícone do primeiro pilar marcado |
| Abrir um registro só para ver | — | Falta | A seta de cada entrada não leva a uma tela desenhada (D-03) |
| Apagar um registro comum, com aviso quando foi usado em análises | p. 9 e 17 | Parcial | Só a confirmação de apagar uma escolha está desenhada (D-03) |
| Apagar uma escolha: retorno e lembrete juntos; análises continuam | p. 9 e 17 | Coberta | Botão em terracota escura, como Eli decidiu (a prancha usa azul) |
| Calendário com o nível das baterias de cada dia | p. 12 e 20 | Decidido | Decidido em 24/11: marcador em duas cores, proporcional ao peso do dia, com nome acessível, no computador e no celular |
| Detalhe do dia: registros, peso do dia, emoção predominante e intensidade | p. 12 e 20 | Coberta | |
| Evolução: semana ou mês, % Leve médio e diferença em pontos | p. 7, 13 e 21 | Coberta | Decidido em 24/11: compara só o período atual com o anterior |
| Filtro "Só escolhas", com os retornos | p. 13 e 21 | Coberta | |
| Estatísticas: registros, escolhas, emoção e pilar mais presentes | p. 13 e 21 | Coberta | Decidido em 24/11: seguem o período e o filtro escolhidos |

### Escolhas e retornos (1a; notificação na 1b)

| Funcionalidade | Guia | Situação | Observação |
| --- | --- | --- | --- |
| Pedido do retorno ao abrir o app | p. 9 e 16 | Coberta | Aparece como cartão em Meu diário |
| Responder o retorno | p. 16 | Parcial | Decidido em 24/11: pilares e emoções já vêm marcados da escolha. Falta o desenho de onde a pessoa escreve (D-04) |
| Área "Escolhas e retornos" do menu | — | Falta | Nenhuma prancha; a linha que liga escolha e retorno (p. 8) não aparece em nenhuma tela (D-04) |
| Retorno antes do prazo | p. 22 | Falta | Em aberto no próprio guia; o Claude propõe no desenho D-04 |
| Notificação "Como foram suas escolhas?" | p. 9 e 17 | Parcial | Há o interruptor; faltam o pedido de permissão e o caso de recusa (D-11) |

### Pilares e modo vitrine (1a)

| Funcionalidade | Guia | Situação | Observação |
| --- | --- | --- | --- |
| Pilares fechados por padrão; a pessoa escolhe quais mostrar | p. 14 | Coberta | O pilar aberto mostra os percentuais em pílulas; o texto da página fala em mini baterias. Lazer passa a usar o sol (24/11) |
| Modo vitrine: só as baterias, em tela cheia | p. 14 | Coberta | Só as duas baterias principais (o exemplar também mostrava os pilares abertos). Onda contínua aqui (24/11) |

### Leituras (1b)

| Funcionalidade | Guia | Situação | Observação |
| --- | --- | --- | --- |
| Análise do dia: sob demanda, salva, aviso de registros novos, gerar outra | p. 9, 12 e 18 | Coberta | |
| Gerando, demora e "Tentar de novo" sem contar no limite | p. 18 | Coberta | |
| Botão "Resumo do dia" | p. 12 e 20 | Diverge | Seção "Divergências" |
| Resumo para a terapia: mês ou até 30 dias, salvo, copiar | p. 16 | Parcial | Só o resumo já salvo; faltam a escolha do intervalo de até 30 dias e o pedido de geração (D-10) |
| Leitura de padrões: últimos 3 meses, salva | p. 16 | Parcial | O guia agrupa por pilar (seção "Divergências") |
| Área "Leituras" do menu | — | Falta | Nenhuma prancha; as pranchas mostram Resumo e Padrões dentro das abas de Meu diário (D-10) |
| Apagar análises, resumos e padrões separadamente | — | Falta | A confirmação de apagar uma escolha leva a "Ver análise" e "Ver resumo", mas essas telas não têm a ação de apagar (D-10) |
| Limite atingido nas leituras | p. 16 | Parcial | Há a informação ("1 resumo por dia", "1 leitura por semana"), não o estado de limite atingido (D-10) |

### IA e consentimento (1b)

| Funcionalidade | Guia | Situação | Observação |
| --- | --- | --- | --- |
| Consentimento: provedoras, envio para fora do Brasil, "não é terapia", usar só as emoções | p. 9 e 17 | Coberta | |
| Aguardando leitura, leitura interrompida, limite diário e IA indisponível | p. 18 | Coberta | |
| Desligar a leitura pela IA | p. 17 | Parcial | Há o interruptor; falta dizer o que acontece com os registros que aguardam leitura |

### Privacidade e dados (1a)

| Funcionalidade | Guia | Situação | Observação |
| --- | --- | --- | --- |
| Exportar o diário | p. 17 | Parcial | Decidido em 24/11: arquivo JSON. Falta o desenho (D-06) |
| Importar o diário | p. 17 | Parcial | Decidido em 24/11: só acrescenta registros com ID novo e nunca substitui um guardado. Falta o desenho (D-06) |
| Instalar na tela inicial | p. 17 | Parcial | Só a entrada; no iPhone a instalação é manual, pelo menu Compartilhar (D-06) |
| Apagar o diário inteiro | p. 17 e 22 | Parcial | Decidido em 24/11: a pessoa digita APAGAR. Falta o desenho (D-06) |
| Aparência: Automático, Claro ou Escuro | — | Falta | Decidido por Eli em 24/11; esboço no canvas "Decisões da fundação", sem tela no guia (D-06) |
| Termos e política de privacidade | — | Falta | Dependem da revisão jurídica |

### Geral

| Funcionalidade | Guia | Situação | Observação |
| --- | --- | --- | --- |
| Menu lateral com seis áreas; menu recolhido no celular | p. 11 e 19 | Parcial | O menu aberto no celular não está desenhado (D-05) |
| Primeiro uso e estados vazios | — | Falta | Decidido em 24/11: boas-vindas com o aviso "não é terapia" no primeiro uso, também em Privacidade e dados. Falta o desenho (D-07 e D-08) |
| Modo escuro | Documento "Identidade visual" | Coberta | As telas saem da paleta aprovada em 23/11; o tema segue o aparelho, com escolha no app (24/11) |
| Acessibilidade: WCAG 2.1 AA, teclado, leitor de tela, toque de 44 px | p. 6 | Coberta | Contraste da opção selecionada resolvido em 24/11 (Verde de seleção); movimento das baterias ajustado ao critério 2.2.2 (24/11) |

## O que falta desenhar

1. **Seletores do registro (D-02).** Pilar e parte (7 × 3, vários, ao menos 1, com texto de ajuda), emoções (22, em leves, pesadas e neutro; várias, ao menos 1) e a intensidade de cada emoção. Faltam também 20 dos 21 textos de ajuda das partes (C-01).
2. **Registro aberto (D-03).** Texto (ou "Nenhuma anotação feita no registro"), pilares, emoções, peso, descrição, data e hora, tipo, ligação com a escolha ou o retorno e com a continuação, e "Apagar registro" com o aviso das análises.
3. **Área Escolhas e retornos (D-04).** Escolhas com retorno pendente e feito, a linha que liga escolha e retorno, a tela em que a pessoa escreve o retorno (com pilares e emoções já marcados da escolha, decidido em 24/11), o retorno antes do prazo e o que acontece quando o prazo passa sem resposta.
4. **Área Leituras (D-10).** Lista do que foi gerado e salvo, gerar um resumo (mês ou intervalo de até 30 dias), gerar a leitura de padrões, apagar cada leitura e o estado de limite atingido.
5. **Privacidade e dados por dentro (D-06).** Exportar, importar, instalar (Android e iPhone), pedir permissão de notificação e o caso de recusa, confirmação de apagar o diário inteiro digitando APAGAR, os links de termos e política, o aviso "não é terapia" e o grupo novo "Aparência", com Automático, Claro e Escuro (decididos em 24/11).
6. **Primeiro uso e estados vazios (D-07 e D-08).** A tela de boas-vindas com o aviso "O Livre Arbítrio não é terapia e não substitui um psicólogo" (decidida em 24/11). O que as baterias mostram sem nenhum registro (a média não tem valor), pilar aberto sem registros, dia sem registros e Evolução sem período anterior.
7. **Aviso de apoio, CVV (D-09).** Em que momento aparece (ao guardar, no registro aberto ou nos dois) e quando some.
8. **Menu aberto no celular (D-05).**
9. **Arte em vetor (D-01).** Logo, símbolo e ilustração do caderno, com a versão para o modo escuro e os ícones do app instalado.

## Divergências

| Ponto | Documentação | Guia | Proposta do Claude ou decisão |
| --- | --- | --- | --- |
| Calendário | "Mostra todos os dias do mês com o nível das baterias de cada dia" (Ideação, 17/11) | Marcador de "dias com registro" no computador (p. 12); nenhum marcador no celular (p. 20) | Decidido por Eli em 24/11: marcador de duas cores proporcional ao peso do dia, com nome acessível ("20 de novembro: Leve 85%, Pesado 15%"), no computador e no celular |
| Botão "Resumo do dia" | A Ideação fala em "gerar análise e resumo do dia"; a Arquitetura só prevê análise do dia e resumo para a terapia, com rotas e limites | Dois botões no detalhe do dia: "Gerar nova análise" e "Resumo do dia" (p. 12 e 20) | Em aberto (1b). Proposta: tratar como uma coisa só (a análise do dia) e tirar o botão. Alternativas: abrir o Resumo para a terapia com o período daquele dia, ou criar uma leitura nova, com rota, limite e tamanho próprios |
| Onde ficam Resumo e Padrões | Resumo para a terapia dentro de Leituras (guia, p. 3 e 11) | As pranchas mostram o Resumo na aba Calendário e os Padrões na aba Evolução (p. 16) | Em aberto (1b). Proposta: Leituras guarda e lista tudo; as abas levam até lá |
| Evolução | "Gráfico das baterias por semana ou mês, com a evolução" (Ideação) | Compara só o período atual com o anterior (p. 13 e 21) | Decidido por Eli em 24/11: período atual e anterior, como no guia; estatísticas do período e do filtro escolhidos |
| Leitura de padrões | Kit de teste da IA: 3 a 5 itens, sem pilar | Itens agrupados por pilar (p. 16) | Em aberto (1b). Proposta: seguir o guia; o prompt e o formato da resposta mudam e voltam ao teste antes da 1b |
| Ícones | — | A linha do tempo usa ícones que parecem vir do texto (caminhada, livro); a tela Pilares dá um ícone a cada pilar (Lazer = bicicleta); a p. 3 e o registro usam o sol para Lazer e Descanso | Decidido por Eli em 24/11: cada registro usa o ícone do primeiro pilar marcado, e Lazer usa o sol |
| Pilar Fé | O pilar passa a se chamar Fé, com as partes Crenças, Prática e Comunidade (Ideação, atualizada no PR #89) | A prancha "Catálogo e tipos de registro" mostra "Religião: Fé · Prática · Comunidade" (p. 8) | Decidido por Eli em 28/11 (issue #62): o pilar é Fé, com as partes Crenças, Prática e Comunidade. Por isso, valem a Ideação e o catálogo, não a p. 8 do guia (tech lead, issue #90) |
| Borda do campo de texto (claro) | Prancha D-02: 1 px #D3C8B6 (contraste cerca de 1,6:1, abaixo do WCAG 1.4.11); prancha D-06: 1 px #6A756E; o código tinha 2 px em carvão | — | Decidido por Eli em 05/12/2026 (#157, decisão 1): borda de 1 px #6A756E nos dois temas (D-06) |
| Interruptor | Nenhuma prancha; o código segue a p. 6 | p. 6: trilha sálvia e botão verde, estado só pela posição; p. 15 e 17: ligado com a trilha preenchida e botão branco, desligado com trilha cinza | Decidido por Eli em 05/12/2026 (#157, decisão 2): como nas p. 15 e 17; ligado com trilha em Verde de seleção e botão branco, desligado com trilha neutra |
| Família do texto auxiliar | `identidade-visual.md`: sem serifa nos auxiliares; LEIAMEs D-02, D-07 e D-09 e pranchas: serifada | — | Decidido por Eli em 05/12/2026 (#157, decisão 3): ajuda, aviso e etiqueta sem serifa (Source Sans 3). Os LEIAMEs ganharam a nota |
| Tamanho do título da página | LEIAMEs D-03 e D-07: 30 px no celular e 36 px no computador; o código tinha 36 e 56 px | p. 5: 32 a 40 px no celular e 48 a 64 px no computador | Decidido por Eli em 05/12/2026 (#157, decisão 4): 30 px no celular e 36 px no computador |
| Peso do título da área | Prancha D-05: negrito; nenhum texto fixa o peso | p. 11 e 19: negrito | Decidido por Eli em 05/12/2026 (#157, decisão 5): negrito (700) |
| Peso dos rótulos de botão, campo e pílula | Pranchas: regular (estimativa visual); o código tinha 600 | p. 6: negrito | Decidido por Eli em 05/12/2026 (#157, decisão 6): peso regular (400) |
| Raio de painel e aviso | LEIAME D-06: 12 px; LEIAMEs D-03 e D-09: 8 px | — | Decidido por Eli em 05/12/2026 (#157, decisão 7): 12 px em painel e aviso e 8 px nos blocos internos |
| Botão de ícone | Pranchas D-02 e D-05: ícones de 44 por 44 px sem borda; nenhum desenho com borda; o código tinha borda de 2 px | — | Decidido por Eli em 05/12/2026 (#157, decisão 8): sem borda, com alvo de 44 px |
| Véu do diálogo | Sem valor documentado; o código usa `#232A2799` no claro e `#0A0D0CB3` no escuro | — | Decidido por Eli em 05/12/2026 (#157, decisão 9): aprovado como está, `#232A2799` no claro e `#0A0D0CB3` no escuro |
| Item do menu lateral no computador | LEIAME D-05: altura mínima de 52 px; prancha D-01: item de cerca de 48 px com 4 px de espaço | — | Decidido por Eli em 05/12/2026 (#157, decisão 10): no computador, 48 px com 4 px de espaço e área de clique de pelo menos 44 px; no celular segue com 52 px |
| Linha entre o menu lateral e o conteúdo | O código tem a linha | p. 11 não a mostra | Decidido por Eli em 05/12/2026 (#157, decisão 11): a linha fica |
| Cor da instrução e do contador do seletor de pilar (escuro) | Prancha D-02 (lista Emoções no escuro): cinza de apoio #B5BFB8; o código usava marfim | — | Decidido por Eli em 05/12/2026 (#157, decisão 12): `textoDeApoio` (no escuro, #B5BFB8) |
| Estado desabilitado do seletor de pilar | Não desenhado; o LEIAME D-02 diz que o Confirmar nunca fica desativado | — | Decidido por Eli em 05/12/2026 (#157, decisão 13): o seletor de pilar não tem estado desabilitado |
| Tamanho da bateria do cartão | Prancha D-08: cartão de cerca de 90 por 114 px, rótulo de cerca de 19 px; o código tem um token só, 116 por 188 px (decisão de 01/12, anterior à D-08) | p. 11: cartão de cerca de 90 por 114 px; p. 14 (vitrine): 119 por 184 px | Decidido por Eli em 05/12/2026 (#157, decisão 14): novo tamanho "cartão", de cerca de 90 por 114 px e rótulo de cerca de 19 px; o grande, de 116 por 188 px, fica só para a vitrine |
| Raio e terminal da bateria | Prancha D-08: raio de cerca de 12% da largura e terminal de cerca de 9% da altura; o código tinha raio 8 e terminal de 4 a 6% | p. 14: raio de cerca de 12% e terminal de cerca de 9%; p. 7 e 11: raio de cerca de 8% | Decidido por Eli em 05/12/2026 (#157, decisão 15): pela D-08, raio de cerca de 12% da largura e terminal de cerca de 9% da altura do corpo |
| Reflexo nas baterias com valor | O código só tem o reflexo sem valor (#123 adiou) | p. 11 e 14 mostram o reflexo; p. 7 não mostra | Decidido por Eli em 05/12/2026 (#157, decisão 16): o reflexo aparece também nas baterias com valor |
| Nível visual da onda | Decisão de 02/12 (estrutura da onda): a média da onda fica cerca de 5,5 px acima do percentual na bateria grande (62% parece 65%) | — | Decidido por Eli em 05/12/2026 (#157, decisão 17): o nível é corrigido para a média coincidir com o percentual; a aparência e o movimento de 02/12 não mudam |
| Faixa compacta das baterias (PR #148) | Prancha D-01 (aprovada): faixa de 44 px, margens de 8 e 16 px, bateria compacta de cerca de 16 por 23 px (prancha D-08: cerca de 16 por 22) | p. 16 e 17: faixa de cerca de 52 e 59 px e bateria de cerca de 34 por 38 e 38 por 41 px; a p. 16 também mostra a faixa em Meu diário | Decidido por Eli em 05/12/2026 (#157, decisão 18): pelo desenho D-01, com faixa de 44 px, margens de 8 e 16 px e bateria compacta de cerca de 16 por 23 px. Substitui a decisão anterior de 05/12, de seguir a p. 16. Em Meu diário a faixa não aparece no celular (as baterias ficam só no cartão grande, MD-01), decisão de 05/12 registrada no PR #148 |

## Ajustes no guia

- **Texto da revisão (p. 15):** "O registro foi salvo e pode ser consultado ou excluído" aparece antes de guardar. Proposta: "Depois de guardar, o registro pode ser consultado ou apagado, mas não pode ser editado." A documentação usa "apagar", não "excluir".
- **Opção selecionada (p. 15):** texto branco sobre o Verde Leve fica em 4,25:1, abaixo do AA (4,5:1). Decidido por Eli em 24/11: Verde de seleção (#4A6C57) também no modo claro (5,88:1).
- **Botões de apagar (p. 17):** a prancha usa azul ardósia; vale a terracota escura (#A34F40), decidida por Eli em 23/11.
- **Ícone de Lazer (p. 14):** a tela Pilares usa a bicicleta; vale o sol, decidido por Eli em 24/11.
- **Movimento das baterias:** onda contínua em todas as baterias (revisto pelo Eli em 01/12).

## Pontos que já estavam em aberto

| Ponto | Situação depois do guia |
| --- | --- |
| Bateria principal: só recência, ou recência e intensidade | Respondido: só recência, meia-vida de 30 dias (p. 7) |
| Família tipográfica final | Decidido por Eli em 24/11: Source Serif 4 e Source Sans 3 |
| Códigos de cor | Decidido por Eli em 24/11: os códigos do guia são os oficiais, mais o Verde de seleção |
| Retorno: pilares e emoções do zero ou marcados da escolha | Decidido por Eli em 24/11: já vêm marcados da escolha, e a pessoa pode mudar |
| Exportar e importar: formato e regra | Decidido por Eli em 24/11: arquivo JSON; a importação só acrescenta registros com ID novo |
| Confirmação de apagar o diário inteiro | Decidido por Eli em 24/11: a pessoa digita APAGAR |
| Retorno antes do prazo | Em aberto no próprio guia (p. 22); o Claude propõe no desenho D-04 |
