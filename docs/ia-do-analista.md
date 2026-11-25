# Livre Arbítrio — IA do analista

17/11/2026 · Eli (atualizado em 19/11/2026)

## Decisão

Modelos em teste (decidido por Eli em 17/11/2026):

| Tarefa | Modelo | Provedora |
| --- | --- | --- |
| Peso de cada registro, descrição neutra e retorno das escolhas | **Claude Haiku 5.5** (`claude-haiku-5-5`) | Anthropic |
| Análise do dia, resumo para a terapia e leitura de padrões | **Gemini 4 Hydrogen** (`gemini-4-hydrogen`) | Google |

- Abordagem em uso: **sem treino (fine-tuning)**. A IA aprende pelo prompt (régua de peso + regras + exemplos) e é medida com um conjunto de testes rotulado pelo Claude e revisado por Eli.
- Cada tarefa aponta para um modelo configurável no código, para trocar de modelo ou provedora sem reescrever.
- Alternativas registradas:
  - **GPT-6 Luna** (OpenAI): plano B para o registro. Mesmo preço do Haiku 5.5, mais barato por tarefa, mas inventa mais.
  - **Maritaca S5 ou Sabiazinho-4, versões BR-SP**: se os dados precisarem ficar no Brasil (processamento 100% em território nacional, +30% no preço). O S5 foi lançado em 03/11/2026 e ainda não tem avaliação independente.
- Descartado: **Gemini 3.5 Flash-Lite** (mais caro por token e com índice bem menor).

## Régua de peso (aprovada por Eli em 18/11/2026)

A nota da IA é o % Leve do registro, considerando o texto e as emoções escolhidas. Mede o peso do que foi vivido, nunca se a escolha foi certa ou errada.

| Nível | % Leve | Descrição |
| --- | --- | --- |
| 1 | 0% | Muito pesado: peso intenso e predominante, sem elementos leves. |
| 2 | 25% | Pesado: predominam elementos pesados, com algum alívio ou ponto leve. |
| 3 | 50% | Equilibrado: elementos leves e pesados se equilibram, ou o texto é neutro/factual. |
| 4 | 75% | Leve: predominam elementos leves, com alguma tensão. |
| 5 | 100% | Muito leve: bem-estar claro e predominante. |

**Convenção de intensidade (proposta pelo Claude na rotulação de 18/11/2026, aguardando confirmação de Eli):** a régua não dizia o que fazer com registros só pesados ou só leves de intensidade moderada.

- Nível 1 só para sofrimento forte: crise, choro, briga, medo sério, humilhação ou desesperança. Aborrecimentos e cansaços do dia a dia ficam em 2, mesmo com emoção marcada como alta.
- Nível 5 para bem-estar claro e sem tensão relevante. Momentos bons, mas discretos, ficam em 4.
- Está no prompt do peso e na aba "Como rotular" da planilha. Alternativa descartada: "emoção alta = nível 1", que levava pneu furado, gripe e nota baixa ao nível 1.

## Por que esses modelos (dados públicos de 17/11/2026)

| Comparação | Dados |
| --- | --- |
| Haiku 5.5 × GPT-6 Luna | Mesmo preço (US$ 0,10 / 0,50 por milhão de tokens). Índice Artificial Analysis v5 no esforço máximo: 36 × 28. Taxa de invenção no AA-Omniscience: 40% × 77%. |
| Gemini 4 Hydrogen × Claude Sonnet 5.5 | Índice: 54 (xhigh) × 55 (máximo). Taxa de invenção no AA-Omniscience: 8% × 43%. Preço: US$ 1,50 / 7,50 × US$ 2 / 10. |
| Gemini 3.5 Flash-Lite | Índice 12 (mediana dos comparáveis: 21), US$ 0,30 / 2,50. |

- O AA-Omniscience mede invenção em perguntas de conhecimento, não em resumos: é um sinal da tendência a inventar, não a métrica exata da tarefa.
- Lacunas: não há resultados publicados em português para esses modelos; nenhum benchmark mede "descrever sem aconselhar"; o ranking de fidelidade de resumos (Vectara) é só em inglês e ainda não inclui esses modelos.

## Configuração: raciocínio testado em níveis

