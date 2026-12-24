# Livre Arbítrio — Ideação da versão para produção

17/11/2026 · Eli (atualizado em 24/11/2026)

## Contexto

- Tudo o que foi feito até 16/11/2026 (o artifact no claude.ai, descrito em "Livre Arbítrio — Documentação do projeto") é um **exemplar/protótipo**, não o produto final. Não existem registros reais para migrar.
- Objetivo: reestruturar o app para ser usado por muitos usuários. Ideação concluída em 17/11/2026; arquitetura da fase 1 aprovada em 20/11/2026 (ver "Livre Arbítrio — Arquitetura da fase 1 (sem login)").
- **Como o trabalho se divide (20/11/2026):** o projeto no claude.ai é para ideação e documentação; o desenvolvimento será feito no Claude Code, no repositório privado que Eli criou em 24/11/2026. O backlog está em "Livre Arbítrio — Backlog da fase 1".
- Regras que não mudam: a IA só classifica e descreve, nunca aconselha; o app não é terapia e não substitui um psicólogo; registros não podem ser editados.

## Versão de validação (decidido em 17/11)

- A primeira versão é **web responsiva** (celular e computador), para validar a ideia com usuários reais e fazer testes de usabilidade. O app de celular (Android e iOS) e a versão de maior escala vêm depois dos feedbacks.
- Entram **todas as funcionalidades definidas neste documento, exceto o ditado por voz**.
- Ordem (19/11): primeiro a versão **sem login**; depois de ela funcionar bem, a versão com conta e verificação de idade.
- Contexto: no produto final, web + Android + iOS; desenvolvimento e manutenção por Eli com o Claude; back-end em Python (FastAPI); modelo de negócio ainda indefinido; arquitetura enxuta, porém escalável, e 100% gratuita na validação (exceto a IA, paga).
- IA: ver o documento "Livre Arbítrio — IA do analista" (modelos em teste e plano de teste).

## Decisões tomadas

### Princípio da nova versão: a pessoa escolhe, a IA só analisa

- A **pessoa escolhe** os pilares (com a parte) e as emoções do registro. A IA não sugere, não altera e não corrige essas escolhas (decidido em 17/11).
- A IA **só analisa**: lê o texto e as escolhas da pessoa para calcular o peso do registro, descrever esse peso e gerar as análises pedidas.
- **Sem pontos de reflexão**: a análise do registro não aponta contrastes, recorrências nem faz perguntas para a pessoa refletir (decidido em 17/11).

### Pilares (passam de 5 para 7)

| Pilar | Partes | Origem |
| --- | --- | --- |
| Relacionamento | Amoroso · Família · Amizades | Mantido do exemplar (confirmado em 17/11) |
| Trabalho | Carreira · Expectativas · Salário | Redefinido por Eli em 17/11 |
| Estudos | Resultados · Carreira · Amigos | Novo pilar (17/11) |
| Financeiro | Contas · Gastos · Ganhos | Novo pilar (17/11) |
| Saúde | Corpo · Mente · Hábitos | Mantido do exemplar (confirmado em 17/11) |
| Lazer | Descanso · Diversão · Viagens | Mantido do exemplar (confirmado em 17/11) |
| Fé | Crenças · Prática · Comunidade | Mantido do exemplar (confirmado em 17/11); pilar renomeado de Religião para Fé e parte Fé renomeada para Crenças por Eli em 28/11 |

- A pessoa escolhe **pilar + parte**, pode marcar **mais de 1 pilar** por registro (sem limite definido) e **ao menos 1 é obrigatório** (decidido em 17/11).
- Cada parte tem um texto de ajuda. Para as partes que se cruzam, o texto de ajuda segue as regras abaixo (aprovadas em 17/11):

| Conflito | Referência para o texto de ajuda |
| --- | --- |
| Carreira (Trabalho) × Carreira (Estudos) | Emprego e atuação profissional → Trabalho. Formação pensando na carreira (curso, faculdade, especialização) → Estudos. |
| Salário (Trabalho) × Ganhos (Financeiro) | Salário como parte da relação de trabalho (aumento, negociação, sentir-se mal pago) → Trabalho. Dinheiro que entra, de qualquer fonte → Financeiro. |
| Amigos (Estudos) × Amizades (Relacionamento) | Amigos de escola ou faculdade, no contexto dos estudos → Estudos. Os demais → Relacionamento. |

