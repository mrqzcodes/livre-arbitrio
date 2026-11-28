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

## Documentos

- `docs/backlog-fase-1.md`: tarefas e critérios de aceite.
- `docs/arquitetura-fase-1.md`: stack e pastas.
- `docs/ideacao-producao.md`: regras do produto.
- `docs/identidade-visual.md` e `docs/guia-design-system-e-telas.pdf`: identidade visual e telas.
- `docs/cobertura-guia-visual.md`: cobertura do guia e divergências decididas.
- `docs/ia-do-analista.md`: a IA da fase 1b.
- `CLAUDE.md`: regras para os agentes.
