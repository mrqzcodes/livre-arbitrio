# Livre Arbítrio

App de autoanálise: a pessoa registra escolhas e vivências; o app classifica por pilares, emoções e intensidade e mostra as baterias Leve e Pesado. Fase 1 sem login: os dados ficam só no aparelho.

## Regras que nunca mudam

- A IA do app só classifica e descreve. Nunca aconselha, opina ou antecipa. Vale também para todo texto da interface.
- O app não é terapia e não substitui um psicólogo.
- Registros não podem ser editados: não existe operação, rota ou tela para editar texto, pilares ou emoções de um registro.
- Nenhum conteúdo de registro em log, URL, mensagem de erro ou serviço de terceiros. São dados de saúde, sensíveis pela LGPD.
- Não invente funcionalidade, texto de interface nem decisão. O que não estiver nos documentos vira pergunta para o techlead.

## Documentos

- `docs/backlog-fase-1.md`: tarefas, critérios de aceite, definição de pronto e propostas já aceitas.
- `docs/arquitetura-fase-1.md`: stack e pastas.
- `docs/ideacao-producao.md`: regras do produto.
- `docs/identidade-visual.md` e `docs/guia-design-system-e-telas.pdf`: cores, fontes, tokens, movimento e telas.
- `docs/desenhos/redesenho/LEIAME.md`: redesenho do frontend aprovado em 18/12/2026 (tabelas de mudanças e de movimento, protótipo, tarefas RD-00 a RD-09). Onde os documentos acima marcam uma decisão como substituída em 18/12/2026, vale ele. As regras que nunca mudam continuam acima dele.
- `docs/cobertura-guia-visual.md`: o que o guia cobre, o que falta desenhar e as divergências já decididas.
- `docs/ia-do-analista.md`: a IA da 1b.
- `docs/termos-aviso-de-apoio.md`: aviso de apoio (C-02): método do detector, lista e frases de teste. Método aprovado; lista em rascunho.
- `docs/versoes-futuras.md`: ideias para depois da fase 1. Não são tarefas; o que vale agora já está no backlog.

Leia só a seção e as páginas que a tarefa cita. Se dois documentos discordarem, não escolha: leve ao techlead.

## Stack e pastas

Expo (React Native e TypeScript, Expo Router), web primeiro como PWA; regras em TypeScript puro; IndexedDB com Dexie. Na 1b: FastAPI na Vercel e Supabase só para contadores da IA e lembretes.

- `compartilhado/`: catálogo
- `pacotes/dominio/`: regras
- `app/`: o app (`src/app`, `src/dados`, `src/ia`, `src/ui`)
- `api/` e `prompts/`: 1b
- `docs/`: documentos

## Comandos

Na raiz, com Node da `.nvmrc` e `npm install` feito:

- `npm run lint`: ESLint, sem avisos permitidos.
- `npm run typecheck`: tipos de todos os workspaces.
- `npm test`: testes de todos os workspaces (Jest em `pacotes/dominio`).
- `npm run format`: Prettier em tudo.
- `npm run check`: lint, tipos e testes em sequência. Rode antes do PR.

## Git e PRs

- Uma issue, uma branch, um PR. Branch `<tipo>/<ID>-<resumo>`, por exemplo `feat/R-02-nota-das-emocoes`, criada a partir de `origin/dev` depois de `git fetch origin`.
- Idioma dos nomes no código e dos commits: português do Brasil, como nas pastas e tabelas da arquitetura (`pacotes/dominio`, `dia_local`), sem acento nos identificadores.
- Nome descritivo: variáveis, parâmetros, constantes e funções têm nome em português do Brasil, sem acento, que diga o que guardam ou fazem, também em testes e nos parâmetros de `map`, `filter` e `sort`; nada de uma letra nem de abreviação que o leitor precise decifrar.
- Título do PR: `<ID> · <título da issue>`. Corpo: `Closes #<n>`, o que mudou, como testar, critérios de aceite marcados e suposições.
- O PR é aberto para a `dev`, com `gh pr create --base dev`. Para publicar, o Eli abre um PR da `dev` para a `main`, com o CI verde.
- Ninguém faz push na `dev` nem na `main`, nem merge. O merge é do Eli.

## Agentes

- `techlead`: sessão principal e único agente que fala com o Eli. Distribui as tarefas, responde dúvidas e revisa.
- `backend` e `frontend`: uma issue por vez; dúvidas vão no relatório para o techlead.
- `revisor-*`: só leem e devolvem o parecer ao techlead.