### Emoções

- A **pessoa escolhe** as emoções que sentiu, **sem limite** de quantidade, e precisa escolher **ao menos 1** ("neutro" é uma opção válida).
- A lista é **fixa**: a pessoa não cria emoções novas, mas pode descrevê-las no texto do registro.
- Leves: alegria, calma, gratidão, alívio, orgulho, amor, esperança, entusiasmo, satisfação, confiança. Pesadas: tristeza, ansiedade, raiva, medo, cansaço, frustração, culpa, vergonha, solidão, mágoa, insatisfação. Mais "neutro".
- Cada emoção pode ter intensidade (baixa, média, alta), mas a intensidade é **opcional**.

### Registrar e revisar

- **Texto opcional** (20/11): se nada for escrito, o registro mostra "Nenhuma anotação feita no registro".
- **Registro sem texto não chama a IA** (aprovado em 20/11): o peso fica só pela nota das emoções e não gasta o limite diário.
- **Até 5.000 caracteres por registro** (20/11), com contador visível. Ao chegar no limite, o app ajuda a pessoa a continuar em um novo registro.
- **Continuar em um novo registro** (aprovado em 20/11): os pilares e as emoções do primeiro já vêm marcados no novo, e a pessoa pode mudar antes de guardar. O novo registro passa pela mesma revisão.
- A revisão antes de "Guardar para sempre" **não sugere nada**: é só a pessoa conferindo o que escreveu e escolheu, já que o registro não pode ser editado depois.
- **Depois de guardar**, a pessoa vê o **peso** (Leve/Pesado) e uma **descrição neutra curta** do que a IA leu (ex.: "Registro sobre trabalho; o texto descreve uma perda e o peso ficou mais Pesado"). Decidido em 17/11.

### Leve e Pesado

- Leve e Pesado medem o **peso emocional** do registro, não se a escolha foi boa ou ruim. Vale para todo registro (vivência ou escolha).
- **Nota das emoções** (aprovada em 17/11): peso de cada emoção pela intensidade (baixa 1, média 1,5, alta 2; sem intensidade conta como média); "neutro" conta metade para cada lado; % Leve = peso das emoções leves ÷ peso total.
- **Nota da IA**: a IA lê o texto junto com as emoções escolhidas e dá o % Leve. Régua de 5 níveis no documento "Livre Arbítrio — IA do analista".
- **Peso final = 60% nota da IA + 40% nota das emoções** (confirmado em 17/11). As duas notas ficam guardadas separadas em cada registro, para a proporção poder ser ajustada no futuro sem perder dados.
- **Registro sem IA** (sem texto, sem consentimento, IA fora do ar ou limite diário atingido), aprovado em 17/11: o registro é guardado com o peso só pela nota das emoções; quando a IA estiver disponível e houver consentimento, o peso completo é calculado depois (exceto no registro sem texto, que fica sempre só com as emoções). O texto e as escolhas da pessoa nunca mudam, só o peso calculado.
- **Bateria do dia** (calendário): média dos registros do dia.
- **Bateria principal**: média de todos os registros com recência (meia-vida de 30 dias: um registro de 30 dias atrás vale metade de um de hoje), aprovada em 17/11.
- **Baterias dos pilares**: a mesma conta, só com os registros de cada pilar.

### Escolhas com retorno (mantida, confirmado em 17/11)

- A pessoa marca um registro como "É uma escolha" e define um prazo (7 dias, 30 dias ou 3 meses). No prazo, o app pergunta "Como foram suas escolhas?"; a resposta é o retorno, ligado à escolha original, e a IA descreve o que mudou.
- **Lembrete (20/11):** notificação no aparelho quando a pessoa permitir, com a mensagem fixa "Como foram suas escolhas?" (a T1 de 18/12/2026 muda a pergunta só no cartão de retorno do diário; esta mensagem não muda), sem conteúdo do registro; quem não permitir (ou usar o iPhone sem o app na tela inicial) vê o pedido ao abrir o app.
- **Apagar uma escolha apaga o retorno ligado a ela** (17/11; confirmado por Eli em 20/11, junto com a regra "só o registro é apagado").

### Calendário

