# D-06 · Privacidade e dados

Situação: aprovado por Eli em 02/12/2026. Prancha no projeto do claude.ai: "Livre Arbítrio — D-06 Privacidade e dados".

Com o D-06 aprovado, o C-04 está completo: os textos dos estados vazios vieram com o D-08, e os de exportar, importar e apagar estão aqui.

## Arquivos

| Arquivo | O que mostra |
| --- | --- |
| `privacidade-e-dados.png` | A tela no modo claro (Aparência em Automático), no modo escuro (Escuro escolhido) e no app instalado |
| `exportar-e-importar.png` | Exportar depois de baixar o arquivo, importação concluída com um item recusado e arquivo não reconhecido |
| `instalar-na-tela-inicial.png` | Instalar no iPhone, no Android e no computador, e num navegador sem pedido de instalação |
| `apagar-o-diario-inteiro.png` | Confirmação com APAGAR digitado, erro sem a palavra e modo escuro |
| `textos-c04-privacidade-e-dados.png` | Os textos aprovados (tabela no fim) |

## Como funciona

### Tela Privacidade e dados (PD-01)

- **Ordem:** título; o aviso "O Livre Arbítrio não é terapia e não substitui um psicólogo." num painel com o ícone de informação; o grupo "Neste aparelho"; o grupo "Aparência"; o botão "Apagar o diário inteiro"; e os links de termos e política.
- **Neste aparelho:** três linhas de 56 px (ícone, nome e seta) que abrem as páginas de dentro: Exportar diário, Importar diário e Instalar na tela inicial.
- **No app instalado** (aberto pela tela inicial: `display-mode: standalone`, ou `navigator.standalone` no iPhone), a terceira linha vira "Instalado na tela inicial", com o sinal de feito, e não abre página.
- **Aparência:** grupo de opções únicas (`role="radiogroup"`) com Automático, Claro e Escuro, em pílulas de 44 px. A opção marcada fica no Verde de seleção, com o sinal de marcado. As setas trocam a opção. A troca vale na hora e fica guardada no aparelho (`localStorage`, como no backlog). A ajuda "Automático segue o tema do aparelho." fica ligada ao grupo por `aria-describedby`. Em telas estreitas, as pílulas quebram em duas linhas.
- **Apagar o diário inteiro:** botão de contorno de 48 px, com a lixeira, em Terracota escura `#A34F40` no claro e Terracota Pesado `#C56F5D` no escuro (4,6:1 sobre o fundo). Leva à página de confirmação.
- **Termos de uso e Política de privacidade:** entram quando os textos do advogado (C-05) estiverem prontos, antes de abrir o app ao público. Até lá, não aparecem.
- **Permissões** de leitura pela IA e de notificações: entram na 1b (B-10).
- **Páginas de dentro:** começam com o link de voltar "Privacidade e dados" (44 px de altura), o título e o texto. O voltar do navegador faz o mesmo.

### Exportar (PD-02)

- "Baixar arquivo" gera o JSON do R-09 com o nome `livre-arbitrio-diario-AAAA-MM-DD.json`, com a data do dia no aparelho, e inicia o download.
- O aviso sobre a senha (ícone de cadeado) fica sempre na página.
- **Deu certo:** painel com o sinal de feito, "Arquivo gerado" e "Procure <nome do arquivo> nos downloads do aparelho." (`role="status"`).
- **Deu errado:** "O arquivo não foi gerado" e "Nada mudou no diário. Tente de novo." (`role="alert"`, com o ícone de alerta na cor do erro).

### Importar (PD-03)

