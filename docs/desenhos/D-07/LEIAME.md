# D-07 · Boas-vindas do primeiro uso

Situação: aprovado por Eli em 03/12/2026, com o texto das boas-vindas (C-03). Prancha no projeto do claude.ai: "Livre Arbítrio — D-07 Boas-vindas".

## Arquivos

| Arquivo | O que mostra |
| --- | --- |
| `boas-vindas-celular.png` | O primeiro uso nos modos claro e escuro, e a tela depois de apagar o diário |
| `boas-vindas-computador.png` | O primeiro uso no computador (janela de 1280 × 800) |
| `textos-c03-boas-vindas.png` | Os textos aprovados (tabela no fim) |

## Como funciona (PU-01)

- **Quando aparece:** no primeiro uso, antes de Meu diário, e de novo depois de apagar o diário inteiro (D-06).
- **Quando conta como vista:** a tela fica marcada como vista (uma preferência no aparelho) só quando a pessoa toca em "Começar". Se fechar o app antes, ela aparece de novo. Apagar o diário inteiro (DA-03) precisa zerar essa marca, para as boas-vindas voltarem.
- **Tela própria**, sem cabeçalho, menu ou faixa das baterias. "Começar" leva a Meu diário vazio (D-08).
- **Ordem:**
  1. Só depois de apagar o diário: o aviso "O diário foi apagado deste aparelho.", com o sinal de feito, anunciado pelo leitor de tela (`role="status"`).
  2. A logo (64 px de altura no celular, 96 px no computador). Ela é decorativa (`alt=""`), porque o nome já está no título.
  3. O título "Boas-vindas ao Livre Arbítrio" (`h1`; 30 px no celular, 36 px no computador). Ele recebe o foco ao abrir.
  4. O texto de abertura.
  5. A lista dos quatro pontos. Cada ponto tem o ícone num quadro de 44 px no painel, o título em negrito (17 px) e a frase (15 px).
  6. O aviso "não é terapia" no painel, com o ícone de informação e o texto em seminegrito.
  7. O botão "Começar" (48 px, largura toda).
- **Ícones dos pontos:** lápis (Lucide `pencil`), as duas baterias compactas da faixa (só ilustração, com níveis fixos), calendário (`calendar`) e celular (`smartphone`).
- **Tema:** segue o aparelho (Automático) até a pessoa escolher Claro ou Escuro em Privacidade e dados.
- **Computador:** coluna central de 720 px, sem o menu lateral, com os quatro pontos em duas colunas.
- **Fora das boas-vindas:**
  - O consentimento da leitura pela IA (B-06, na 1b) é outra tela, mostrada antes da primeira leitura.
  - Os termos de uso e a política de privacidade (C-05) entram antes de abrir o app ao público.

- Nota: o texto auxiliar (ajuda, aviso, etiqueta) vale sem serifa (Source Sans 3) por decisão do Eli de 05/12/2026 (#157, decisão 3). Vale para as frases dos pontos e do aviso.

## Textos aprovados (C-03)

| Onde aparece | Texto |
| --- | --- |
| Título | Boas-vindas ao Livre Arbítrio |
| Texto | Um diário para guardar suas escolhas e vivências. |
| Ponto: Registros | Você marca os pilares da vida e as emoções. A anotação é opcional. |
| Ponto: Baterias | O diário mostra o resultado em duas baterias: Leve e Pesado. |
| Ponto: Escolhas e retornos | Numa escolha, o app pergunta como ela foi, no prazo que você definir. |
| Ponto: Neste aparelho | Tudo fica guardado neste aparelho. Um registro pode ser consultado ou apagado, mas não editado. |
| Aviso (decidido em 24/11) | O Livre Arbítrio não é terapia e não substitui um psicólogo. |
| Botão | Começar |
| Depois de apagar o diário | O diário foi apagado deste aparelho. |