- Mostra todos os dias do mês com o nível das baterias de cada dia.
- Ao tocar numa data: registros do dia, baterias, emoções predominantes e a intensidade delas, e a opção de gerar análise e resumo do dia.
- A análise do dia é **sob demanda** (gerada só quando a pessoa pede) e fica salva junto do dia. Se já foi gerada, é mostrada sem nova chamada à IA.
- Análise do dia com **no máximo 200 palavras** (19/11), como teto, não como meta.
- A interface deixa claro que, com novos registros no dia, a análise pode mudar.
- Registro novo no dia depois da análise: a análise salva continua aparecendo, com aviso de que há registros novos e botão para gerar outra.

### Apagar registros (20/11, substitui a regra de 17/11)

- **Só o registro é apagado.** Análises do dia, resumos para a terapia e leituras de padrões feitos antes continuam guardados, com o que foi dito naquele registro.
- Exceção: apagar uma escolha apaga também o retorno ligado a ela.
- **Aviso ao apagar** (aprovado em 20/11): se o registro foi usado numa análise, num resumo ou numa leitura de padrões, o app avisa que esses textos continuam guardados (ex.: "Este registro foi usado na análise do dia 18/11 e no resumo de novembro. Eles continuam guardados.") e a pessoa pode apagá-los separadamente. Se for uma escolha com retorno, o aviso também diz que o retorno será apagado.
- Substitui a decisão de 17/11 ("registro do dia apagado: a análise do dia é apagada junto").

### Redesenho do frontend (18/12/2026)

O Eli aprovou, inteira, a proposta de nova versão do frontend e pediu mais transições. Nada muda nas regras do produto: registros não são editados, a IA só classifica e descreve, o app não é terapia, e nenhum conteúdo de registro sai do aparelho. Mudam a navegação, a aparência, o fluxo de registrar e o movimento. O rascunho do registro (F2) fica só na memória do app aberto. Tabelas e protótipo: `desenhos/redesenho/LEIAME.md`.

### Dashboard

- Gráfico das baterias por semana ou mês, com a evolução e o percentual de evolução.
- Mantém Leve e Pesado (não "boas/ruins").
- Usa todos os registros, com filtro para mostrar só as escolhas; **o filtro inclui os retornos** (20/11).
- Percentual de evolução = variação do % Leve médio em relação ao período anterior (ex.: "esta semana 62% Leve, +8 pontos sobre a anterior").

### Registros

- A pessoa pode abrir registros já feitos só para ver (sem alterar) e escolher mantê-los ou apagá-los individualmente.

### Resumo para a terapia e leitura de padrões (20/11)

- **Resumo para a terapia:** a pessoa escolhe um mês do calendário ou um período de até 30 dias. O texto (até 300 palavras) fica salvo; abrir de novo não chama a IA.
- **Leitura de padrões:** olha os últimos 3 meses.

### Limites de uso da IA por aparelho (19/11 e 20/11)

| Uso | Limite |
| --- | --- |
| Registros com IA | 30 por dia |
| Análise do dia | 2 por dia |
| Resumo para a terapia | 1 por dia |
| Leitura de padrões | 1 por semana |

Só conta no limite a chamada que deu certo. Registro sem texto não conta. Passando do limite de registros, o registro é guardado com o peso das emoções.

### Funções do exemplar que seguem (aprovadas em 17/11)

| Função | Observação |
| --- | --- |
| Aviso de apoio (CVV) | Aparece quando o texto indica risco à vida; não interfere na análise. |
| Apagar o diário inteiro | Direito de eliminação (LGPD), junto com o apagar individual. |
| "Meu diário" (estatísticas, linha do tempo, lista por mês) | Fundido com calendário e dashboard numa navegação só. **Parte substituída em 18/12/2026 (N2, RD-00):** a Evolução (dashboard) vira área própria; o diário fica com Lista e Calendário. Ver `desenhos/redesenho/LEIAME.md`. |
| Resumo para a terapia | Texto do período para levar à sessão. |
| Leitura do analista sobre o diário (padrões) | Mantida, sob demanda e sempre descritiva. |
| Mini baterias dos pilares com cadeado | A pessoa decide quais pilares mostrar. **Substituído em 18/12/2026 (P1, RD-00):** interruptor no lugar do cadeado; ligado, mostra Leve e Pesado na linha; continua desligado por padrão. |
| Modo vitrine | Só as baterias, em tela cheia. |
| Ditado por voz | **Fora da versão de validação** (decidido em 17/11). |