- Em sentimento de 2 e 5 classes, modelos sem raciocínio acertaram mais e responderam mais rápido (estudo com 504 configurações, 2026).
- Em resumos, o modo de raciocínio gera de 2 a 3 vezes mais invenção (Vectara).
- Seguir regras melhora com raciocínio (CAPITU: GPT-5.2 de 91,5% para 98,5%), e a Anthropic recomenda o esforço high do Haiku 5.5 para seguir instruções à risca.
- No esforço máximo, custo e tempo crescem muito, e "máximo" não é equivalente entre provedoras.

Níveis no teste (kit de 18/11/2026):

| Modelo | Níveis candidatos | Teto de referência (opcional) |
| --- | --- | --- |
| Claude Haiku 5.5 | sem raciocínio (low + thinking desligado), low, medium (padrão do modelo), high | max |
| Gemini 4 Hydrogen | low, medium, high (padrão do modelo) | xhigh |

Regra de escolha: o **nível mais baixo que passar** nos critérios.

Parâmetros conferidos na documentação oficial em 18/11/2026: Anthropic `output_config.effort` e `output_config.format` (JSON garantido), `thinking: disabled` aceito até o esforço high, sem temperature/top_p/top_k no Haiku 5.5; Gemini `thinking_config.thinking_level` (LOW, MEDIUM, HIGH, XHIGH; padrão HIGH no Hydrogen), raciocínio cobrado como saída.

## Kit de teste (18/11/2026)

