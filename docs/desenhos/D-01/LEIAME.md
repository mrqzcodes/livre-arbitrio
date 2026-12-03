# D-01 · Logo, símbolo, ícones e caderno

Situação: aprovado por Eli em 02/12/2026. Prancha no projeto do claude.ai: "Livre Arbítrio — D-01 Logo, símbolo, ícones e caderno".

## Arquivos

| Arquivo | O que é | Onde entra |
| --- | --- | --- |
| `logo-claro.svg` | Símbolo com a sigla L.A embaixo, haste e sigla em carvão | Cabeçalho do celular e menu lateral, tema claro (F0-08) |
| `logo-escuro.svg` | A mesma logo, com haste e sigla em marfim | Cabeçalho e menu, tema escuro (F0-08) |
| `simbolo-claro.svg` / `simbolo-escuro.svg` | Bifurcação com folhas, sem a sigla | Espaços quadrados |
| `caderno-claro.svg` / `caderno-escuro.svg` | Caderno aberto do cartão "Seu diário em duas baterias" | MD-01 |
| `icone-192.png` / `icone-512.png` (e `icone.svg`) | Ícone do app, símbolo sobre marfim | Manifesto, purpose `any` (F0-09) |
| `icone-adaptavel-512.png` (e `icone-adaptavel.svg`) | Ícone com o símbolo dentro do círculo de 80% | Manifesto, purpose `maskable` (F0-09) |
| `apple-touch-icon-180.png` | Ícone para quem instala no iPhone pelo menu Compartilhar | `<link rel="apple-touch-icon">` (F0-09 e PD-04) |
| `favicon.ico` / `favicon.svg` | Favicon em 16, 32 e 48 px; o SVG troca a haste para marfim no tema escuro do navegador | Página do site (F0-09) |
| `pranchas/*.png` | Imagens da prancha aprovada: logo, símbolo e ícones, encaixe no celular (claro e escuro), menu lateral e caderno | Conferir o layout (F0-08, MD-01) |

## Medidas do encaixe (propostas da prancha)

- **Celular:** cabeçalho de 64 px de altura, logo com 48 px de altura à esquerda e botão do menu de 44 × 44 px à direita. Nas telas com a faixa das baterias, a faixa fica logo abaixo, com 44 px de altura e margem de 8 px em cima e 16 px dos lados.
- **Computador:** logo com 96 px de altura no topo do menu lateral, alinhada à esquerda com os itens.
- **Proporção da logo:** largura = 0,7888 × altura. A altura das letras é 18% da altura da logo: a sigla fica menor que o símbolo, para o ícone ter o destaque (pedido do Eli em 02/12).

## Regras

- A logo tem nome acessível "Livre Arbítrio". O SVG traz o `<title>`; no app, use `alt="Livre Arbítrio"`, ou `aria-label` no link que envolve a logo.
- O caderno é decorativo: `alt=""` ou `aria-hidden="true"`.
- Cores da marca (não são tokens da interface): carvão `#303030`, sálvia `#88A080`, sálvia clara `#B8C4B4`, terracota `#AE5C46` e marfim `#FCFAF5` (fundo dos ícones e haste no tema escuro).
- Não altere os desenhos. Mudança de marca passa pelo Eli.

## Origem

- Símbolo vetorizado a partir do PNG de 256 px do kit da marca, que está embutido no guia (`guia-design-system-e-telas.pdf`, p. 3).
- Letras L e A redesenhadas com as medidas da logo horizontal do kit (mesma página).
- Caderno redesenhado a partir das pranchas das p. 11 e 19 do guia.