### Uso sem conta, idade e responsáveis (decidido por Eli em 19/11)

- O app e o site podem ser usados **sem login**. Criar conta é opcional.
- **Sem conta**, os dados ficam só no aparelho ou no navegador. Ao criar conta, o app pergunta se a pessoa quer levar os registros, e nada sobe sem ela pedir.
- **A IA funciona para quem não tem login**, com os limites acima e consentimento na primeira vez.
- O app **não apaga dados por falta de uso**.
- **Na criação de conta**, há verificação de idade. **Menor de idade** precisa da permissão de um responsável.
- O responsável vê **apenas que o menor tem a conta ativa**, nunca registros nem qualquer conteúdo inserido.
- Motivo (Eli): se os responsáveis lessem os registros, jovens deixariam de registrar ou seriam forçados a escrever, e jovens com pais abusivos ficariam mais expostos.
- O fluxo de menores entra numa etapa posterior, depois da versão sem login.

### Decisões de 24/11/2026 (detalhes da etapa 1a)

Opções desenhadas e recomendadas pelo Claude; escolhas de Eli.

- **Retorno:** os pilares e as emoções já vêm marcados da escolha original, e a pessoa pode mudar antes de guardar, como na continuação.
- **Exportar e importar:** arquivo JSON, com a versão do catálogo. A importação só acrescenta registros com ID novo e nunca substitui um registro guardado, para não virar um jeito de editar.
- **Calendário:** cada dia com registro tem um marcador em duas cores, proporcional ao peso do dia, com nome acessível (ex.: "20 de novembro: Leve 85%, Pesado 15%").
- **Dashboard (Evolução):** compara o período atual com o anterior, como no guia visual; as estatísticas seguem o período e o filtro escolhidos. **Em 18/12/2026 (N2, RD-00):** vira área própria, e os números e a barra passam a contar e andar ao trocar de período.
- **Linha do tempo:** cada registro usa o ícone do primeiro pilar marcado. **Substituído em 18/12/2026 (V2 e T1, RD-00):** a vista se chama "Lista" e mostra o dia na margem, o texto em serifa e um filete com o peso; os ícones e as etiquetas de pilar saem da lista e continuam no registro aberto. **Substituído em parte em 24/12/2026 (Eli, RD-04): o dia vira título acima dos registros e sai da margem, o retorno mostra a ligação com a escolha e o registro 100% de um lado mostra "100% Leve" ou "100% Pesado"; ver `desenhos/redesenho/LEIAME.md`.**
- **Apagar o diário inteiro:** a pessoa digita APAGAR para confirmar.
- **Aviso "não é terapia":** aparece numa tela de boas-vindas no primeiro uso e fica sempre disponível em Privacidade e dados.
- **Tema:** segue o aparelho, e a pessoa pode escolher Automático, Claro ou Escuro em Privacidade e dados (decisão visual de 24/11; ver "Livre Arbítrio — Identidade visual").
- Regras menores que o desenvolvimento segue, salvo objeção de Eli (semana de domingo a sábado, prazo de 3 meses de calendário, % Leve médio do período e outras): seção "Propostas" de "Livre Arbítrio — Backlog da fase 1".

## Arquitetura (decidida em 19/11 e 20/11)

Detalhes em "Livre Arbítrio — Arquitetura da fase 1 (sem login)".

1. **Front-end: Expo** (React Native), publicando só a web na validação e os apps Android e iOS depois, com o mesmo código.
2. **Exportação dos dados (LGPD):** botão no app, para a pessoa baixar tudo sozinha a qualquer momento.
3. **Infraestrutura da validação, 100% gratuita:** Vercel (plano Hobby) + Supabase Free. Cloud Run descartado por Eli.
4. **IA desde o começo da validação**, paga (o nível gratuito do Gemini não pode ser usado com dados reais).

## Em aberto

- Revisão jurídica antes de abrir ao público: menores sem conta usando a IA, verificação de idade, transferência internacional de dados, termos e política de privacidade.
- Decisões da etapa 1b listadas em "Livre Arbítrio — Cobertura do guia visual": botão "Resumo do dia", onde ficam o Resumo e os Padrões, padrões agrupados por pilar e o que acontece com registros pendentes quando a pessoa desliga a leitura pela IA.
