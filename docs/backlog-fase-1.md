# Livre Arbítrio — Backlog da fase 1

24/11/2026 · Eli · montado pelo Claude a partir dos documentos do projeto (atualizado em 27/11/2026: logo com a sigla L.A e pilar e parte por código fixo)

Este backlog cobre a fase 1, sem login: etapa 0 (Fundação), etapa 1a (app sem IA) e etapa 1b (IA e lembretes). As etapas 0 e 1a estão em tarefas; a 1b está em épicos, porque depende do teste da IA. Cada tarefa de código cabe numa sessão do Claude Code e num pull request.

## Como usar com o Claude Code

1. Eli coloca na pasta `docs/` do repositório: os documentos do projeto (este incluído, como `docs/backlog-fase-1.md`), o guia "Design system e telas" em PDF e os arquivos do kit da marca.
2. Na primeira sessão, pedir ao Claude Code:

> Leia `docs/backlog-fase-1.md`. Crie no GitHub os marcos "Etapa 0", "Etapa 1a" e "Etapa 1b" e os rótulos da seção "Rótulos". Para cada tarefa com ID (F0, R, DA, RG, MD, ER, PV, PD, PU, QA, D, C, B, IA e J), crie uma issue com o ID e o título, o texto da tarefa, os critérios de aceite como lista de verificação, o marco e os rótulos. Depois, troque os IDs de "Depende de" pelos números das issues. Não comece nenhuma tarefa ainda.

3. Cada sessão de código trabalha uma issue: lê a issue e os documentos que ela cita, abre um PR e fecha a issue quando Eli aceitar o PR.

**Rótulos:** `etapa-0`, `etapa-1a`, `etapa-1b`, `regras`, `dados`, `front`, `back`, `infra`, `design`, `conteudo`, `decisao`, `qualidade`, `fora-do-codigo`.

**Quem faz:**
- **Claude Code:** tarefas de código, com revisão de Eli em cada PR.
- **Claude, no projeto do claude.ai:** desenho das telas (D) e rascunho dos textos (C), para aprovação de Eli.
- **Eli:** decisões, contas de serviços, aprovação de desenhos, textos e PRs.

## Definição de pronto das tarefas de código

- Critérios de aceite atendidos, com testes automatizados para regras e fluxos principais.
- Lint, tipos e testes passando no CI.
- Acessível: teclado, foco visível, nomes e papéis para leitor de tela, alvo de toque de 44 px, contraste dos tokens oficiais e movimento conforme as regras das baterias.
- Funciona no celular e no computador, nos temas claro e escuro.
- Textos em português do Brasil, iguais aos aprovados.
- Nenhum conteúdo de registro em logs, URLs ou serviços de terceiros.
- Regras do produto respeitadas: o código não tem operação para editar texto, pilares ou emoções de um registro; nenhum texto aconselha, opina ou antecipa; o app não se apresenta como terapia.

## Decisões que este backlog assume

- **Arquitetura (20/11):** Expo com Expo Router, web primeiro como PWA; regras num pacote TypeScript puro; IndexedDB com Dexie no navegador; FastAPI em Vercel Functions; Supabase (São Paulo) só para contadores da IA e lembretes. Ver "Arquitetura da fase 1 (sem login)".
- **Produto (17/11 a 20/11):** documento "Ideação da versão para produção".
- **Identidade (23/11, 24/11 e 27/11):** guia "Design system e telas"; Source Serif 4 e Source Sans 3; paleta do guia como oficial, com o Verde de seleção na opção selecionada; sol para Lazer; onda contínua em todas as baterias (revisto pelo Eli em 01/12; **substituído em parte em 18/12/2026, V5: a onda se move por cerca de 5 s ao abrir o diário e ao guardar, depois para**); tema do aparelho, com escolha Automático, Claro ou Escuro; logo com a bifurcação e a sigla L.A embaixo, ícone com o símbolo isolado e nome do app Livre Arbítrio. Ver "Identidade visual".
- **Etapa 1a (24/11):**
  1. Retorno: os pilares e as emoções já vêm marcados da escolha original, e a pessoa pode mudar.
  2. Exportar e importar: arquivo JSON; a importação só acrescenta registros com ID novo e nunca substitui um registro guardado.
  3. Calendário: marcador em duas cores, proporcional ao peso de cada dia, com nome acessível.
  4. Evolução: compara o período atual com o anterior; as estatísticas seguem o período e o filtro escolhidos.
  5. Linha do tempo: cada registro usa o ícone do primeiro pilar marcado.
  6. Apagar o diário inteiro: a pessoa digita APAGAR para confirmar.
  7. Aviso "não é terapia": numa tela de boas-vindas no primeiro uso e sempre disponível em Privacidade e dados.
  8. Logo em vetor: o Claude redesenha a partir do kit, com a sigla L.A embaixo da bifurcação (decidido por Eli em 27/11).
- **Fora da fase 1 (27/11):** compartilhar registros nas redes sociais e pilares criados pela pessoa. Ver "Versões futuras".

### Propostas que o Claude Code segue, salvo objeção de Eli

| Ponto | Proposta |
| --- | --- |
| Semana na Evolução | Domingo a sábado, como o calendário do guia |
| Prazo de "3 meses" | Três meses de calendário a partir do dia do registro |
| % Leve médio do período | Média do peso final dos registros do período |
| Emoção predominante do dia | A mais marcada no dia, com a intensidade mais marcada para ela |
| Empate em "mais presente" | Vale a mais recente |
| Contagem dos 5.000 caracteres | Caracteres como a pessoa vê (um emoji conta como 1) |
| Percentuais na tela | Leve arredondado para inteiro; Pesado = 100 − Leve |
| Texto da revisão (p. 15 do guia) | "Depois de guardar, o registro pode ser consultado ou apagado, mas não pode ser editado." |
| Registros com texto na 1a | Mostram o peso pelas emoções e ficam marcados para a leitura pela IA quando a 1b chegar e houver consentimento |
| Onde fica o tema escolhido | No `localStorage`, para ser lido antes do primeiro desenho (não é dado sensível); as outras preferências ficam no IndexedDB |
| Ícones | Biblioteca Lucide (licença ISC), no traço de contorno do guia, com o sol para Lazer |
| Fontes | Arquivos oficiais da Adobe, sem modificar, dentro do app; nada carregado do Google Fonts |
| Nome do app e sigla (27/11) | O nome por extenso "Livre Arbítrio" continua nos textos, no título do site e no arquivo exportado; a logo tem nome acessível "Livre Arbítrio"; no manifesto, nome "Livre Arbítrio" e nome curto "L.A" |
| Pilar e parte no registro (27/11) | Guardados por código fixo (ex.: `lazer` e `lazer.descanso`), nunca pelo nome exibido. Segue a decisão de Eli de 27/11: os pilares poderão ser personalizados no futuro, e um pilar alterado ou removido continua nos registros antigos como foi marcado |

## Visão geral

| Etapa | O que entrega | Tarefas |
| --- | --- | --- |
| 0 · Fundação | Repositório, CI, app Expo publicado, tokens, fontes, componentes base, bateria, navegação e PWA | F0-01 a F0-10 |
| 1a · App sem IA | Registrar, Meu diário, escolhas e retornos, pilares, modo vitrine, privacidade e dados, primeiro uso e qualidade; redesenho do frontend (18/12/2026) | R, DA, RG, MD, ER, PV, PD, PU, QA e RD-00 a RD-10 |
| 1b · IA e lembretes | API, leituras pela IA, consentimento, limites e notificações | B-01 a B-10 (épicos) |
| Fora do código | Desenhos, textos, teste da IA e revisão jurídica | D-01 a D-11, C-01 a C-05, IA-01 a IA-05 e J-01 |

## Ordem sugerida

1. **Agora, em paralelo:** F0-01 a F0-03 (Claude Code), D-01 e D-02 (Claude) e C-01 (Claude escreve, Eli aprova).
2. **Fundação:** F0-04 a F0-10.
3. **Regras e dados**, que podem começar logo depois de F0-01: R-01 a R-10 e DA-01 a DA-03.
4. **Telas da 1a**, na ordem do fluxo principal: registrar (RG), Meu diário (MD), pilares e vitrine (PV), escolhas e retornos (ER), privacidade e dados (PD), primeiro uso e estados vazios (PU). Cada tela começa quando o desenho dela estiver aprovado.
5. **Qualidade (QA)** no fim da 1a.
   - **Redesenho do frontend (RD-00 a RD-10), aprovado em 18/12/2026:** substitui, onde diverge, o que as telas acima descrevem. Ordem e dependências na seção "Redesenho do frontend"; tabelas em `desenhos/redesenho/LEIAME.md`.
6. **Etapa 1b** depois do teste da IA (IA-01 a IA-05). A abertura ao público depende da revisão jurídica (J-01). Terminar a 1a antes da 1b; as perguntas da 1b esperam (Eli, 25/12/2026).

## Etapa 0 · Fundação

#### F0-01 · Estrutura do repositório
**Rótulos:** `etapa-0` `infra` · **Quem:** Eli e Claude Code · **Depende de:** —

Pastas da arquitetura: `compartilhado/`, `pacotes/dominio/`, `app/`, `api/`, `prompts/` e `docs/`. Workspaces do npm, TypeScript estrito, ESLint, Prettier, `.editorconfig` e versão do Node fixada. Eli coloca os documentos, o guia e o kit em `docs/`.

Pronto quando:
- [ ] `npm install`, `npm run lint`, `npm run typecheck` e `npm test` funcionam na raiz.
- [ ] O README explica a estrutura, como rodar e onde estão os documentos.
- [ ] `docs/` tem os documentos do projeto, o guia em PDF e o kit da marca.

#### F0-02 · Integração contínua
**Rótulos:** `etapa-0` `infra` · **Quem:** Claude Code · **Depende de:** F0-01