- **Planilha de rotulagem:** [Livre Arbítrio — rotulagem do teste da IA](https://claude.ai/artifact/TiNcGN5CHV6nsZqJBYuerM). Os 150 níveis esperados já estão preenchidos, com o motivo de cada um na coluna Observação. Eli revisa as linhas em amarelo e, se mudar algo, baixa como .xlsx para o kit.
- **Registros:** 150 fictícios, de 3 pessoas (Marina, Rafael, Júlia), 1 a 30/10/2026: 125 vivências, 14 escolhas, 11 retornos; os 7 pilares e as 21 partes; as 22 emoções; casos difíceis: texto curto (9), ironia (6), texto neutro (5), pedido de conselho (5), emoções que contradizem o texto (5), instrução escondida no texto (3), risco à vida (3).
- **Kit em Python** (`livre-arbitrio-teste-ia.zip`, entregue na conversa de 18/11/2026): roda o Haiku 5.5 (peso: 150 registros; consistência: 30 registros × 10 repetições) e o Hydrogen (9 dias, 3 resumos, 3 leituras de padrões) em cada nível; retoma de onde parou; tem modo simulado sem custo; gera relatório e CSVs de revisão. Já traz `dados/registros_rotulados.xlsx`.
- **Parâmetros de teste** (não são decisões do produto): descrição até 18 palavras (como no exemplar); análise do dia até 120 palavras; resumo para a terapia até 300 palavras; padrões: 3 a 5 itens de até 30 palavras. No teste, resumos e padrões citam os IDs dos registros, só para conferir invenções.
- **Métricas:** acerto exato e ±1 nível, erro médio, viés ao meio, acerto nos extremos, respostas inválidas, pilares alterados, descrição acima do limite, sinais de conselho/julgamento/previsão/consolo/pergunta (detector heurístico, confirmado na revisão), consistência, IDs inexistentes citados nas análises, custo e tempo.
- **Critérios sugeridos para "passa"** (Eli ajusta): acerto ±1 ≥ 90%; inválidas ≤ 1%; pilares alterados = 0; sinais de violação = 0 após revisão; consistência ≥ 90%.
- Por serem fictícios, os registros podem rodar no nível gratuito da API do Gemini. Em produção, só nível pago (o nível gratuito usa o conteúdo para melhorar produtos do Google).

### Rotulação (18/11/2026, feita pelo Claude a pedido de Eli)

| Item | Resultado |
| --- | --- |
| Método | Leitura dos 150 registros sem consultar a intenção com que foram escritos; depois, comparação com essa intenção (145 registros a tinham). |
| Concordância da leitura com a intenção | 84,8% no nível exato; 100% com até 1 nível de diferença. |
| Divergência principal | 13 registros só pesados com emoção alta, sem crise: resolvida pela convenção de intensidade (nível 2). |
| Níveis finais | 1: 22 · 2: 29 · 3: 29 · 4: 40 · 5: 30 |
| Para Eli revisar | 27 linhas em amarelo: as 22 em que leitura e intenção divergiram, mais as 5 de emoção contraditória (ficaram em 3). |
| Conferência humana | R006, rotulado por Eli antes, recebeu o mesmo nível (5). |

- A concordância acima superestima a confiabilidade: quem escreveu e quem rotulou é o mesmo modelo.
- Rótulos de um modelo Claude podem favorecer o Haiku, que é da mesma família. A revisão de Eli das 27 linhas reduz esse risco.

### Andamento (19/11/2026)

- **Haiku adiado:** Eli decidiu testar só o Gemini por enquanto (18/11/2026). O peso, tarefa central do app, segue sem teste. Alternativa sem custo registrada: rodar o Haiku pelo `claude -p` com a assinatura (resultado próximo, não idêntico, ao da API; custo e tempo medidos não valem para produção).
- **Cota gratuita do Hydrogen: 20 chamadas por dia por projeto** (erro 429 recebido em 19/11/2026). As 45 chamadas das análises levam 3 dias nesse ritmo. A cota zera à meia-noite do horário do Pacífico (5h em Brasília).
- **Feito até 19/11:** análise do dia no low 9/9 e no medium 5/9; high, resumos e padrões ainda não rodaram.
- **Próximo passo:** completar o low (3 resumos e 3 leituras de padrões, 6 chamadas) e revisar os 15 textos. Pela regra do nível mais baixo que passa, se o low passar, medium e high não precisam ser testados.
- **Kit atualizado em 19/11:** mostra cada chamada na tela, para sozinho quando a cota diária acaba ou após 3 falhas seguidas por limite de uso, e sai na hora com Ctrl+C.

## Fontes

- [Claude API — esforço](https://platform.claude.com/docs/en/build-with-claude/effort)
- [Claude API — saídas estruturadas](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)
- [Claude Haiku 5.5 — visão geral](https://platform.claude.com/docs/en/models/haiku-5-5/overview)
- [Gemini 4 — níveis de raciocínio (Google Cloud)](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/start/get-started-with-gemini-4)
- [Gemini API — uso de tokens](https://ai.google.dev/api/generate-content)
- [Artificial Analysis — Haiku 5.5 vs GPT-6 Luna](https://artificialanalysis.ai/models/comparisons/claude-haiku-5-5-high-vs-gpt-6-luna)
- [CodingFleet — Haiku 5.5 vs Luna (AA-Omniscience)](https://codingfleet.com/blog/claude-haiku-5-5-vs-gpt-6-luna/)
- [Artificial Analysis — Gemini 3.5 Flash-Lite](https://artificialanalysis.ai/models/gemini-3-5-flash-lite)
- [OfficeChai — Gemini 4 Hydrogen no índice](https://officechai.com/ai/gemini-4-hydrogen-artificial-analysis-intelligence-index/)
- [Let's Data Science — Hydrogen (alucinação)](https://letsdatascience.com/news/gemini-4-hydrogen-scores-54-on-artificial-analysis-intellige-5ebfa08d)
- [TeamoRouter — Hydrogen GA e níveis](https://teamorouter.com/blogs/gemini-4-hydrogen-api)
- [Task Complexity Matters — raciocínio em sentimento](https://pith.science/paper/2602.24060)
- [Suprmind — Vectara e reasoning tax](https://suprmind.ai/hub?p=2119)
- [CAPITU — instruções em PT-BR](https://arxiv.org/pdf/2603.22576)
- [Escala 0–5 no LLM-as-a-judge](https://arxiv.org/html/2601.03444v1)
- [CAS @ LREC 2026 — valência e intensidade](https://aclanthology.org/2026.cas-1.11.pdf)
- [Maritaca — inferência no Brasil](https://www.maritaca.ai/en/blog/inferencia-no-brasil/)
- [Gemini API — termos (serviços gratuitos)](https://ai.google.dev/gemini-api/terms-archive/terms_09_25_25)
