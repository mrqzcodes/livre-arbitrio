# Livre Arbítrio

App de autoanálise: a pessoa registra escolhas e vivências; o app classifica por pilares, emoções e intensidade. Fase 1 sem login: os dados ficam só no aparelho.

## Estrutura

- `compartilhado/`: catálogo versionado (pilares, emoções, régua, limites).
- `pacotes/dominio/`: regras em TypeScript puro, com testes.
- `app/`: app Expo.
- `api/`: API FastAPI (Python) para a Vercel; `prompts/`: fase 1b.
- `scripts/`: scripts Node do build e da publicação.
- `docs/`: documentos do projeto.

Como importar o domínio: o app usa `@livre-arbitrio/dominio` (workspace do npm, entrada em `pacotes/dominio/src/index.ts`), nunca caminho relativo até `pacotes/dominio/src/...` nem subcaminho do pacote. Regra nova do domínio: exporte pelo `index.ts`. O ESLint dá erro em todo o `app/` se aparecer um caminho relativo até `pacotes/dominio` e o `npm run lint` não aceita avisos.

Fronteira dentro de `app/src`: `ui/` é o design system e não conhece `telas/`. As telas, os fluxos e os componentes de cada área ficam em `app/src/telas/<área>/`, com os testes em `testes/` ao lado. Os testes do domínio ficam em `pacotes/dominio/src/testes/`. A descrição completa dos padrões está em `docs/arquitetura-fase-1.md`. O ESLint dá erro se um arquivo de `app/src/ui` importar `app/src/telas`. As rotas de `app/src/app` ficam finas e só montam a tela que vem de `telas/`.

## Como rodar

Requer Node 22.22.1 (`.nvmrc`) e npm.

```
npm install
npm run check
```

Scripts na raiz: `lint`, `typecheck`, `test`, `format` e `check` (lint, tipos e testes em sequência). A cada commit, Husky e lint-staged rodam o Prettier nos arquivos alterados.

Telemetria do Expo CLI: para não enviar eventos de uso à Expo no uso local, defina `EXPO_NO_TELEMETRY=1`. No bash ou zsh, acrescente `export EXPO_NO_TELEMETRY=1` ao perfil do shell. No PowerShell, rode `$env:EXPO_NO_TELEMETRY=1` (vale só para a sessão) ou acrescente a linha ao perfil. O CI já define a variável.

## API (Python)

Requer Python 3.12 (`api/.python-version`). Na pasta `api/`:

```
python -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/python -m pytest
```

No Windows, use `.venv\Scripts\python`. Para subir local: `.venv/bin/pip install uvicorn` e `.venv/bin/uvicorn index:app`; a rota de saúde fica em `GET /api/v1/saude`. Na Vercel, `api/index.py` é a função (tempo limite de 240 s em `vercel.json`) e `/api/*` é reescrito para ela. Os testes da API rodam no job `api` do CI, fora do `npm run check`. Nenhum corpo de requisição vai para log nem para resposta de erro.

## Publicação (Vercel)

`vercel.json` guarda install (`npm ci`), build (`npm run build --workspace app`), saída (`app/dist`) e os cabeçalhos de segurança. Produção sai da `main`; `dev` e cada PR ganham prévia. No painel da Vercel, `EXPO_NO_TELEMETRY=1` fica definida em Production e Preview.

A CSP libera os textos inline do `<head>` por hash sha256. O build (`app/package.json`, `scripts/verificar-dist.mjs`) falha se a CSP de `vercel.json` não bater com o HTML gerado, ou se aparecer URL externa nova no bundle. Se mudar `scriptDoTema`, `cssDoTema`, `cssDasFontes` ou o `+html.tsx`: rode `npm run build --workspace app`, depois `node scripts/verificar-dist.mjs --escrever`, e faça commit do `vercel.json`.

## Documentos

- `docs/backlog-fase-1.md`: tarefas e critérios de aceite.
- `docs/arquitetura-fase-1.md`: stack e pastas.
- `docs/ideacao-producao.md`: regras do produto.
- `docs/identidade-visual.md` e `docs/guia-design-system-e-telas.pdf`: identidade visual e telas.
- `docs/cobertura-guia-visual.md`: cobertura do guia e divergências decididas.
- `docs/ia-do-analista.md`: a IA da fase 1b.
- `docs/termos-aviso-de-apoio.md`: método e lista do aviso de apoio (C-02).
- `CLAUDE.md`: regras para os agentes.