GitHub Actions em cada PR: instalação, lint, tipos, testes e build do site.

Pronto quando:
- [ ] Os PRs mostram as checagens.
- [ ] Um PR com teste quebrado fica vermelho.
- [ ] Se o plano do GitHub permitir regras de branch em repositório privado, o merge exige as checagens; se não permitir, fica combinado não fazer merge com checagem vermelha.

#### F0-03 · App Expo para web
**Rótulos:** `etapa-0` `front` · **Quem:** Claude Code · **Depende de:** F0-01

Expo com TypeScript e Expo Router, publicado como site. Rotas vazias das seis áreas (Meu diário, Escolhas e retornos, Leituras, Pilares, Modo vitrine, Privacidade e dados) e das três abas de Meu diário (Linha do tempo, Calendário, Evolução).

Pronto quando:
- [ ] O site roda localmente e o build estático é gerado.
- [ ] Cada rota mostra o título da área.
- [ ] Testes de componente configurados (jest-expo e Testing Library).

#### F0-04 · Tokens e tema claro e escuro
**Rótulos:** `etapa-0` `front` · **Quem:** Claude Code · **Depende de:** F0-03

Cores dos modos claro e escuro do documento "Identidade visual", escala de espaço (4, 8, 12, 16, 24 e 32 px) e tamanhos de texto do guia. O tema segue o aparelho; a preferência Automático, Claro ou Escuro fica guardada no aparelho e é lida antes do primeiro desenho.

Pronto quando:
- [ ] Nenhum componente usa cor fora dos tokens.
- [ ] Os pares de contraste do documento "Identidade visual" estão cobertos por teste.
- [ ] Ao abrir o app, o tema errado não aparece nem por um instante.
- [ ] Os raios de canto, que o guia não define, são propostos a partir das pranchas e aprovados por Eli no PR.

#### F0-05 · Fontes dentro do app
**Rótulos:** `etapa-0` `front` · **Quem:** Claude Code · **Depende de:** F0-03

Source Serif 4 nos títulos e rótulos (regular, negrito e itálico) e Source Sans 3 nos textos auxiliares, com os arquivos oficiais da Adobe sem modificar e a licença OFL no repositório. Tamanhos ópticos ligados no site.

Pronto quando:
- [ ] Nenhuma requisição a domínios do Google ao abrir o app.
- [ ] As fontes aparecem sem internet depois da primeira visita.
- [ ] Acentos e cedilha conferidos ("Ação, emoção, não é terapia").

#### F0-06 · Componentes base
**Rótulos:** `etapa-0` `front` · **Quem:** Claude Code · **Depende de:** F0-04, F0-05

Botões (principal, secundário, apagar e só ícone com nome acessível), campo de texto com rótulo persistente e contador, seleção segmentada e pílulas com o Verde de seleção e sinal de marcado, interruptor, etiqueta, painel, aviso, diálogo de confirmação e ícones (Lucide, com o sol para Lazer).

Pronto quando:
- [ ] Uma rota de catálogo, só em desenvolvimento, mostra cada componente com seus estados (foco, pressionado, desabilitado) nos dois temas.
- [ ] Nenhuma violação no axe; tudo funciona pelo teclado; alvos de 44 px.

#### F0-07 · Componente da bateria
**Rótulos:** `etapa-0` `front` · **Quem:** Claude Code · **Depende de:** F0-04, D-08 (só o estado sem valor)

Tamanhos grande (cartão principal e modo vitrine), médio (peso do dia) e compacto (faixa do cabeçalho). Onda conforme o documento "Identidade visual": o dobro da largura da bateria, 4,4 s por ciclo no Leve e 5,8 s no Pesado, linha mais escura na crista. Nome e percentual sempre visíveis.

Pronto quando:
- [ ] Em todos os tamanhos e telas, a onda se move continuamente.
- [ ] Com "reduzir movimento" ligado no sistema, nada se move.
- [ ] A onda desliza sem travar nem piscar.
- [ ] O leitor de tela lê "Leve 62%" e "Pesado 38%"; o líquido é decorativo.
- [ ] Testes com relógio simulado cobrem as regras de movimento.

O estado sem valor segue na #123 (F0-07b).

#### F0-08 · Navegação e cabeçalho
**Rótulos:** `etapa-0` `front` · **Quem:** Claude Code · **Depende de:** F0-06, F0-07, D-01, D-05

Menu lateral com as seis áreas no computador (cerca de um quinto da largura), menu recolhido no celular, logo no cabeçalho (bifurcação com a sigla L.A, conforme D-01), faixa compacta das baterias e abas de Meu diário que guardam a posição.

Pronto quando:
- [ ] Segue as pranchas das páginas 11 e 19 do guia, com a logo de D-01.
- [ ] A logo tem nome acessível "Livre Arbítrio".
- [ ] O menu do celular abre e fecha pelo teclado, prende o foco enquanto aberto e fecha com Esc.
- [ ] A passagem entre uma e duas colunas segue o conteúdo, sem quebrar em 320 px de largura.

#### F0-09 · PWA
**Rótulos:** `etapa-0` `infra` · **Quem:** Claude Code · **Depende de:** F0-03, D-01

Manifesto com nome "Livre Arbítrio", nome curto "L.A", cores e ícones com o símbolo da bifurcação (192 px, 512 px e versão adaptável), service worker para o app abrir sem internet e pedido de armazenamento persistente ao navegador.

Pronto quando:
- [ ] O Chrome considera o app instalável.
- [ ] Instalado, o app mostra o símbolo da bifurcação com "L.A" embaixo do ícone.
- [ ] Depois da primeira visita, o app abre sem internet.
- [ ] O resultado do pedido de armazenamento persistente fica guardado nas preferências.

#### F0-10 · Publicação na Vercel
**Rótulos:** `etapa-0` `infra` · **Quem:** Eli (conta e projeto) e Claude Code · **Depende de:** F0-03

Projeto na Vercel ligado ao repositório, com prévia em cada PR e produção na branch principal. Cabeçalhos de segurança, com uma política de conteúdo que bloqueia domínios de terceiros.

Pronto quando:
- [ ] O endereço de produção abre o app.
- [ ] Cada PR ganha um link de prévia.
- [ ] Nenhum script, fonte ou imagem de terceiros carrega.

## Etapa 1a · App sem IA

### Regras (`pacotes/dominio`, TypeScript puro)

#### R-01 · Catálogo versionado
**Rótulos:** `etapa-1a` `regras` · **Quem:** Claude Code · **Depende de:** F0-01, C-01

`compartilhado/catalogo.json` com os 7 pilares e suas 3 partes (com texto de ajuda), as 22 emoções (leves, pesadas e neutro), as intensidades, a régua de 5 níveis, os prazos das escolhas e os limites de IA, com número de versão. Esquema de validação e tipos gerados.

Pronto quando:
- [ ] O catálogo é validado no CI.
- [ ] App e regras leem o mesmo arquivo.
- [ ] Cada registro guarda a versão do catálogo usada.

#### R-02 · Nota das emoções
**Rótulos:** `etapa-1a` `regras` · **Quem:** Claude Code · **Depende de:** R-01

Peso de cada emoção pela intensidade (baixa 1, média 1,5, alta 2; sem intensidade vale média); neutro divide a contribuição entre os dois lados; % Leve = peso das leves ÷ peso total.

Pronto quando:
- [ ] Testes cobrem só leves, só pesadas, só neutro (50%), mistura e intensidades em branco.

#### R-03 · Peso final
**Rótulos:** `etapa-1a` `regras` · **Quem:** Claude Code · **Depende de:** R-02

Peso final = 60% da nota da IA + 40% da nota das emoções; sem leitura pela IA, vale a nota das emoções. Régua: níveis 1 a 5 valem 0, 25, 50, 75 e 100% Leve. As duas notas ficam guardadas separadas.

Pronto quando:
- [ ] Testes cobrem registro com nota da IA, sem nota da IA e sem texto.

#### R-04 · Baterias
**Rótulos:** `etapa-1a` `regras` · **Quem:** Claude Code · **Depende de:** R-03

Principal: média ponderada por recência, com meia-vida de 30 dias. Pilar: a mesma conta, só com os registros do pilar (um registro com dois pilares conta nos dois). Dia: média dos registros do dia. Pesado = 100 − Leve. Sem registros: sem valor.

Pronto quando:
- [ ] Teste confirma que um registro de 30 dias atrás pesa metade de um de hoje.
- [ ] Os percentuais mostrados somam 100.

#### R-05 · Evolução e estatísticas
**Rótulos:** `etapa-1a` `regras` · **Quem:** Claude Code · **Depende de:** R-04

Semana ou mês; % Leve médio do período e diferença em pontos para o período anterior; filtro "só escolhas" com os retornos; estatísticas do período e do filtro: total de registros, total de escolhas, emoção mais presente e pilar mais presente.

Pronto quando:
- [ ] Período anterior sem registros devolve "sem comparação".
- [ ] Testes cobrem semanas que cruzam meses e o filtro com retornos.

#### R-06 · Dados do calendário
**Rótulos:** `etapa-1a` `regras` · **Quem:** Claude Code · **Depende de:** R-04

Por dia, pelo `dia_local`: peso do dia, emoção predominante com a intensidade, registros e marcador proporcional ao peso, com nome acessível (ex.: "20 de novembro: Leve 85%, Pesado 15%").

Pronto quando:
- [ ] Dia sem registros não tem marcador.
- [ ] Um registro continua no dia em que foi feito mesmo depois de trocar o fuso do aparelho.

#### R-07 · Escolhas e retornos
**Rótulos:** `etapa-1a` `regras` · **Quem:** Claude Code · **Depende de:** R-01

