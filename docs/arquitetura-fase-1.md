# Livre Arbítrio — Arquitetura da fase 1 (sem login)

19/11/2026 · Eli · **aprovada por Eli em 20/11/2026** (atualizada em 20/11/2026)

A fase 1 é o app **sem conta**: os registros ficam só no aparelho da pessoa. O servidor existe para a IA (sem guardar conteúdo) e para os lembretes das escolhas (guarda só o endereço de notificação do aparelho e a data). Conta, sincronização, verificação de idade e responsáveis ficam para a fase 2, sem mudar o que for construído aqui.

O desenvolvimento será feito no Claude Code, num repositório que Eli criará ao iniciar. Este documento é a referência de arquitetura para esse trabalho.

## Decisões de Eli que esta arquitetura segue

19/11/2026:

- Uso sem login; os dados de quem não tem conta ficam no aparelho ou no navegador. Ao criar conta (fase 2), o app pergunta se a pessoa quer levar os registros, e nada sobe sem ela pedir.
- A IA funciona para quem não tem login.
- Menores (fase 2): precisam da permissão de um responsável; o responsável só vê que a conta está ativa, nunca registros nem conteúdo.
- Expo (web na validação; Android e iOS depois), FastAPI, Vercel (Hobby) + Supabase (Free), IA paga desde o início.
- Ordem: primeiro a versão sem login funcionando bem; depois login e verificação de idade.
- O app **não apaga dados por falta de uso**. (O Safari pode apagar dados de sites por conta própria; ver "Por que cada escolha".)
- Análise do dia: **no máximo 200 palavras**, como teto, não como meta.

20/11/2026:

- **Registro: até 5.000 caracteres**, com contador visível. Ao chegar no limite, o app ajuda a pessoa a continuar em um novo registro, com os pilares e as emoções do primeiro já marcados (a pessoa pode mudar antes de guardar).
- **Texto opcional:** sem texto, o registro mostra "Nenhuma anotação feita no registro" e **não chama a IA**: o peso fica só pelas emoções e não gasta o limite.
- **Apagar:** só o registro é apagado; análises, resumos e leituras de padrões feitos antes continuam guardados. Apagar uma escolha apaga o retorno ligado a ela. Ao apagar um registro usado em análises, o app avisa que esses textos continuam guardados e permite apagá-los separadamente.
- **Filtro "só escolhas" do dashboard** inclui os retornos.
- **Resumo para a terapia:** a pessoa escolhe um mês do calendário ou um período de até 30 dias.
- **Limites diários de IA por aparelho:** 30 registros com IA, 2 análises do dia, 1 resumo para a terapia; leitura de padrões 1 por semana, olhando os últimos 3 meses. Só conta no limite a chamada que deu certo.
- **Lembretes das escolhas sempre que possível:** notificação no aparelho (web push) quando a pessoa permitir; quem não permitir vê o lembrete ao abrir o app. O servidor pode guardar o endereço de notificação do aparelho e a data do lembrete, sem conteúdo.

## Visão geral

| Peça | Tecnologia | Papel na fase 1 | Custo |
| --- | --- | --- | --- |
| App | Expo (React Native + TypeScript, Expo Router), publicado como site (PWA) | Todas as telas: registros, baterias, calendário, dashboard, exportação | Grátis (Vercel Hobby) |
| Regras do app | Pacote TypeScript puro, sem depender do Expo | Notas, peso final, baterias, validação, limites; testado à parte | — |
| Dados da pessoa | IndexedDB no navegador (biblioteca Dexie); SQLite (expo-sqlite) nos apps, depois | Guarda registros, análises e preferências **só no aparelho** | Grátis |
| API | FastAPI (Python) em Vercel Functions | IA (recebe, chama a IA, devolve e esquece) e lembretes | Grátis (Vercel Hobby) |
| Controle de uso e lembretes | Supabase Free (Postgres, região São Paulo) | Contadores de uso da IA por instalação; endereços de notificação e datas dos lembretes | Grátis |
| IA | Claude Haiku 5.5 (peso, descrição, retorno); Gemini 4 Hydrogen, nível pago (análise do dia, resumo, padrões) | Classificar e descrever | Pago por uso (estimativa abaixo) |

