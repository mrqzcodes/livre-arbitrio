# Livre Arbítrio

App de autoanálise: a pessoa registra escolhas e vivências; o app classifica por pilares, emoções e intensidade. Fase 1 sem login: os dados ficam só no aparelho.

## Estrutura

- `compartilhado/`: catálogo versionado (pilares, emoções, régua, limites).
- `pacotes/dominio/`: regras em TypeScript puro, com testes.
- `app/`: app Expo (entra na F0-03).
- `api/` e `prompts/`: fase 1b.
- `docs/`: documentos do projeto.

## Como rodar

Requer Node 22.22.1 (`.nvmrc`) e npm.

```
npm install
npm run check
```

Scripts na raiz: `lint`, `typecheck`, `test`, `format` e `check` (lint, tipos e testes em sequência). A cada commit, Husky e lint-staged rodam o Prettier nos arquivos alterados.

Telemetria do Expo CLI: para não enviar eventos de uso à Expo no uso local, defina `EXPO_NO_TELEMETRY=1`. No bash ou zsh, acrescente `export EXPO_NO_TELEMETRY=1` ao perfil do shell. No PowerShell, rode `$env:EXPO_NO_TELEMETRY=1` (vale só para a sessão) ou acrescente a linha ao perfil. O CI já define a variável.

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