Data do retorno pelo prazo (7 dias, 30 dias ou 3 meses); pedido pendente quando a data chega e não há retorno; retorno ligado à escolha; pilares e emoções do retorno começam iguais aos da escolha; apagar a escolha apaga o retorno.

Pronto quando:
- [ ] Testes cobrem os três prazos, fim de mês e ano bissexto.

#### R-08 · Limite de texto e continuação
**Rótulos:** `etapa-1a` `regras` · **Quem:** Claude Code · **Depende de:** R-01

Até 5.000 caracteres; continuação em novo registro com os pilares e as emoções do anterior marcados, ligados por `continuacao_de`.

Pronto quando:
- [ ] Emojis e acentos contam como a pessoa vê.

#### R-09 · Formato de exportação e importação
**Rótulos:** `etapa-1a` `regras` · **Quem:** Claude Code · **Depende de:** R-01

JSON com identificação e versão do formato, versão do catálogo e data; traz registros, pilares, emoções, análises, consentimentos e preferências. A importação valida o arquivo, acrescenta só o que tem ID novo e nunca substitui o que já está guardado.

Pronto quando:
- [ ] Exportar e importar no mesmo aparelho não muda nada (teste).
- [ ] Um arquivo alterado à mão não consegue mudar um registro existente.
- [ ] O resultado informa quantos itens entraram, quantos já existiam e quantos foram recusados.

#### R-10 · Detector do aviso de apoio
**Rótulos:** `etapa-1a` `regras` · **Quem:** Claude Code · **Depende de:** F0-01 (método aprovado por Eli em 30/11; a C-02 continua aberta para o conteúdo final da lista)

Detector no aparelho, conforme `docs/termos-aviso-de-apoio.md`: prepara o texto (parte 2.2 e apêndice), procura os modelos com classes de palavras (partes 2.3 e 4) e aplica as regras de cada modelo (parte 2.4 e apêndice). A lista fica em `compartilhado/apoio-termos.json` (parte 2.6), com as classes, os conjuntos compartilhados e os modelos da parte 5, como rascunho `0.1.0`. Função pura em `pacotes/dominio`: para a tela, devolve só "avisa" ou "não avisa"; nos testes, também os modelos encontrados. Não muda o peso e não grava nada; quando e onde o aviso aparece é da PU-03 e da D-09.

Pronto quando:
- [ ] `compartilhado/apoio-termos.json` tem a versão `0.1.0`, `"revisao_profissional": null`, as listas do apêndice, as classes da parte 4 e os modelos da parte 5 com os mesmos IDs e exemplos, e é validado no CI.
- [ ] Cada exemplo "avisa" de um modelo avisa por aquele modelo, cada "não avisa" não avisa por nenhum, e o CI recusa modelo sem exemplo de cada lado.
- [ ] As frases das partes 6, 7 e 8 dão o resultado indicado.
- [ ] Modelos com `"ativo": false` (CAN) não avisam.
- [ ] Ativar ou desativar uma categoria, mudar a regra de negação de um modelo ou um caso ambíguo é só mudar o JSON, sem mexer no código.
- [ ] Nenhum teste usa frase de pessoa real, e nada do detector aparece em log.
- [ ] O PR informa o tempo para analisar um texto de 5.000 caracteres (sugestão: menos de 50 ms num celular comum).

O teste com os 150 registros do kit da IA (parte 9.2 do documento) entra quando o kit estiver no repositório.

### Dados no aparelho

#### DA-01 · Banco no navegador
**Rótulos:** `etapa-1a` `dados` · **Quem:** Claude Code · **Depende de:** R-01

IndexedDB com Dexie e as tabelas da arquitetura (`registro`, `registro_pilar`, `registro_emocao`, `analise`, `consentimento`, `preferencia`), IDs UUID v7, `dia_local` e migrações versionadas, atrás de uma interface de repositório que também servirá ao expo-sqlite nos apps.

Pronto quando:
- [ ] A interface não tem operação para editar texto, pilares ou emoções.
- [ ] Os testes rodam com IndexedDB simulado.

#### DA-02 · Apagar registros
**Rótulos:** `etapa-1a` `dados` · **Quem:** Claude Code · **Depende de:** DA-01, R-07

Apaga só o registro; numa escolha, apaga também o retorno ligado a ela. O aviso sobre análises e o lembrete no servidor entram na 1b.

Pronto quando:
- [ ] Testes cobrem vivência, escolha com retorno e retorno.

#### DA-03 · Apagar o diário inteiro
**Rótulos:** `etapa-1a` `dados` · **Quem:** Claude Code · **Depende de:** DA-01

Apaga do aparelho registros, análises e consentimentos.

Pronto quando:
- [ ] Depois de apagar, o app abre como no primeiro uso.

### Registrar

#### RG-01 · Seletor de pilar e parte
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** F0-06, R-01, D-02, C-01

Vários pilares, ao menos 1, com o texto de ajuda de cada parte, conforme o desenho D-02.

Pronto quando:
- [ ] Funciona pelo teclado e com leitor de tela.
- [ ] Não deixa seguir sem ao menos um pilar.

#### RG-02 · Seletor de emoções e intensidade
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** F0-06, R-01, D-02

As 22 emoções em leves, pesadas e neutro; várias, ao menos 1; intensidade opcional (baixa, média, alta) para cada uma.

Pronto quando:
- [ ] Funciona pelo teclado e com leitor de tela.
- [ ] Não deixa seguir sem ao menos uma emoção.

#### RG-03 · Tela Novo registro
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** RG-01, RG-02, R-08

Anotação opcional com contador "x / 5.000", pilar e parte, emoções e intensidade, "É uma escolha" com o prazo (7 dias, 30 dias, 3 meses) e "Revisar registro", como na página 15 do guia.

Pronto quando:
- [ ] Ao chegar a 5.000 caracteres, oferece "Continuar em novo registro" (p. 18).
- [ ] Segue o guia no celular e no computador.

#### RG-04 · Revisar registro
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** RG-03

Mostra o texto (ou "Nenhuma anotação feita no registro") e as escolhas, sem sugerir nada; "Voltar ao registro" mantém tudo; "Guardar para sempre" grava.

Pronto quando:
- [ ] Usa o texto corrigido da revisão.
- [ ] Voltar e revisar de novo não perde nada.

#### RG-05 · Guardar e "Registro guardado"
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** RG-04, DA-01, R-03

Grava no aparelho na hora, com a nota das emoções. Mostra "Registro guardado · Salvo neste aparelho", o peso deste registro, a data do retorno quando houver e "Voltar ao diário".

Pronto quando:
- [ ] Funciona sem internet.
- [ ] O registro aparece na linha do tempo e muda as baterias.

#### RG-06 · Continuar em novo registro
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** RG-03, R-08

Abre um novo registro com os pilares e as emoções do anterior marcados, que a pessoa pode mudar, e liga os dois registros.

Pronto quando:
- [ ] O novo registro passa pela mesma revisão.

### Meu diário

#### MD-01 · Cartão principal e linha do tempo
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** F0-07, F0-08, DA-01, R-04, D-01

**Substituído em 18/12/2026 (V1, V2 e T1, RD-04):** as baterias abrem o diário e a vista "Linha do tempo" vira "Lista"; ver `desenhos/redesenho/LEIAME.md`. Cartão "Seu diário em duas baterias" com a ilustração do caderno e as duas baterias; linha do tempo agrupada por dia, do mais recente para o mais antigo, com descrição, horário, tipo, etiquetas e o ícone do primeiro pilar (p. 11 e 19). **Na Lista, desde 24/12/2026 (Eli, RD-04), os registros têm um título por dia acima deles; ver a RD-04.**

Pronto quando:
- [ ] Registro sem texto aparece como "Nenhuma anotação feita no registro".
- [ ] A rolagem continua fluida com 5.000 registros.

#### MD-02 · Registro aberto e apagar
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** MD-01, DA-02, D-03

Abre pela linha do tempo e mostra tudo, sem permitir edição. "Apagar registro" em terracota escura, com confirmação; numa escolha, avisa que o retorno também será apagado.

Pronto quando:
- [ ] Não existe caminho na interface para editar um registro.

#### MD-03 · Calendário e detalhe do dia
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** MD-01, R-06

Grade do mês começando no domingo, setas para trocar o mês, marcador proporcional com nome acessível e detalhe do dia com o peso do dia, a emoção predominante e os registros (p. 12 e 20). A análise do dia entra na 1b.

Pronto quando:
- [ ] No celular, o detalhe vem depois da grade; no computador, os dois ficam lado a lado.

#### MD-04 · Evolução
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** MD-01, R-05

Semana e Mês, "Só escolhas" (com os retornos), "62% Leve nesta semana" com a diferença em pontos, barras comparativas e as quatro estatísticas (p. 13 e 21).

Pronto quando:
- [ ] As estatísticas passam de duas colunas para uma com a fonte ampliada. **Sobre a disposição dos cartões, ver também a RD-05 e a seção "Evolução" de `desenhos/redesenho/LEIAME.md` (tech lead, 24 e 25/12/2026).**
- [ ] O estado sem período anterior segue D-08. **Substituído em parte em 24/12/2026 (tech lead): sem a barra tracejada; ver a RD-05.**

### Escolhas e retornos

#### ER-01 · Pedido "Como foram suas escolhas?"
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** MD-01, R-07

Cartão em Meu diário quando chega a data do retorno, com a escolha original (p. 16). **Em 18/12/2026 (T1, RD-00):** a pergunta do cartão de retorno do diário passa a "Como foi sua escolha de 9 de dezembro?" (RD-04 e RD-06); a mensagem fixa do lembrete da 1b ("Como foram suas escolhas?") não muda.

Pronto quando:
- [ ] O cartão aparece ao abrir o app no dia do prazo ou depois.

#### ER-02 · Responder o retorno
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** ER-01, RG-03, D-04