Fluxo de um registro:
1. A pessoa escreve (opcional, até 5.000 caracteres), escolhe pilares e emoções, revisa e toca em "Guardar para sempre".
2. O app grava o registro no aparelho com a **nota das emoções** e o peso provisório (só emoções). Funciona sem internet.
3. Se houver texto e a pessoa tiver consentido com a IA, o app envia texto, pilares e emoções para a API. Sem texto, o registro fica com o peso das emoções e o fluxo termina aqui.
4. A API chama o Haiku, valida a resposta (nível 1–5, descrição neutra, sinal de apoio) e devolve. Nada é gravado no servidor.
5. O app grava a nota da IA, a descrição e o **peso final** (60% IA + 40% emoções). Se a IA falhar, o registro fica na fila do próprio aparelho e é recalculado depois.

## Redesenho do frontend (18/12/2026)

O Eli aprovou, inteira, a proposta de nova versão do frontend (RD-00, #276). Tabelas, protótipo e tarefas: `desenhos/redesenho/LEIAME.md` e a seção "Redesenho do frontend" do backlog. O que toca a arquitetura:

- **Três bibliotecas aprovadas pelo Eli, nas versões que o Expo 58 pede:** `react-native-reanimated` (proposta: 4.7.1), `react-native-worklets` (0.13.0) e `react-native-gesture-handler` (3.3). Funcionam na web e no app nativo. **Condicionadas à prova da RD-01 (#277):** o Reanimated pode criar `<style>` em tempo de execução na web, e a CSP do app bloqueia isso; falta medir o peso do JavaScript por rota e a hidratação do HTML estático. Se a prova falhar, nenhuma tela muda e o PR traz as opções. Sem GSAP, Motion nem componentes do React Bits.
- **A onda das baterias continua em CSS na web** (decisão de 02/12); só o resto do movimento usa o Reanimated. Tokens de duração e curva num só lugar, em `app/src/ui`.
- **Rota própria para a Evolução (N2):** deixa de ser aba de `app/src/app/(areas)/meu-diario` e ganha endereço de área; o endereço antigo leva ao novo. O diário fica com Lista e Calendário.
- **Rascunho do registro (F2) só em memória:** nada em URL, armazenamento, log ou mensagem de erro; a camada de dados não muda.
- **Faixa compacta das baterias (decisão do Eli, 18/12/2026):** no celular, sai de Escolhas e retornos, Leituras e Pilares; as baterias ficam no Diário e no Modo vitrine. No computador, nada muda. Entra na RD-03 (ver `desenhos/redesenho/LEIAME.md`).

## Por que cada escolha (e o que se perde)

- **Regras num pacote separado:** as contas (notas, baterias, meia-vida, evolução) não dependem de tela nem de banco. Ficam testadas à parte e são as mesmas na web e nos apps. Custo: um pacote a mais no repositório.
- **IndexedDB com Dexie, e não expo-sqlite, na web:** o suporte do expo-sqlite à web está em fase alpha e exige cabeçalhos especiais no site. Para o lugar onde ficam os registros, prefiro uma tecnologia madura. Custo: duas implementações de armazenamento (web e apps), escondidas atrás de uma mesma interface no código.
- **PWA ("adicionar à tela inicial"):** o Safari apaga os dados de um site que a pessoa não visita por 7 dias de uso do navegador; apps adicionados à tela inicial têm contagem própria. O app vai pedir armazenamento persistente ao navegador, sugerir a instalação na tela inicial e oferecer a exportação como cópia de segurança. No iPhone, a notificação também só funciona com o app na tela inicial.
- **Service worker (PWA):** `scripts/gerar-sw.mjs` gera `app/dist/sw.js` depois do build, com a lista de arquivos estáticos; só os arquivos essenciais para abrir offline entram (a página 404 e o mapa de rotas do Expo ficam de fora, para a instalação não travar por eles). Se a instalação falhar, o cache da versão é apagado. Navegação para `/api/` nunca passa pelo worker. O worker novo assume assim que termina de instalar (`skipWaiting`) e passa a controlar as abas abertas (`clients.claim`), sem recarregar nenhuma: a recarga que descobre a publicação ainda mostra a versão antiga, a nova entra na abertura ou recarga depois que ela foi baixada, e a aba aberta segue com o código antigo até recarregar. Não há aviso de "versão nova" na interface, também sobre o worker anterior à F0-09c. O cache anterior fica enquanto houver janela aberta, para a aba antiga achar os arquivos que a publicação nova já não tem, e é apagado numa abertura sem nenhuma janela. **Correção urgente** de um `sw.js` com defeito: publique um `sw.js` de emergência (com `Cache-Control: no-cache`) numa destas formas: (1) o `sw.js` corrigido, que assume sozinho as abas abertas (`skipWaiting` e `clients.claim()`; a aba aberta segue com o código antigo até recarregar); ou (2) `skipWaiting()` no `install` e, no `activate`, apagar os caches `la-*` e chamar `registration.unregister()`. **Nunca** use `Clear-Site-Data: "storage"`: apaga o IndexedDB, ou seja, o diário.
- **Servidor sem conteúdo:** o texto só passa pela memória da API durante a chamada. O corpo das requisições nunca vai para logs.
- **Supabase só para contadores e lembretes:** guarda um identificador aleatório da instalação (sem dado pessoal), contadores diários e, para os lembretes, o endereço de notificação e a data. O lembrete é apagado depois de enviado ou se a escolha for apagada.
- **Vercel Functions:** cada chamada pode durar até 300 s no plano Hobby. Pelos tempos públicos do Hydrogen, uma análise leva de segundos a cerca de 30 s. A API usa tempo limite de 240 s; se estourar, nada conta no limite e a pessoa pode tentar de novo. O nível de raciocínio xhigh não é usado.
- **Lembretes uma vez por dia:** no plano Hobby, tarefas agendadas rodam uma vez por dia, com horário dentro de uma janela de 1 hora. Como os prazos são de 7 dias, 30 dias ou 3 meses, o lembrete chega na manhã do dia do prazo.

## IA sem login: proteções

1. **Limite por instalação e por IP**, por dia (valores acima).
2. **Teto de gasto diário global**: ao chegar nele, a API responde "IA indisponível" e o app segue com o peso das emoções, como já previsto.
3. **Limites de gasto nas provedoras** (Console da Anthropic e orçamento no Google Cloud), como última barreira.

Consentimento: antes da primeira chamada à IA, o app mostra uma tela clara dizendo que o texto vai para as provedoras de IA (Anthropic e Google), que o Livre Arbítrio não guarda o conteúdo e que a pessoa pode recusar e usar o app só com as emoções. A escolha fica gravada no aparelho, com a versão do texto aceito.

Risco registrado para a revisão jurídica: sem conta, não há verificação de idade; menores podem usar a IA sem a permissão de um responsável. Também a transferência de dados para provedoras fora do Brasil (LGPD, art. 33).

## Custo estimado da IA (estimativas com registros de ~100 palavras)

| Uso | Estimativa |
| --- | --- |
| Peso de um registro (Haiku, prompt em cache) | ~US$ 0,0001 (registro de 5.000 caracteres: ~US$ 0,0007) |
| Análise do dia (Hydrogen) | ~US$ 0,01 a 0,02 |
| Resumo de um mês com 300 registros | ~US$ 0,06 a 0,08, menos de 1 minuto |
| Pior caso por pessoa (10 registros e 2 análises por dia, todo dia) | ~US$ 1,25 por mês |

## Modelo de dados no aparelho

| Tabela | Campos principais |
| --- | --- |
| `registro` | id (UUID v7), criado_em, dia_local, tipo (vivência, escolha, retorno), texto (opcional), escolha_id, prazo_retorno, data_retorno, continuacao_de, nota_emocoes, nivel_ia, nota_ia, peso_final, descricao_ia, status_ia (pendente, ok, sem_texto, sem_consentimento, falhou), alerta_apoio, versao_catalogo, versao_prompt |
| `registro_pilar` | registro_id, pilar, parte |
| `registro_emocao` | registro_id, emocao, intensidade (opcional) |
| `analise` | id, tipo (dia, resumo, padroes), periodo_inicio, periodo_fim, texto, registros_considerados, criado_em |
| `consentimento` | tipo (ia, notificacoes), versao_texto, aceito, data |
| `preferencia` | chave, valor (pilares visíveis nas mini baterias etc.) |

- Texto, pilares e emoções nunca são alterados depois de gravados: o código não tem operação de edição para eles. Só os campos calculados (nota da IA, peso final, descrição) são preenchidos depois.
- Registro sem texto: o texto fica vazio no banco, `status_ia` = sem_texto, e a tela mostra "Nenhuma anotação feita no registro".
- `continuacao_de` liga o registro de continuação ao anterior (proposta técnica; só serve para mostrar a sequência).
- `dia_local` guarda o dia no fuso do aparelho no momento do registro, para o registro não "mudar de dia" ao trocar de fuso.
- Apagar um registro apaga só o registro (e, se for uma escolha, o retorno ligado a ela e o lembrete no servidor). As análises guardam a lista dos registros que usaram (`registros_considerados`), que pode conter IDs de registros já apagados; é por essa lista que o app sabe quando mostrar o aviso ao apagar.
- Catálogo (pilares, partes, emoções, régua, limites) num arquivo versionado compartilhado entre app e API.

## Estrutura do repositório

Marcado "(previsto)": ainda não existe no repositório.

```
livre-arbitrio/
├─ compartilhado/                # catálogo e lista do aviso de apoio (JSON versionado), fora dos workspaces
├─ pacotes/dominio/              # regras puras em TypeScript
│  └─ src/testes/                # testes do domínio
├─ app/                          # Expo (TypeScript)
│  ├─ src/app/                   # rotas (Expo Router)
│  ├─ src/dados/                 # repositório: Dexie na web (expo-sqlite no nativo: previsto)
│  ├─ src/ia/                    # (previsto) cliente da API, fila de recálculo
│  ├─ src/telas/<área>/          # telas, fluxos e componentes de cada área
│  ├─ src/ui/                    # design system (tokens, componentes, navegação)
│  ├─ src/testes/                # testes que atravessam áreas (rotas, navegação, regra de cor)
│  └─ e2e/                       # Playwright (*.spec.mjs) nos jobs e2e-partes do CI; os *.e2e.mjs ficam fora das verificações obrigatórias
├─ api/                          # FastAPI (Python) para Vercel Functions
│  ├─ index.py                   # função da Vercel
│  ├─ _app/rotas/                # hoje só /v1/saude; previstas: /v1/peso, /v1/retorno, /v1/analise-dia, /v1/resumo, /v1/padroes, /v1/lembretes
│  ├─ _app/ia/                   # (previsto) provedores, validação, detector de conselho
│  ├─ _app/limites/              # (previsto) contadores e teto de gasto (Supabase)
│  └─ _testes/                   # testes da API (pytest)
├─ prompts/                      # (previsto) prompts versionados; hoje só `.gitkeep`
├─ scripts/                      # scripts do build e da publicação, com os testes ao lado
└─ docs/
```

## Padrões das pastas

**Papel de cada pasta**

- Raiz, `pacotes/*` e `app`: monorepo com npm workspaces (`workspaces` do `package.json` da raiz). Um `npm install` na raiz instala tudo e os scripts da raiz (`lint`, `typecheck`, `test`, `check`) rodam em todos os workspaces.
- `pacotes/dominio`: camada de domínio isolada. Regras em TypeScript puro, sem tela nem banco. Entrada única: `src/index.ts`, publicada como `@livre-arbitrio/dominio`.
- `app/src/dados`: padrão Repository. `repositorio.ts` define a interface (`RepositorioDoDiario`); `repositorio-dexie.ts` a implementa sobre IndexedDB; `repositorio-do-app.ts` cria a instância usada pelo app.
- `app/src/telas/<área>`: pastas por funcionalidade (hoje `boas-vindas`, `calendario`, `diario`, `escolhas-e-retornos`, `privacidade-e-dados`, `registro`, `registro-aberto`, `retorno`). Cada área guarda suas telas, seus ganchos e seus componentes.
- `app/src/app`: rotas do Expo Router. Cada rota só monta a tela que vem de `telas/`.
- `app/src/ui`: componentes compartilhados, tema (tokens) e estrutura de navegação.
- `api/`: FastAPI para a Vercel. `index.py` é a função; o código fica em `_app/`. Hoje só existe a rota de saúde.
- `prompts/`: reservada para a 1b; hoje só tem `.gitkeep`.
- `scripts/`: scripts Node do build e da publicação (`gerar-sw.mjs` gera o service worker; `verificar-dist.mjs` confere a CSP e o bundle).

**Quem pode importar quem**

Só o que o `eslint.config.js` impõe (o `npm run lint` não aceita avisos):

- `pacotes/dominio` não importa React, React Native, Expo nem Dexie, e não usa import dinâmico.
- No `app`, o domínio só entra por `@livre-arbitrio/dominio`: caminho até `pacotes/dominio` ou subcaminho do pacote dá erro.
- No `app`, só `app/src/dados` importa Dexie.
- `app/src/ui` não importa `app/src/telas`.
- No `app`, cor literal (hex, `rgb()`, `hsl()`) dá erro; a cor vem dos tokens de `app/src/ui/tokens.ts`.
- `console` dá erro em todo o repositório.

É costume, sem regra no lint: `telas` e `ui` leem dados pelos módulos de `app/src/dados`; `dados` não importa `telas`; as rotas de `app/src/app` só montam telas. Hoje `app/src/ui` também importa `app/src/dados` (`faixa-ligada.tsx`, `iniciar-pwa.ts`); o lint não proíbe.

**Por que `compartilhado/` fica fora dos workspaces**

O catálogo (`catalogo.json`) e a lista do aviso de apoio (`apoio-termos.json`) são dados, não pacote com código. Hoje o domínio os lê por caminho relativo (`../../../compartilhado/...`), e o app recebe o catálogo pelo domínio. A API (1b) vai ler os mesmos arquivos em Python, que não usa npm: por isso a pasta fica na raiz, sem `package.json`, em vez de dentro de um workspace.

**Onde ficam os testes**

Em pastas `testes/` ao lado do código que testam: `pacotes/dominio/src/testes/`, `app/src/dados/testes/`, `app/src/ui/testes/`, `app/src/telas/<área>/testes/` e `app/src/testes/` (testes que atravessam áreas). Exceções:

- `scripts/*.test.mjs`: ao lado do script, rodados por `npm run test:scripts` (parte do `npm run check`).
- `api/_testes/`: pytest, no job `api` do CI; não entram no `npm run check`. O prefixo `_` segue o de `_app/`.
- `app/e2e/*.spec.mjs`: Playwright contra o build de produção, por `npm run e2e` e, no CI, pelo job `e2e-partes`, em duas partes; o job `e2e` confere o resultado delas; não entram no `npm run check`. `app/e2e/bateria.e2e.mjs` é verificação à mão: nenhum script do `package.json` nem o CI a chama. `app/e2e/diario-5000.e2e.mjs` é medição fora das verificações obrigatórias: roda pelo workflow `medicao-5000.yml`, acionado à mão ou por PR para a `dev` que mude o próprio roteiro, `scripts/gerar-registros-ficticios.mjs`, `scripts/registros-ficticios.ts` ou o workflow.

## Etapas

| Etapa | Entrega |
| --- | --- |
| 1a | Regras e app sem IA: registrar, revisar, guardar; nota das emoções; baterias; calendário; dashboard; ver e apagar registros; exportar e importar; aviso de apoio (CVV) por lista de termos no aparelho; lembrete ao abrir o app; PWA |
| 1b | API: peso, descrição, retorno, análise do dia, resumo para a terapia, padrões; consentimento; limites e teto de gasto; notificações dos lembretes |
| 2 | Conta (Supabase Auth), levar registros para a conta, sincronização com criptografia, verificação de idade, permissão e tela do responsável |
| Depois | Apps Android e iOS (EAS), ditado por voz |

## Em aberto

- Nível de raciocínio de cada modelo: o teste do Gemini está em andamento e o do Haiku foi adiado; começa com o nível mais baixo e fica configurável.
- Revisão jurídica antes de abrir ao público: menores sem conta usando a IA, transferência internacional, termos e política de privacidade.