- "Escolher arquivo" abre o seletor do aparelho, só com arquivos `.json`. Enquanto o app confere, o botão mostra "Conferindo o arquivo…".
- **Resultado** (`role="status"`): "Importação concluída" e as três contagens do R-09: "Entraram", "Já estavam no diário" e "Recusados", com os números alinhados à direita. Preferências e consentimentos não entram na conta. A frase sobre recusados (texto em "Textos aprovados", decisão do Eli na #41) só aparece quando há algum; "Nada do que já estava no diário mudou." aparece sempre.
- **Arquivo não reconhecido** (`role="alert"`): vale para arquivo que não é JSON, que não passa na validação do R-09 ou que tem versão de formato desconhecida. Nada é gravado, e o botão vira "Escolher outro arquivo".

### Instalar na tela inicial (PD-04)

- **iPhone (Safari):** o texto, o aviso sobre os registros feitos no Safari (com o link "Exportar diário"), o subtítulo "No Safari", os três passos numerados (com os ícones de Compartilhar e de Adicionar no meio do texto) e "Depois, abra o Livre Arbítrio pelo ícone na tela inicial.".
- **Por que o aviso:** no iPhone, o app aberto pela tela inicial guarda os dados separado do Safari e começa vazio. O caminho é exportar no Safari e importar no app instalado.
- **Nomes do iOS:** os passos seguem o iOS 26 (Compartilhar fica dentro de ••• no layout compacto do Safari, Adicionar à Tela de Início e a chave Abrir como app web). Conferir no iOS atual durante o teste da PD-04.
- **Android e computador:** botão "Instalar", que chama o pedido do navegador (`beforeinstallprompt`), e "O navegador vai pedir a sua confirmação.".
- **Sem pedido de instalação:** quando o navegador não oferece o pedido, ou não o mostra mais depois de uma recusa, aparece a explicação no painel. Recusar o pedido não muda nada: a explicação aparece e o foco vai para ela.
- **Instalação aceita** (decisão do Eli, 17/12/2026, na #42): depois de aceitar o pedido, ou quando o navegador avisa `appinstalled`, a página mantém o texto de abertura e mostra, abaixo, o sinal de feito com "Instalado na tela inicial". O botão e a explicação saem, e o foco vai para esse resultado. Não há desenho próprio: usa o painel de resultado da página Exportar.

### Apagar o diário inteiro (PD-05)

- **Página própria**, não janela: a lista do que acontece e o campo precisam de espaço com o teclado aberto. Tem o título "Apagar o diário inteiro?", a lista, o link para exportar antes, o campo e os botões.
- **Campo:** rótulo "Para confirmar, digite APAGAR", 48 px de altura, sem correção automática (`autocomplete="off"`, `autocapitalize="characters"`, `spellcheck="false"`).
- **A palavra** vale com maiúsculas ou minúsculas e sem espaços nas pontas: o texto digitado, sem os espaços das pontas e em maiúsculas, precisa ser igual a "APAGAR". O teclado do celular costuma pôr a primeira letra em maiúscula.
- **"Apagar o diário"** nunca fica desativado. Sem a palavra: borda de 2 px e a mensagem "Digite APAGAR para confirmar." na cor do erro, ligada ao campo (`aria-invalid="true"` e `aria-describedby`), e o foco volta ao campo. Com a palavra: apaga registros, análises e consentimentos (DA-03) e abre as boas-vindas (D-07, PU-01).
- **Cancelar** (contorno no azul ardósia) e o voltar do navegador voltam a Privacidade e dados sem apagar nada.
- **Cores do botão de apagar:** fundo Terracota escura `#A34F40`, com texto branco no claro (5,6:1) e marfim `#FCFAF5` no escuro (5,4:1).

### Computador

As mesmas páginas abrem na área de conteúdo, ao lado do menu lateral, em uma coluna.

### Tamanhos e cores

- Toques de 44 px ou mais; botões principais de 48 px.
- Painéis em sálvia clara `#E8EEE2` no claro e `#232A27` no escuro, com 12 px de raio.
- Links e Cancelar no azul ardósia: `#45677A` no claro (5,8:1 sobre o fundo e 5,1:1 sobre o painel) e `#A7C0CE` no escuro (8,7:1 sobre o fundo e 7,7:1 sobre o painel).
- Erro: Terracota escura `#A34F40` no claro e Terracota Pesado `#C56F5D` no escuro, sempre com ícone e texto. No escuro, texto em terracota fica sobre o fundo, nunca sobre o painel `#232A27`, onde o contraste cai para 4,0:1.

## Textos aprovados

### Privacidade e dados

| Onde aparece | Texto |
| --- | --- |
| Título | Privacidade e dados |
| Aviso (decidido em 24/11) | O Livre Arbítrio não é terapia e não substitui um psicólogo. |
| Grupo | Neste aparelho |
| Linhas | Exportar diário · Importar diário · Instalar na tela inicial |
| Linha no app instalado | Instalado na tela inicial |
| Grupo | Aparência |
| Ajuda da Aparência | Automático segue o tema do aparelho. |
| Opções | Automático · Claro · Escuro |
| Botão | Apagar o diário inteiro |
| Links (com o C-05) | Termos de uso · Política de privacidade |
| Voltar, nas páginas de dentro | Privacidade e dados |

### Exportar diário

| Onde aparece | Texto |
| --- | --- |
| Texto | O arquivo traz o diário inteiro deste aparelho. Serve como cópia de segurança e para levar o diário a outro aparelho, pelo Importar diário. |
| Aviso | O arquivo não tem senha: quem tiver o arquivo consegue ler os seus registros. Guarde em um lugar seguro. |
| Rótulo | Nome do arquivo |
| Botão | Baixar arquivo |
| Deu certo | Arquivo gerado · Procure livre-arbitrio-diario-AAAA-MM-DD.json nos downloads do aparelho. |
| Deu errado | O arquivo não foi gerado · Nada mudou no diário. Tente de novo. |

### Importar diário

| Onde aparece | Texto |
| --- | --- |
| Texto | Escolha um arquivo baixado em Exportar diário. Entram só os registros que ainda não estão neste aparelho; os que já estão não mudam. |
| Botão | Escolher arquivo · depois de um erro: Escolher outro arquivo |
| Enquanto confere | Conferindo o arquivo… |
| Deu certo | Importação concluída |
| Contagens | Entraram · Já estavam no diário · Recusados |
| Só se houver recusados | Recusados são itens com dados que o app não reconhece ou retornos de uma escolha que já tem retorno; eles ficaram de fora. (decisão do Eli, 15/12/2026, na #41; substitui o texto anterior, que citava só dados não reconhecidos) |
| Sempre | Nada do que já estava no diário mudou. |
| Arquivo válido, mas a leitura ou a gravação falha | Não foi possível importar o diário. Tente novamente. (decisão do tech lead, 16/12/2026; aprovada pelo Eli em 17/12/2026, na #41) |
| Arquivo inválido | Arquivo não reconhecido · O arquivo precisa ser um diário baixado em Exportar diário, sem alterações. Nada mudou no diário. |

### Instalar na tela inicial

| Onde aparece | Texto |
| --- | --- |
| Texto | Instalado, o Livre Arbítrio abre direto da tela inicial, como um app. Instalar também ajuda a manter os dados guardados neste aparelho. |
| Android e computador | Instalar · O navegador vai pedir a sua confirmação. |
| iPhone, aviso | No iPhone, o app instalado começa vazio: os registros feitos no Safari continuam no Safari. Se você já registrou aqui, exporte o diário antes e importe o arquivo no app instalado. |
| iPhone, link do aviso | Exportar diário |
| iPhone, passos | No Safari · 1. Toque em Compartilhar. Se não aparecer, toque antes em •••. · 2. Escolha Adicionar à Tela de Início. Talvez seja preciso rolar a lista. · 3. Deixe ligado Abrir como app web, se aparecer, e toque em Adicionar. |
| iPhone, final | Depois, abra o Livre Arbítrio pelo ícone na tela inicial. |
| Sem pedido de instalação | Este navegador não mostrou o pedido de instalação. Procure no menu do navegador a opção Instalar app ou Adicionar à tela inicial. |

### Apagar o diário inteiro

| Onde aparece | Texto |
| --- | --- |
| Título | Apagar o diário inteiro? |
| O que acontece | Todos os registros guardados neste aparelho serão apagados. · Não há como desfazer nem recuperar. · Arquivos que você exportou antes não são apagados. · Depois, o app volta à tela de boas-vindas. |
| Cópia | Para guardar uma cópia, exporte o diário antes. (o trecho "exporte o diário" é link para Exportar diário) |
| Campo | Para confirmar, digite APAGAR |
| Erro | Digite APAGAR para confirmar. |
| Se apagar falha | Não foi possível apagar o diário. Tente novamente. (aprovado pelo Eli em 15/12/2026; `role="alert"` acima dos botões, a palavra digitada fica no campo, e não é o erro do campo) |
| Botões | Cancelar · Apagar o diário |