Escrever o retorno com os pilares e as emoções já marcados da escolha, revisar e guardar, ligado à escolha.

Pronto quando:
- [ ] O retorno aparece ligado à escolha na linha do tempo e no registro aberto.

#### ER-03 · Área Escolhas e retornos
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** ER-02, D-04

Lista de escolhas com retorno pendente e feito, com a ligação entre escolha e retorno. Retorno antes do prazo e prazo vencido conforme o desenho aprovado.

Pronto quando:
- [ ] Segue o desenho D-04 aprovado.

#### ER-04 · Continuar em novo registro a partir do retorno
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** RD-06 (#282) · **Issue:** #297

Decisão do Eli (23/12/2026): ao chegar ao limite de caracteres, o retorno também recomenda "Continuar em novo registro", e o novo registro leva os mesmos pilares, partes e emoções marcados do anterior.

Já vale, pela RG-06: a pessoa pode mudar o que vem marcado, e os dois registros ficam ligados.

Decisão do tech lead (23/12/2026): o novo registro é um registro comum, ligado ao retorno por `continuacao_de`; não é um segundo retorno da escolha. O retorno é guardado antes, pelos passos Marcar e Revisar, como no Novo registro.

Decisão do Eli (24/12/2026): no retorno, ao chegar a 5.000 caracteres, "Continuar em novo registro" aparece sempre, mesmo com um Novo registro já começado. A continuação abre logo, e o rascunho antigo volta depois que ela for guardada ou descartada. Sem texto novo.

Decisão do tech lead (24/12/2026, revisão do PR #303):
- A troca do retorno para o Novo registro não desliza. Nenhum documento pede movimento ali.
- No Novo registro, "Descartar" aparece sempre que há o que descartar: texto, marcação, "É uma escolha" ligada ou ligação a outro registro. O protótipo conta só texto, emoção e pilar, mas não prevê a continuação, e sem o botão esse rascunho não teria como sair. No retorno, segue o protótipo: só com texto.
- O aviso do limite segue a p. 18 do guia, no retorno e no Novo registro. O texto sem serifa vem da V4 do redesenho.

Pronto quando:
- [ ] Em 5.000 caracteres, o retorno mostra o mesmo aviso do Novo registro, com os textos já aprovados e o botão "Continuar em novo registro".
- [ ] O retorno é guardado e a escolha deixa de pedir retorno; depois abre o Novo registro, com o texto vazio e os mesmos pilares, partes e emoções marcados.
- [ ] O registro novo é guardado com `continuacao_de` igual ao id do retorno, e o registro aberto mostra a ligação nos dois.
- [ ] Um rascunho do Novo registro já começado não se perde: volta depois que a continuação for guardada ou descartada.
- [ ] O rascunho fica só em memória, e o da continuação volta ao fechar e reabrir a folha.
- [ ] Teclado, leitor de tela, dois temas, 320, 390 e 1280 px, com a seção "Conferência visual" no PR.

### Pilares e modo vitrine

#### PV-01 · Pilares
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** F0-06, R-04, D-08

**Cadeado substituído em 18/12/2026 (P1, RD-08) por interruptor, desligado por padrão.** Os sete pilares com ícone (Lazer com o sol) e cadeado fechado por padrão; abrir mostra Leve e Pesado do pilar; a escolha fica guardada no aparelho (p. 14).

Pronto quando:
- [ ] Cadeado aberto e fechado têm nome acessível. **Substituído em 18/12/2026 (P1, RD-08): interruptor no lugar do cadeado.**
- [ ] Pilar sem registros segue D-08.

#### PV-02 · Modo vitrine
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** F0-07, F0-08

Só as duas baterias com nome e percentual, em tela cheia quando o navegador permitir, com a onda contínua. **Substituído em 18/12/2026 (V5, RD-08):** a onda se move por cerca de 5 s ao abrir o Modo vitrine, depois para; a alternativa de mantê-la contínua foi descartada.

Pronto quando:
- [ ] Sai pelo teclado (Esc) e por botão.

### Privacidade e dados

#### PD-01 · Tela Privacidade e dados
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** F0-06, D-06

Exportar, importar e instalar ("Neste aparelho"), Aparência (Automático, Claro, Escuro), o aviso de que o app não é terapia e "Apagar o diário inteiro", conforme o desenho D-06. As permissões de IA e de notificações entram na 1b.

Pronto quando:
- [ ] Segue o desenho D-06 aprovado.

#### PD-02 · Exportar
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** PD-01, R-09

Baixa o arquivo JSON com o diário inteiro (ex.: `livre-arbitrio-diario-2026-11-24.json`).

Pronto quando:
- [ ] Funciona no celular e no computador.
- [ ] O arquivo baixado pode ser importado de volta.

#### PD-03 · Importar
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** PD-01, R-09

A pessoa escolhe o arquivo; o app valida, acrescenta e mostra o resultado.

Pronto quando:
- [ ] Arquivo inválido mostra uma mensagem clara e não muda nada.

#### PD-04 · Instalar na tela inicial
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** PD-01, F0-09

No Android e no computador, usa o pedido de instalação do navegador. No iPhone, mostra como instalar pelo menu Compartilhar e explica que instalar ajuda a manter os dados guardados.

Pronto quando:
- [ ] Testado no Chrome do Android, no Safari do iPhone e no Chrome do computador.

#### PD-05 · Apagar o diário inteiro
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** PD-01, DA-03, D-06

Confirmação digitando APAGAR, conforme o desenho D-06.

Pronto quando:
- [ ] Nada é apagado sem a palavra digitada.

### Primeiro uso, estados vazios e aviso de apoio

#### PU-01 · Boas-vindas no primeiro uso
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** F0-06, D-07, C-03

Tela de boas-vindas com o aviso "O Livre Arbítrio não é terapia e não substitui um psicólogo.", que aparece uma vez. O mesmo aviso fica em Privacidade e dados.

Pronto quando:
- [ ] Aparece só no primeiro uso e de novo depois de apagar o diário inteiro.

#### PU-02 · Estados vazios
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** D-08, C-04

Baterias sem registros, pilar sem registros, dia sem registros e Evolução sem período anterior.

Pronto quando:
- [ ] Segue o desenho D-08 aprovado.

#### PU-03 · Aviso de apoio (CVV)
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** R-10, D-09

Mostra "Apoio emocional · CVV · 188 · cvv.org.br" quando o detector encontra um termo da lista, no momento e no lugar definidos em D-09.

Pronto quando:
- [ ] O aviso não muda o peso do registro.

#### PU-04 · Página de rota não encontrada
**Quem:** Claude Code · **Depende de:** D-12, F0-06 · **Issue:** #95

Página `+not-found` do Expo Router no lugar da página padrão do Expo, em inglês. Desenho e textos aprovados pelo Eli em 25/12/2026 (D-12, #94):

- Logo no alto do bloco (96 px de largura), título, frase e botão, em uma coluna centralizada na tela, nos dois sentidos. Fundo do app, sem painel.
- Título (`h1`, serifada, 30 px no celular e 36 px no computador): "Página não encontrada".
- Frase: "Este endereço não existe no Livre Arbítrio."
- Botão principal: "Ir para Meu diário". Quem ainda não passou pelas boas-vindas passa por elas primeiro.
- Sem menu, sem barra inferior, sem baterias e sem mostrar o endereço digitado.
- Temas claro e escuro, com as cores, as fontes, o logo e o componente de botão que o app já tem.

Decisões do tech lead de 25/12/2026 (PR #323):

- O script `build` de `app/package.json` gera `404.html` como cópia de `+not-found.html`, para o build local, o CI e a Vercel darem o mesmo resultado. `404.html` fica fora da lista do service worker em `scripts/gerar-sw.mjs`, com teste. O servidor dos e2e responde como a Vercel: `404.html` com status 404. O `vercel.json` não muda.
- Espaço inseparável entre "Livre" e "Arbítrio". O texto aprovado é o mesmo. Fica para o Eli conferir.
- `/_sitemap` não faz parte do app: desligar pela opção do Expo Router, se existir na versão instalada, para cair na página nova.

Pronto quando:
- [ ] Um endereço que não existe mostra a página aprovada, em português.
- [ ] Há teste de componente para um endereço que não existe.

### Qualidade

#### QA-01 · Testes de ponta a ponta
**Rótulos:** `etapa-1a` `qualidade` · **Quem:** Claude Code · **Depende de:** RG-05, MD-04, ER-02, PD-03

Playwright no site: registrar e ver as baterias mudarem; continuação; escolha e retorno; exportar e importar; apagar registro; apagar o diário inteiro.

Pronto quando:
- [ ] Os testes rodam no CI.

#### QA-02 · Revisão de acessibilidade
**Rótulos:** `etapa-1a` `qualidade` · **Quem:** Claude Code e Eli · **Depende de:** QA-01

axe em todas as telas, teclado, leitor de tela (NVDA e VoiceOver), zoom de 200%, temas claro e escuro e movimento reduzido.

Pronto quando:
- [ ] Os problemas encontrados viram issues ou são corrigidos.

#### QA-03 · Desempenho com muitos registros
**Rótulos:** `etapa-1a` `qualidade` · **Quem:** Claude Code · **Depende de:** MD-04, PD-02

Gerador de registros fictícios, só em desenvolvimento. Com 5.000 registros, medir o tempo de abrir Meu diário, rolar a linha do tempo, calcular as baterias e exportar.

Pronto quando:
- [ ] Os números medidos ficam registrados no PR.

#### QA-04 · Teste de usabilidade da 1a
**Rótulos:** `etapa-1a` `qualidade` `fora-do-codigo` · **Quem:** Eli · **Depende de:** QA-01

Com poucas pessoas e conteúdo fictício, antes de investir na 1b.

Pronto quando:
- [ ] Eli decide se faz o teste; se fizer, os achados viram issues. **Decidido em 25/12/2026 (Eli):** o teste será feito, com as duas versões, sem IA e com IA. Substitui "sugestão, a confirmar".

Esclarecimento do tech lead (26/12/2026, #50): são duas rodadas. A versão sem IA é testada no fim da 1a; a versão com IA, depois da 1b. "Antes de investir na 1b" vale só para a rodada sem IA.

### Redesenho do frontend (18/12/2026)

O Eli aprovou, inteira, a proposta de nova versão do frontend e pediu mais transições (Lista e Calendário; na Evolução, números que contam e barra que anda). Tabelas de mudanças (N1 a N3, V1 a V5, F1, F2, P1, C1 e T1), tabela de movimento (tempos e curvas aprovados pelo Eli em 18/12/2026; os critérios abaixo apontam para ela, sem repetir valores), o que não se move, o que fica igual e o protótipo: `desenhos/redesenho/LEIAME.md`. As tarefas abaixo substituem, onde divergem, o que MD-01 a MD-04, RG, PV e o menu do F0-08 descrevem; essas tarefas ficam como histórico.

Ordem de entrega: 1. RD-01, teste do Reanimated (política de segurança, peso e hidratação); 2. RD-02, tipografia, estados de toque e foco, áreas seguras; 3. RD-03, barra inferior e área Evolução; 4. RD-04 e RD-05, diário e Evolução; 5. RD-06, registro em três passos e rascunho em memória; 6. RD-07, RD-08 e RD-09, guardado, Pilares, Escolhas e as três colunas do computador. A RD-01 corre em paralelo com a RD-00. A RD-10 não depende de nenhuma outra.

Decisão do Eli (18/12/2026): no celular, a faixa compacta das baterias sai de Escolhas e retornos, Leituras e Pilares; as baterias ficam no Diário e no Modo vitrine. No computador, nada muda quanto à faixa. Entra na RD-03.

#### RD-00 · Registrar o redesenho nos documentos
**Rótulos:** `documentation` `etapa-1a` `design` · **Quem:** Claude Code · **Depende de:** nada · **Issue:** #276

Registrar em `docs/` as decisões N1 a N3, V1 a V5, F1, F2, P1, C1 e T1, com a data de 18/12/2026, e guardar o protótipo aprovado no repositório.

Pronto quando:
- [ ] `docs/desenhos/redesenho/` tem o protótipo (abre sozinho, com as fontes e os logos do projeto) e um LEIAME com as tabelas de mudanças e de movimento.
- [ ] `identidade-visual.md`, `cobertura-guia-visual.md`, `ideacao-producao.md`, `arquitetura-fase-1.md` e `backlog-fase-1.md` apontam para as decisões novas onde elas substituem as antigas. O histórico das antigas fica.
- [ ] As tarefas RD estão no backlog, em ordem.
- [ ] Nada além do aprovado é registrado como decisão.

#### RD-01 · Provar o Reanimated na web e no app antes do redesenho
**Rótulos:** `etapa-1a` `front` `infra` `qualidade` · **Quem:** Claude Code · **Depende de:** nada · **Issue:** #277

Teste pequeno, antes de mudar qualquer tela. Dependências: `react-native-reanimated`, `react-native-worklets` e `react-native-gesture-handler`, nas versões que o Expo 58 pede (uso aprovado pelo Eli em 18/12/2026).

Pronto quando:
- [ ] Uma demonstração na rota de catálogo (só desenvolvimento) prova: pressão; folha que sobe; entrada com fade; barra Leve/Pesado que anda; número que conta; valor ligado à rolagem.
- [ ] No build de produção, com a CSP real, nenhum erro de CSP no console e nenhum afrouxamento da política. Se a CSP bloquear algum recurso, o PR diz qual e o que funciona sem ele.
- [ ] HTML estático sem atributo `style` novo e sem erro de hidratação.
- [ ] Peso medido: JavaScript de cada rota antes e depois, bruto e gzip.
- [ ] "Reduzir movimento" é respeitado.
- [ ] Jest e e2e seguem verdes com as bibliotecas.
- [ ] A onda das baterias continua em CSS na web (decisão de 02/12).
- [ ] Tokens de duração e curva ficam num só lugar, em `app/src/ui`.

Se a prova falhar, o PR para com os números e as opções; nenhuma tela muda.

#### RD-02 · Base: duas vozes de fonte, estados de toque e áreas seguras
**Rótulos:** `etapa-1a` `front` `design` · **Quem:** Claude Code · **Depende de:** RD-01 (#277) · **Issue:** #278

V4 e a resposta ao toque. Serifa para títulos e para o que a pessoa escreve; Source Sans 3 para a interface.

Pronto quando:
- [ ] Botões e opções encolhem ao toque; passar o mouse e focar têm estado próprio.
- [ ] Interruptores e emoções mudam cor e posição, no movimento da tabela de movimento do LEIAME.
- [ ] Diálogos entram e saem, no movimento da tabela de movimento do LEIAME.
- [ ] No celular: `viewport-fit=cover`, áreas seguras, sem realce de toque do navegador.
- [ ] V3: emoções marcadas em verde nas leves e na neutra, `#A25B4C` nas pesadas; desmarcadas, todas iguais.
- [ ] Com "reduzir movimento", nada se desloca nem conta: o estado final aparece na hora.
- [ ] Temas claro e escuro, 320, 390 e 1280 px, com a seção "Conferência visual" no PR.
- [ ] Teclado, leitor de tela, alvos de 44 px e axe sem violação nova.
- [ ] `npm run check` e e2e verdes; a CSP continua conferida por `scripts/verificar-dist.mjs`.
- [ ] Setas do teclado trocam a opção nos grupos de escolha única (Semana/Mês, Lista/Calendário, prazo). Acrescentado em 18/12/2026, correções da auditoria autorizadas pelo Eli.

#### RD-03 · Barra inferior no celular e Evolução como área
**Rótulos:** `etapa-1a` `front` `design` · **Quem:** Claude Code · **Depende de:** RD-02 (#278) · **Issue:** #279

N1 e N2. Diário, Evolução, Escolhas e Mais, com Novo registro no centro. Pilares, Leituras, Modo vitrine e Privacidade e dados ficam em Mais. No computador, o menu lateral ganha Evolução.

Pronto quando:
- [ ] A barra aparece abaixo de 960 px e some durante o registro.
- [ ] Evolução tem endereço próprio; o endereço antigo leva ao novo.
- [ ] O diário fica com Lista e Calendário.
- [ ] Ao trocar de área, o conteúdo muda como na tabela de movimento do LEIAME.
- [ ] O foco vai ao título da área, como hoje.
- [ ] Com "reduzir movimento", nada se desloca nem conta: o estado final aparece na hora.
- [ ] Temas claro e escuro, 320, 390 e 1280 px, com a seção "Conferência visual" no PR.
- [ ] Teclado, leitor de tela, alvos de 44 px e axe sem violação nova.
- [ ] `npm run check` e e2e verdes; a CSP continua conferida por `scripts/verificar-dist.mjs`.
- [ ] Abaixo de 960 px, nenhuma área mostra a faixa compacta das baterias (sai de Escolhas e retornos, Leituras e Pilares; as baterias ficam no Diário e no Modo vitrine), e o conteúdo não se desloca ao carregar. No computador, a faixa não muda.

#### RD-04 · Diário: baterias no topo, retorno em uma linha, Lista e Calendário
**Rótulos:** `etapa-1a` `front` `design` · **Quem:** Claude Code · **Depende de:** RD-03 (#279) · **Issue:** #280

N3, V1, V2 e V5.

Pronto quando:
- [ ] As baterias abrem a tela e encolhem para o cabeçalho conforme a rolagem.
- [ ] O pedido de retorno ocupa uma linha com a pergunta, o trecho e Responder.
- [ ] A lista mostra o texto em serifa e o filete com o peso. **O dia na margem foi substituído em 24/12/2026 (Eli) pelo título por dia, abaixo.**
- [ ] Cada dia tem um título acima dos registros, como nas decisões de 11/12 (#30): "Hoje, 20 de novembro", "Ontem, 19 de novembro", "18 de novembro" ou, em outro ano, "18 de novembro de 2025". O dia e o dia da semana saem da margem. Decisão do Eli de 24/12/2026. O título usa o componente que já existe, igual ao título do Calendário, sem a linha embaixo (tech lead, 24/12/2026).
- [ ] Na Lista, o retorno mostra a ligação com a escolha, como pede a ER-02: "Retorno da escolha de 22 de novembro" (texto do D-04), com o ano quando for outro. Decisão do Eli de 24/12/2026. Também no dia do Calendário, acima da anotação (tech lead, 24/12/2026).
- [ ] O registro 100% de um lado mostra "100% Leve" ou "100% Pesado" junto das partes e emoções, para a cor do filete não ser a única pista visível; os demais ficam como estão. Decisão do Eli de 24/12/2026. Também no dia do Calendário (tech lead, 24/12/2026).
- [ ] A anotação na Lista é cortada em 2 linhas, como no protótipo aprovado. Substitui as 3 linhas da #30. Decisão do tech lead de 23/12/2026.
- [ ] O nome do registro na Lista e no dia do Calendário termina com "Leve X%, Pesado Y%", o formato que o Calendário já usa para o dia. Decisão do tech lead de 23/12/2026.
- [ ] Apagar um registro não move a onda: ela se move ao abrir o diário e ao guardar, como diz a V5. Decisão do tech lead de 23/12/2026.
- [ ] Título, margem e textos de apoio em carvão, como nas outras áreas do app e na identidade visual, e não nas medidas do protótipo. Decisão do tech lead de 23/12/2026.
- [ ] "Agora não" marcado antes continua valendo, como no D-04. Decisão do tech lead de 23/12/2026.
- [ ] Ao trocar Lista e Calendário, o conteúdo muda como na tabela de movimento do LEIAME.
- [ ] Ao escolher um dia, os registros dele entram como na tabela de movimento do LEIAME.
- [ ] A onda se move por cerca de 5 s ao abrir o diário e ao guardar, depois para.
- [ ] Com registros, o primeiro aparece na primeira tela em 390 × 844.
- [ ] Nenhuma animação por linha da lista; com 5.000 registros, a rolagem não piora em relação à `dev` (#260).
- [ ] Com "reduzir movimento", nada se desloca nem conta: o estado final aparece na hora.
- [ ] Temas claro e escuro, 320, 390 e 1280 px, com a seção "Conferência visual" no PR.
- [ ] Teclado, leitor de tela, alvos de 44 px e axe sem violação nova. **Exceção aceita pelo Eli em 24/12/2026:** a regra `label-content-name-mismatch` nos registros da Lista e do dia do Calendário, como na #270, por ser falso positivo; vale só para essa regra e esses registros, e outro teste confere que o texto visível está no nome lido.
- [ ] `npm run check` e e2e verdes; a CSP continua conferida por `scripts/verificar-dist.mjs`.
- [ ] O conteúdo não salta ao carregar: com 200 registros e um retorno pendente, o índice de deslocamento (CLS) fica abaixo de 0,1 em 390 e 1280 px. Hoje chega a 0,56. Acrescentado em 18/12/2026, correções da auditoria autorizadas pelo Eli.

#### RD-05 · Evolução: números que contam e barras que andam
**Rótulos:** `etapa-1a` `front` `design` · **Quem:** Claude Code · **Depende de:** RD-03 (#279) · **Issue:** #281

Pedido do Eli em 18/12/2026.

Pronto quando:
- [ ] Ao trocar Semana, Mês ou Só escolhas, os percentuais e as contagens vão do valor antigo ao novo, e a divisa da barra anda para o verde ou para o vermelho, juntos, como na tabela de movimento do LEIAME.
- [ ] Na primeira abertura, a barra e os percentuais partem do meio. **Desde 24/12/2026 (tech lead): a cada entrada na Evolução, e as contagens partem de 0.**
- [ ] Sem mudança de valor, nada se move.
- [ ] Os textos que mudam entram como na tabela de movimento do LEIAME.
- [ ] O leitor de tela lê só o valor final.
- [ ] Período sem registros mostra o texto de hoje, sem barra. Vale também para o período anterior, sem a barra tracejada do D-08 (tech lead, 24/12/2026). As demais decisões dessa data sobre a Evolução estão no `desenhos/redesenho/LEIAME.md`.
- [ ] "Relacionamento" não quebra no meio a 320 px.
- [ ] Com "reduzir movimento", nada se desloca nem conta: o estado final aparece na hora.
- [ ] Temas claro e escuro, 320, 390 e 1280 px, com a seção "Conferência visual" no PR.
- [ ] Teclado, leitor de tela, alvos de 44 px e axe sem violação nova.
- [ ] `npm run check` e e2e verdes; a CSP continua conferida por `scripts/verificar-dist.mjs`.

#### RD-06 · Novo registro em três passos, com rascunho em memória
**Rótulos:** `etapa-1a` `front` `design` · **Quem:** Claude Code · **Depende de:** RD-02 (#278) · **Issue:** #282

F1 e F2. Escrever, Marcar e Revisar, numa folha que sobe do rodapé. Vale também para o retorno.

Pronto quando:
- [ ] O registro mínimo é guardado em até 7 toques.
- [ ] A anotação ocupa a tela; pilares, partes, emoções, intensidade e prazo ficam na própria página, sem Confirmar.
- [ ] Os passos e a folha se movem como na tabela de movimento do LEIAME.
- [ ] O rascunho volta ao fechar e reabrir, e ao usar o "voltar" do navegador. Novo registro e cada retorno têm rascunhos separados.
- [ ] Descartar apaga o rascunho. Apagar o diário ou a escolha também.
- [ ] O rascunho fica só em memória: nada em URL, armazenamento, log ou mensagem de erro.
- [ ] A revisão antes de guardar e o aviso de que não dá para editar continuam.
- [ ] Com "reduzir movimento", nada se desloca nem conta: o estado final aparece na hora.
- [ ] Temas claro e escuro, 320, 390 e 1280 px, com a seção "Conferência visual" no PR.
- [ ] Teclado, leitor de tela, alvos de 44 px e axe sem violação nova.
- [ ] `npm run check` e e2e verdes; a CSP continua conferida por `scripts/verificar-dist.mjs`.
- [ ] As partes abrem no painel abaixo do pilar tocado, com título, instrução, caixas de marcar e ajuda, em 320, 390 e 1280 px, nos dois temas. Desenho aprovado pelo Eli em 18/12/2026: `desenhos/redesenho/partes.html` (versão "Corrigido"), que vale sobre o `index.html` nesse ponto.

#### RD-07 · Registro guardado e o nível que assenta
**Rótulos:** `etapa-1a` `front` `design` · **Quem:** Claude Code · **Depende de:** RD-04 (#280), RD-06 (#282) · **Issue:** #283

Pronto quando:
- [ ] O visto se desenha e a barra de peso se abre, como na tabela de movimento do LEIAME. A barra continua inteiriça (tech lead, 25/12/2026).
- [ ] Na volta ao diário, o nível das baterias vai do valor antigo ao novo, o número conta junto e o registro novo fica marcado, como na linha "Volta ao diário" da tabela de movimento do LEIAME. Quando e em que ordem se move: ver `desenhos/redesenho/LEIAME.md`, "Registro guardado, volta ao diário e apagar" (tech lead, 25/12/2026).
- [ ] Ao apagar um registro, o nível e o número também assentam. Sem espera e sem mover a onda (tech lead, 25/12/2026).
- [ ] O leitor de tela ouve só o resultado final.
- [ ] Com "reduzir movimento", nada se desloca nem conta: o estado final aparece na hora.
- [ ] Temas claro e escuro, 320, 390 e 1280 px, com a seção "Conferência visual" no PR.
- [ ] Teclado, leitor de tela, alvos de 44 px e axe sem violação nova.
- [ ] `npm run check` e e2e verdes; a CSP continua conferida por `scripts/verificar-dist.mjs`.

#### RD-08 · Pilares com interruptor, Escolhas ligadas ao retorno e Modo vitrine
**Rótulos:** `etapa-1a` `front` `design` · **Quem:** Claude Code · **Depende de:** RD-03 (#279) · **Issue:** #284

P1 e as telas restantes do protótipo.

Pronto quando:
- [ ] Pilares: interruptor no lugar do cadeado; ligado, mostra Leve e Pesado na linha. Continua desligado por padrão. Só o interruptor alterna; ver `desenhos/redesenho/LEIAME.md` (tech lead, 24/12/2026).
- [ ] Escolhas e retornos: escolha e retorno ligados por uma linha, com as seções e os textos de hoje.
- [ ] Modo vitrine: as duas baterias cabem inteiras a 320 px.
- [ ] A onda se move por cerca de 5 s ao abrir o Modo vitrine, depois para.
- [ ] Com "reduzir movimento", nada se desloca nem conta: o estado final aparece na hora.
- [ ] Temas claro e escuro, 320, 390 e 1280 px, com a seção "Conferência visual" no PR.
- [ ] Teclado, leitor de tela, alvos de 44 px e axe sem violação nova.
- [ ] `npm run check` e e2e verdes; a CSP continua conferida por `scripts/verificar-dist.mjs`.
- [ ] Escolhas e retornos só desenha o que está perto da tela, como a Linha do tempo. Com 5.000 registros, hoje são 31.586 elementos na página. Acrescentado em 18/12/2026, correções da auditoria autorizadas pelo Eli. Com uma lista só (tech lead, 24/12/2026); ver `desenhos/D-04/LEIAME.md`.

#### RD-09 · Computador: lista e registro lado a lado
**Rótulos:** `etapa-1a` `front` `design` · **Quem:** Claude Code · **Depende de:** RD-04 (#280) · **Issue:** #285

C1.

Pronto quando:
- [ ] A partir de 1.200 px, Meu diário tem menu, lista e registro em três colunas. Vale na Lista; as demais decisões de 25/12/2026 (tech lead) estão em `desenhos/redesenho/LEIAME.md`, "Lista e registro lado a lado".
- [ ] Ao escolher um registro, ele entra como na tabela de movimento do LEIAME; a lista mantém a posição e o foco. **Substituído em parte em 25/12/2026 (tech lead): ao lado, fade e 12 px em 250 ms, como diz a #285; a tabela só trata do registro em tela própria.**
- [ ] O endereço do registro abre direto, e o "voltar" do navegador funciona.
- [ ] Entre 960 e 1.199 px, o registro abre em tela própria. Abaixo de 1.200 px, entra como na linha "Abrir um registro, Pilares e Modo vitrine" da tabela (tech lead, 25/12/2026).
- [ ] Com "reduzir movimento", nada se desloca nem conta: o estado final aparece na hora.
- [ ] Temas claro e escuro, 320, 390 e 1280 px, com a seção "Conferência visual" no PR.
- [ ] Teclado, leitor de tela, alvos de 44 px e axe sem violação nova.
- [ ] `npm run check` e e2e verdes; a CSP continua conferida por `scripts/verificar-dist.mjs`.

#### RD-10 · Correções da auditoria que não mudam o visual
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Depende de:** nada · **Issue:** #288

Correções da auditoria de 18/12/2026 que não mudam o visual aprovado. Autorizadas pelo Eli em 18/12/2026 ("pode corrigir").

Pronto quando:
- [ ] O app publicado contém só os ícones da Lucide que usa. Hoje leva 2.152 módulos (2,29 MB brutos, cerca de 235 KB em gzip) e usa 38. Os ícones continuam idênticos.
- [ ] O cache offline não guarda arquivos que a pessoa nunca usa: o catálogo de desenvolvimento e as imagens internas do expo-router. As licenças OFL continuam publicadas. O app abre e funciona offline depois da primeira visita.
- [ ] A fonte principal (Source Serif 4 romana) é pré-carregada e baixada uma só vez.
- [ ] A cor da barra do navegador (`theme-color`) acompanha o tema escolhido no app, e não só o do aparelho.
- [ ] O foco do teclado mostra um só anel, o do sistema. Hoje `outlineWidth: 0` não apaga o do navegador em 8 pontos: `campo-de-texto`, `titulo-da-area`, `lista-de-selecao`, `tela-boas-vindas`, `pedido-do-retorno`, `registro-aberto/blocos`, `tela-do-modo-vitrine` e `tela-instalar`. Nenhum controle fica sem foco visível.
- [ ] O PR traz o peso antes e depois, em bruto e gzip.
- [ ] Capturas iguais às da `dev`, com a seção "Conferência visual" no PR.
- [ ] `npm run check` e e2e verdes; a CSP continua conferida por `scripts/verificar-dist.mjs`.

Fora do escopo: qualquer mudança visível, texto novo e as telas do redesenho.

### Tarefas e correções de 25 e 26/12/2026

Estado em 26/12/2026: VF-23, VF-24 e VF-25 abertas; as demais fechadas.

Decisões do Eli (25/12/2026, #187): proteger `dev` e `main` no GitHub; publicar a `dev` na `main` depois da conferência dele.

#### F0-09c · Versão nova entra ao abrir ou recarregar o app
**Rótulos:** `etapa-1a` `dados` `infra` · **Quem:** Claude Code · **Depende de:** F0-09 · **Issue:** #312

Decisão do Eli (25/12/2026): a versão nova entra sozinha ao abrir ou recarregar, sem interromper um registro em andamento. Sem aviso nem texto novo. Substitui "o worker novo espera (sem skipWaiting)" da F0-09.

Pronto quando:
- [ ] Com uma versão nova já baixada, abrir ou recarregar o app mostra a versão nova, sem fechar as abas.
- [ ] Uma versão que termina de baixar com o app em uso não recarrega a tela: entra na próxima abertura ou recarga.
- [ ] Outra aba aberta, com um registro em andamento, não recarrega, não perde o rascunho e continua abrindo as telas que ainda não tinha carregado.
- [ ] Não há recarga em laço, inclusive quando a ativação falha ou demora.
- [ ] O app continua abrindo sem internet, e a atualização nunca toca no IndexedDB.
- [ ] Testes do script e do registro, e um e2e com duas versões do build.
- [ ] Comentários de `scripts/gerar-sw.mjs` e de `registrar-service-worker.ts` e a seção "Service worker (PWA)" de `arquitetura-fase-1.md` atualizados.

#### DEP-01 · Dependências com falhas de segurança conhecidas
**Rótulos:** `etapa-1a` `infra` `qualidade` · **Quem:** Claude Code · **Issue:** #313

Decisão do Eli (25/12/2026): abrir a tarefa. Em 25/12/2026, `npm audit` aponta 31 falhas: 1 crítica (`cross-spawn`, no Windows), 7 altas e 23 moderadas. Algumas não têm correção publicada (`css-what`, `css-select`, `domutils`, por `react-native-svg`).

Pronto quando:
- [ ] Cada falha alta ou crítica está classificada: entra no app publicado, ou só em build e testes.
- [ ] As que têm correção compatível estão corrigidas, sem `npm audit fix --force` e sem rebaixar o Jest ou o Expo.
- [ ] As que ficam estão listadas no PR, com o motivo e o que falta para corrigir.
- [ ] Nenhuma dependência direta nova; `npm run check`, build e e2e verdes.

#### RG-07 · Rascunho perdido em falha de gravação e registro apagado em outra aba
**Rótulos:** `bug` `etapa-1a` `front` · **Quem:** Claude Code · **Issue:** #314

Defeitos anotados nos vereditos do #303 e do #308. Decisão do Eli (25/12/2026): corrigir.

Decisões do tech lead de 25/12/2026 (PR #320):

- Retorno de uma escolha apagada em outra aba continua recusado: `ideacao-producao.md` diz que apagar a escolha apaga o retorno, e um retorno não existe sem a escolha. Guardar sem a ligação vale só para a continuação.
- Cada escolha aceita um retorno só. Com dois textos escritos para o retorno da mesma escolha, se um é guardado, o outro não tem onde ficar. Aceito como limite; fica para o Eli conferir.
- Origem apagada entre a conferência e a gravação: aceito. O resultado é o mesmo de apagar a origem logo depois de guardar.

Pronto quando:
- [ ] Se a gravação falha, nada do que a pessoa escreveu se perde: nem ao reabrir a folha e escrever no meio da gravação, nem com duas gravações simultâneas que falham.
- [ ] Rascunho ligado a um registro que foi apagado em outra aba não grava uma ligação sem destino.
- [ ] "Registro guardado" com o registro apagado em outra aba: não precisa voltar ao diário (Eli, 25/12/2026), e a tela aberta não precisa mudar (tech lead, #314). Quem acessa depois, pelo diário, pelo "voltar" ou recarregando, não encontra o registro apagado (Eli, 25/12/2026).
- [ ] Cada caso tem um teste que falha sem a correção.
- [ ] Nenhum texto de interface novo.

#### VF-23 · Foco do teclado que se perde em algumas telas
**Rótulos:** `bug` `accessibility` `etapa-1a` `front` · **Quem:** Claude Code · **Issue:** #315

Defeitos anotados nos vereditos do #303, #306, #308 e #310. Decisão do Eli (25/12/2026): corrigir.

Pronto quando:
- [ ] Fechar com Esc o Novo registro aberto a partir do retorno devolve o foco a um lugar útil, e não ao corpo da página (WCAG 2.4.3).
- [ ] Se o controle focado some porque outra aba mudou o registro (por exemplo, retorno respondido), o foco não cai no `body`.
- [ ] Na lista do diário, segurar Tab não tira o foco da lista antes da hora (relato: sai depois de 19 paradas).
- [ ] Um registro que chega na lista não recebe o foco enquanto está invisível.
- [ ] No registro ao lado da lista, tipo e data não são anunciados duas vezes (título com foco dentro da área `aria-live`).
- [ ] Depois de "Começar", nas boas-vindas, o foco vai ao título de Meu diário, e não fica no `body` (PR #323; incluído pelo tech lead).
- [ ] Alt com clique no registro já aberto também fica com o navegador, com testes para Shift e Cmd (`app/src/telas/diario/registro-na-linha.tsx`, veredito do #324; incluído pelo tech lead).
- [ ] Cada caso tem um teste; axe sem violação nova.

#### VF-24 · Pequenos defeitos de tela: "100%" quebrado, "Começar" que desce e tablet girado
**Rótulos:** `bug` `etapa-1a` `front` · **Quem:** Claude Code · **Issue:** #316

Defeitos anotados nos vereditos do #300 e do #305 e na #187. Decisão do Eli (25/12/2026): corrigir.

Pronto quando:
- [ ] Em 320 px, "100%" e "Leve" ou "Pesado" ficam na mesma linha.
- [ ] Nas boas-vindas depois de apagar o diário, "Começar" não se desloca quando o aviso aparece (hoje desce 48 px, cerca de 200 ms depois).
- [ ] Girar um tablet que cruza 960 px mantém o período escolhido na Evolução e não repete o movimento de entrada.
- [ ] `scripts/capturas.mjs` fotografa um dia do Calendário com registros e a Evolução em Mês.
- [ ] Seção "Conferência visual" no PR; nenhum texto novo.

#### BUG-02 · Endereço de um registro no passo de outro no histórico
**Rótulos:** `bug` `etapa-1a` `front` · **Quem:** Claude Code · **Issue:** #317

Veredito do #310: no computador, tocar no registro já aberto e voltar milésimos de segundo depois deixou o endereço de um registro no passo de outro (visto uma vez no CI e uma localmente). Causa provável, não provada: o `expo-router` regrava o endereço em fila. Não há perda de dados. Decisão do Eli (25/12/2026): corrigir.

Decisão do tech lead de 25/12/2026 (PR #324): tocar no registro cujo endereço já está aberto não navega.

Limite aceito (tech lead, 25/12/2026): com outro registro, ou com dois tocados em seguida, um "voltar" no intervalo de milésimos em que a página está presa ainda pode deixar o endereço no passo errado. Vale também para o primeiro registro que aparece ao lado em `/meu-diario` sem escolha, porque o toque nele navega. Outros toques que navegam, como menu e cartão ligado, usam a mesma fila e não foram testados. A causa está na fila de navegação do `expo-router`; fica para rever numa atualização dele.

Pronto quando:
- [ ] A causa está reproduzida ou o PR/relatório explica o que foi tentado.
- [ ] Tocar no registro já aberto não regrava o histórico, e o "voltar" leva ao passo certo.
- [ ] O e2e volta a cobrir essa sequência.

#### QA-05 · Teste de ponta a ponta que às vezes trava
**Rótulos:** `etapa-1a` `front` `qualidade` · **Quem:** Claude Code · **Issue:** #318

O e2e às vezes trava porque o navegador para de desenhar por alguns segundos: no clique em "Lazer" e em `continuar-do-retorno.spec.mjs:255`. Decisão do Eli (25/12/2026): corrigir.

Decisão do tech lead de 26/12/2026: o PR #325 fecha a issue.

- `continuar-do-retorno.spec.mjs:255`: causa encontrada, no teste, e corrigida.
- Clique em "Lazer": causa não encontrada. Só aconteceu na máquina local, 4 vezes em 3.697 execuções; no CI, nenhuma em 9.496. Não segura nada. Se aparecer no CI, reabrir com o trace interno do Chromium gravado no momento da parada.

Pronto quando:
- [ ] A causa está identificada, com evidência: app, teste ou máquina.
- [ ] Se for do app, corrigida no app; se for do teste ou da máquina, corrigida sem esconder falha real (nada de só aumentar o tempo ou repetir o teste).
- [ ] Os dois testes passam em repetição (por exemplo, 30 vezes) no CI ou em ambiente equivalente.

#### VF-25 · Aviso de "apagado" em pop-up que some sozinho
**Rótulos:** `etapa-1a` `front` · **Quem:** Claude Code · **Issue:** #321

Hoje o aviso "Registro apagado." fica no topo da tela, e quem apagou um registro longe do topo não o vê. Decisão do Eli (25/12/2026): o aviso pode ser um pop-up, que aparece por alguns segundos e some.

Os detalhes que o Eli não definiu (tempo exato, lugar e aparência) são propostos no PR, com os tokens que já existem, e ficam para ele conferir na tela.

Pronto quando:
- [ ] Depois de apagar, o aviso aparece à vista em qualquer posição da lista, no diário e em Escolhas e retornos, e some sozinho depois de alguns segundos. Ele substitui o aviso do topo.
- [ ] Os textos são os de hoje; nenhum texto novo.
- [ ] O aviso não cobre a barra inferior nem "Novo registro", não desloca a tela e não tira o foco de onde está.
- [ ] O leitor de tela anuncia o aviso uma vez.
- [ ] O tempo não corre enquanto o ponteiro ou o foco está no aviso.
- [ ] Com "reduzir movimento", aparece e some sem deslocamento.
- [ ] Temas claro e escuro, 320, 390 e 1280 px, com a seção "Conferência visual" no PR; axe sem violação nova.

#### QA-06 · Job de e2e perto do limite de 15 minutos no CI
**Rótulos:** `etapa-1a` `infra` `qualidade` · **Quem:** Claude Code · **Issue:** #326

O job `e2e` levou 13m19s na run do PR #325, com limite de 15 min. Na run 51633044634, `playwright install` demorou 11 min e o job foi cancelado por tempo. `ci`, `api` e `e2e` são obrigatórios para o merge na `dev` e na `main`.

Pronto quando:
- [ ] O job tem folga clara em relação ao limite, com a medida antes e depois.
- [ ] Uma instalação lenta do navegador não derruba o job, por exemplo com o navegador em cache.
- [ ] Os nomes `ci`, `api` e `e2e` continuam sendo os das verificações obrigatórias, e uma falha em qualquer parte do e2e reprova `e2e`.
- [ ] Nenhum teste sai, e nada de repetição automática para esconder falha.

## Desenho e textos (no projeto do claude.ai)

Rótulos: `design` ou `conteudo`, mais `fora-do-codigo` e o rótulo da etapa.

| ID | O que | Quem | Bloqueia |
| --- | --- | --- | --- |
| D-01 | Logo em vetor com a bifurcação e a sigla L.A embaixo (27/11), com versão para o modo escuro e o encaixe no cabeçalho do celular, no menu lateral e na faixa das baterias; símbolo isolado e ilustração do caderno em vetor; ícones do app com o símbolo (192 px, 512 px e adaptável) | Claude desenha; Eli aprova | F0-08, F0-09, MD-01 |
| D-02 | Seletores do registro: pilar e parte, emoções e intensidade (em 18/12/2026, F1: passam para a página do passo Marcar, sem Confirmar; RD-06; seleção das partes: `desenhos/redesenho/partes.html`) | Claude desenha; Eli aprova | RG-01, RG-02 |
| D-03 | Registro aberto, com apagar | Claude desenha; Eli aprova | MD-02 |
| D-04 | Escolhas e retornos: área, responder o retorno, retorno antes do prazo e prazo vencido | Claude desenha; Eli aprova | ER-02, ER-03 |
| D-05 | Menu aberto no celular (em 18/12/2026, N1: barra inferior e Mais; RD-03) | Claude desenha; Eli aprova | F0-08 |
| D-06 | Privacidade e dados por dentro: exportar, importar, instalar, Aparência, aviso de que não é terapia e apagar o diário com APAGAR | Claude desenha; Eli aprova | PD-01, PD-05 |
| D-07 | Boas-vindas do primeiro uso | Claude desenha; Eli aprova | PU-01 |
| D-08 | Estados vazios: baterias, pilar, dia e Evolução | Claude desenha; Eli aprova | F0-07, MD-04, PV-01, PU-02 |
| D-09 | Aviso de apoio (CVV): quando e onde aparece | Claude desenha; Eli aprova | PU-03 |
| D-10 | Leituras: área, gerar resumo com intervalo, apagar leituras e limite atingido | Claude desenha; Eli aprova | B-08 |
| D-11 | Notificações: pedido de permissão e recusa | Claude desenha; Eli aprova | B-09 |
| D-12 | Página de rota não encontrada: desenho e texto (aprovados pelo Eli em 25/12/2026) | Claude desenha; Eli aprova | PU-04 |
| C-01 | Textos de ajuda das 21 partes (faltam 20), seguindo as regras de conflito da Ideação | Claude escreve; Eli aprova | R-01, RG-01 |
| C-02 | Lista de termos do aviso de apoio; vale a revisão de um profissional de saúde mental. Rascunho v2 em `docs/termos-aviso-de-apoio.md`; método e arquivo aprovados em 30/11 | Claude rascunha; Eli aprova | Versão `1.0.0` da lista da R-10 |
| C-03 | Texto das boas-vindas | Claude escreve; Eli aprova | PU-01 |
| C-04 | Textos dos estados vazios e das mensagens de exportar, importar e apagar | Claude escreve; Eli aprova | PU-02, PD-02, PD-03, PD-05 |
| C-05 | Termos de uso e política de privacidade | Advogado, a partir de J-01 | Abertura ao público, B-06 |

## Etapa 1b · IA e lembretes (épicos)

Começa depois do teste da IA. Cada épico vira tarefas quando a 1a estiver perto do fim.

| ID | Épico | Depende de |
| --- | --- | --- |
| B-01 | API FastAPI na Vercel: estrutura, tempo limite de 240 s, nenhum corpo de requisição em log, identificador da instalação, limites por instalação e por IP, teto de gasto diário e contadores no Supabase (São Paulo) | F0-10 |
| B-02 | Provedores de IA configuráveis (Haiku e Gemini), saída em JSON validada, detector de conselho e prompts versionados em `prompts/` | IA-05 |
| B-03 | `/v1/peso` (nível 1 a 5, descrição neutra e sinal de apoio) e `/v1/retorno` | B-01, B-02 |
| B-04 | `/v1/analise-dia`, `/v1/resumo` e `/v1/padroes` | B-01, B-02 e as decisões da 1b |
| B-05 | Lembretes: `/v1/lembretes`, notificação web push, tarefa diária e lembrete apagado junto com a escolha | B-01 |
| B-06 | Consentimento (p. 17 do guia): texto versionado, "Permitir leitura" e "Usar só as emoções", e como desligar depois | B-03, C-05 |
| B-07 | Fila de leitura no aparelho: pendente, ok e falha, nova tentativa, limites diários e os estados da p. 18; leitura dos registros feitos na 1a | B-03, B-06 |
| B-08 | Leituras no app: análise do dia no calendário, área Leituras, resumo com intervalo, padrões, apagar leituras e o aviso ao apagar um registro usado em análises | B-04, D-10 |
| B-09 | Notificações no app: pedido de permissão, recusa e iPhone com o app na tela inicial | B-05, D-11 |
| B-10 | Permissões em Privacidade e dados: leitura pela IA e notificações | B-06, B-09 |

Decisões da 1b ainda abertas (ver "Cobertura do guia visual"): o botão "Resumo do dia"; onde ficam o Resumo e os Padrões; padrões agrupados por pilar; o que acontece com registros pendentes quando a pessoa desliga a leitura pela IA.

## Trilhas fora do código

| ID | O que | Quem | Bloqueia |
| --- | --- | --- | --- |
| IA-01 | Revisar as 27 linhas amarelas da planilha de rotulagem e confirmar a convenção de intensidade | Eli | IA-02 |
| IA-02 | Rodar o teste do Haiku (o peso é a tarefa central do app e ainda não foi testado) | Eli, com o kit de teste | IA-05 |
| IA-03 | Terminar o nível low do Gemini: os 3 resumos agora; as 3 leituras de padrões depois de decidir o formato por pilar | Eli | IA-05 |
| IA-04 | Se os padrões ficarem por pilar, ajustar o prompt e testar de novo | Claude e Eli | IA-05 |
| IA-05 | Fechar a versão 1 dos prompts, com o modelo e o nível de raciocínio de cada tarefa | Claude e Eli | B-02 |
| J-01 | Revisão jurídica: primeiro contato com um advogado de LGPD e dados de saúde. O Claude prepara o resumo dos pontos: menores sem conta usando a IA, verificação de idade, transferência internacional de dados, consentimento, termos e política, ECA Digital, se apagar e registrar de novo basta para o direito de correção, já que registros não podem ser editados, e a pesquisa da marca e da sigla L.A no INPI (27/11) | Eli; Claude prepara o resumo | C-05 e a abertura ao público |

## Pendências fora deste backlog

- Respiro de 2 px entre Leve e Pesado na barra da Evolução (sugestão do Claude, sem aprovação).
- Como medir a validação: se houver números de uso, entram consentimento e mudanças na arquitetura.
- Compartilhamento nas redes sociais e pilares criados pela pessoa: versões futuras (ver "Versões futuras").
