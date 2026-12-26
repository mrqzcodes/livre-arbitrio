# Redesenho do frontend (RD)

Situação: **aprovado inteiro por Eli em 18/12/2026**, mais o pedido de transições (troca entre Lista e Calendário; na Evolução, números que contam e barra que anda para o verde ou para o vermelho). Registrado na RD-00 (#276). As tarefas de código são a RD-01 a RD-10 (#277 a #285 e #288), em "Redesenho do frontend" no `backlog-fase-1.md`.

## Arquivos

- `index.html`: a proposta, com o protótipo de celular que funciona e o de computador. Abre sozinho no navegador, sem servidor. Usa as fontes de `app/public/fontes` e os logos de `app/public/logo`, pelos caminhos relativos `../../../app/public/...`; nada foi duplicado.
- `abas.jpg`: o app de hoje em 390 × 844 (Linha do tempo, Calendário e Evolução), com dados fictícios e 23 retornos pendentes. Mostra o problema da N2.

## Como abrir

Abra `docs/desenhos/redesenho/index.html` no navegador. Para julgar o protótipo, use a "Câmera lenta, 5 vezes mais devagar" da página. Os registros são inventados e nada do que se digita sai da página.

## O que muda em relação aos documentos

Cada linha contraria ou completa uma decisão registrada em `docs/`. As decisões antigas continuam nos documentos, marcadas como substituídas em 18/12/2026.

| Mudança | Hoje | Proposta | Problema que resolve | O que se perde |
| --- | --- | --- | --- | --- |
| N1. Barra inferior no celular | Seis áreas no menu recolhido (D-05) | Diário, Evolução, Escolhas e Mais sempre à vista, com + no centro | Navegar exige abrir o menu; o botão Novo registro some ao rolar | 68 px fixos embaixo. Pilares, Leituras, Modo vitrine e Privacidade ficam um toque atrás de Mais. O logo sai do cabeçalho no celular |
| N2. Evolução vira área | Terceira aba do Meu diário | Área própria; o diário fica com Lista e Calendário | As três abas abrem com a mesma primeira tela | Evolução deixa de estar dentro do diário; o endereço da página muda |
| N3. Pedido de retorno em uma linha | Cartão com texto, etiquetas, dois botões e link | Pergunta, trecho e Responder | O cartão ocupa cerca de 545 px da primeira tela | Saem do topo as etiquetas, o prazo, “Agora não” e o total pendente. Tudo continua em Escolhas, menos “Agora não” |
| V1. Baterias abrem o diário | Cartão “Seu diário em duas baterias” com o caderno ilustrado, abaixo do retorno | Baterias no topo, com número grande; encolhem ao rolar | O elemento central do produto aparece cortado na dobra | O título do cartão, a frase de apoio e o caderno saem do diário. O caderno pode ficar nas Boas-vindas |
| V2. Lista como página de diário | Cartões sálvia com ícones e etiquetas | Dia na margem, texto em serifa e um filete com o peso do registro | Todo bloco tem o mesmo peso visual; a escrita não se destaca | As etiquetas e os ícones de pilar na lista; continuam no registro aberto. **Substituído em parte em 24/12/2026 (Eli):** título por dia no lugar do dia na margem, ligação no retorno e "100%" no registro de um lado só; ver "Decidido depois da tabela" |
| V3. Cor nas emoções marcadas | Verde de seleção para todas | Verde nas leves e neutra, terracota `#A25B4C` nas pesadas | Leves e pesadas só se distinguem pelo título | Uma cor única de seleção. Risco: terracota lido como erro; por isso só aparece depois de marcar, nunca antes |
| V4. Uma fonte para cada voz | Serifa em títulos, rótulos, menus e botões (#157) | Serifa para títulos e para o que a pessoa escreve; sem serifa para a interface | Tudo fala no mesmo tom, sem hierarquia | Parte do ar clássico dos menus e botões |
| V5. A onda descansa | Movimento contínuo em todas as baterias (01/12) | Move por cerca de 5 s ao abrir o diário e ao guardar, depois para | Movimento sem fim compete com a leitura e gasta bateria do aparelho. A WCAG 2.2.2 pede um modo de parar o que passa de 5 s | O movimento permanente. Alternativa: manter contínua só no Modo vitrine |
| F1. Registro em três passos | Formulário com duas listas em tela cheia e Confirmar em cada uma (D-02), depois revisão | Escrever, Marcar, Revisar. Pilares e emoções na própria página | Dez toques e duas janelas para um registro simples; campo de texto pequeno | Ver texto e marcações na mesma tela antes da revisão |
| F2. O rascunho espera | Some ao sair, sem aviso | Fica na memória enquanto o app está aberto | A pessoa perde o que escreveu | Nada é gravado: fechar o app ainda apaga. Quem usar o mesmo aparelho com o app aberto vê o rascunho |
| P1. Pilares com interruptor | Cadeado em cada linha | Interruptor; ligado, mostra Leve e Pesado na linha | Cadeado parece conteúdo bloqueado | O cadeado como sinal de privacidade |
| C1. Lista e registro lado a lado | Coluna de cerca de 600 px em Escolhas e Novo registro; painéis esticados no diário | Menu, lista e registro em três colunas a partir de 1.200 px | Espaço vazio à direita; abrir um registro tira a pessoa da lista | Uma disposição a mais para manter e testar |
| T1. Textos novos | “Linha do tempo”, “Como foram suas escolhas?” | “Lista”, “Como foi sua escolha de 9 de dezembro?”, “Mais”, “Marcar”, “Escrever”, “Continuar”, “Descartar” | Rótulos curtos para a barra e os passos | Textos já aprovados |

Nota da T1: "Como foi sua escolha de 9 de dezembro?" muda a pergunta só no cartão de retorno do diário. A mensagem fixa do lembrete da 1b ("Como foram suas escolhas?") não muda.

## Movimento

**Aprovada pelo Eli em 18/12/2026**, com a intensidade já ajustada: ele achou as transições pouco perceptíveis, e o protótipo foi refeito com deslocamentos e tempos maiores. A tabela vale como está. As tarefas RD apontam para ela em vez de repetir tempos e distâncias.

Hoje só a onda das baterias se move; o resto troca seco. Tempos e curvas vêm do transitions.dev e das skills do Emil Kowalski. Tudo em `react-native-reanimated`, sem GSAP, Motion nem componentes do React Bits.

| Onde | O que acontece | Tempo e curva | Referência | Para que serve |
| --- | --- | --- | --- | --- |
| Abrir o diário | As baterias enchem do zero, o percentual conta junto e os registros visíveis sobem em sequência | 1,4 s no nível; 520 ms por registro, 60 ms entre eles | Number pop-in, texts reveal | Apresenta o que a tela mede |
| Lista e Calendário | O conteúdo antigo sai de um lado e o novo entra do outro, largura inteira; as marcas dos dias se abrem em sequência | 420 ms, `0.32, 0.72, 0, 1` | Tabs sliding, page side-by-side | São duas vistas do mesmo diário |
| Troca de área na barra | A tela inteira desliza na ordem da barra e a marca da área corre até o ícone | 420 ms, mesma curva | Page side-by-side | Mostra para onde a pessoa foi |
| Evolução | A divisa da barra anda para o verde ou para o vermelho e os números contam junto. Ao entrar na área, partem do meio | 1,1 s, `0.65, 0, 0.35, 1` | Number pop-in, card resize | Deixa ver a diferença entre os períodos |
| Abrir Novo registro | A folha sobe; o diário encolhe e escurece atrás; a barra desce | 520 ms para abrir, 360 ms para fechar | Panel reveal | O diário continua ali |
| Passos do registro | O passo antigo sai e o novo entra, largura inteira, na direção do avanço ou da volta | 420 ms | Page side-by-side | Diz se a pessoa avançou ou voltou |
| Abrir um registro, Pilares e Modo vitrine | A tela entra da direita e a anterior recua | 460 ms para abrir, 320 ms para voltar | Page side-by-side | Mostra o caminho de volta |
| Emoções, botões e interruptores | Encolhem para 0,94 ao toque; a emoção marcada dá um pulso | 120 ms no toque, 360 ms no pulso | Checkbox, toggle | Confirma o toque |
| Registro guardado | O visto se desenha e a barra de peso se abre | 750 ms; 1 s | Success check | Marca o fim da tarefa |
| Volta ao diário | O registro novo abre espaço na lista, depois o nível das baterias e o percentual vão ao valor novo | 650 ms; 1,4 s | Accordion, number subtle change | Liga o registro ao efeito dele |
| Partes do pilar, prazo e diálogos | Abrem no lugar; o diálogo cresce de 0,86 | 360 a 380 ms | Accordion, modal | Evita o corte seco |

### O que não se move

- Registros durante a rolagem. Só os que cabem na primeira tela entram em sequência, uma vez.
- Texto do registro letra por letra ou palavra por palavra. A pessoa quer ler.
- Navegação por teclado. **Esclarecido em 25/12/2026 (Eli):** andar com Tab não anima; abrir uma tela ou escolher um registro anima, também pelo teclado.
- Com "reduzir movimento" ligado: nada se desloca, as trocas são imediatas.

### Como fica no código

- Bibliotecas do Expo 58: `react-native-reanimated 4.7.1` e `react-native-worklets 0.13.3`. Funcionam na web e no app nativo. O `react-native-gesture-handler` fica fora até uma tarefa precisar dele (decisão do tech lead no #287). Uso aprovado pelo Eli em 18/12/2026, **condicionado à prova da RD-01 (#277)**.
- A onda continua em CSS na web, como decidido em 02/12.
- O primeiro passo é um teste pequeno. O Reanimated pode criar `<style>` em tempo de execução na web, e a política de segurança do app bloqueia isso. Falta medir também o peso no carregamento.
- Se o teste falhar, o PR traz as opções antes de qualquer tela mudar.

## O que fica igual

- Paleta, Source Serif 4, Source Sans 3 e os dois temas.
- Revisão obrigatória antes de guardar, com o aviso de que não dá para editar.
- Nenhum texto que aconselhe, opine ou antecipe.
- Dados só no aparelho.
- O cálculo das baterias, os pilares e as 22 emoções.
- O desenho da bateria e a velocidade da onda.

## Decidido depois da tabela

- **Faixa compacta das baterias (Eli, 18/12/2026):** no celular, a faixa sai de Escolhas e retornos, Leituras e Pilares; as baterias ficam no Diário e no Modo vitrine. No computador, nada muda quanto à faixa. Substitui, no celular, a decisão de 05/12 (#157, decisão 18). Entra na RD-03.
- **V5 no Modo vitrine (Eli, 18/12/2026):** a onda também descansa após cerca de 5 s ao abrir o Modo vitrine; a alternativa de mantê-la contínua ali foi descartada. A linha V5 da tabela de mudanças fica como foi aprovada, com a alternativa que ela cita. O critério está na RD-08.
- **Seleção das partes do pilar (Eli, 18/12/2026, "o novo desenho está aprovado"):** vale para o passo Marcar, do registro e do retorno. Ao tocar num pilar, as partes abrem logo abaixo da linha dele, num painel na cor `painel` com uma ponta voltada para o pilar; o pilar aberto fica com contorno mais forte; só um pilar fica aberto por vez, e tocar de novo fecha. O painel tem o título visível "Partes de <nome do pilar>", a instrução "Marque uma ou mais partes." e uma linha por parte, com caixa de marcar, nome e o texto de ajuda do catálogo. Os pilares continuam em botões arredondados, e as partes marcadas aparecem no botão quando ele fecha ("Trabalho: Carreira, Expectativas"). Leitor de tela: o grupo recebe o nome do título, cada parte é uma caixa de marcar e o botão do pilar informa se está aberto. Abertura de 360 a 380 ms, como na tabela de movimento; com "reduzir movimento", estado final na hora. O que se perde: o painel ocupa mais altura, e as emoções descem enquanto ele está aberto. Arquivos: `partes.html` (a versão aprovada é a "Corrigido") e `partes.png`. **Na seleção das partes, `partes.html` vale sobre `index.html`.**
- **Título por dia na Lista (Eli, 24/12/2026):** cada dia tem um título acima dos registros, como nas decisões de 11/12 (#30): "Hoje, 20 de novembro", "Ontem, 19 de novembro", "18 de novembro" ou, em outro ano, "18 de novembro de 2025". O dia e o dia da semana saem da margem. Substitui o protótipo (V2) neste ponto. O título usa o componente que já existe, igual ao do Calendário, sem a linha embaixo das p. 11 e 19 do guia (tech lead, 24/12/2026).
- **Retorno na Lista (Eli, 24/12/2026):** mostra a ligação com a escolha, "Retorno da escolha de 22 de novembro" (texto do D-04), com o ano quando for outro. Substitui o protótipo neste ponto. A ligação aparece também no dia do Calendário, porque a linha do registro é a mesma, e fica acima da anotação, na ordem de "Revisar retorno" do D-04 (tech lead, 24/12/2026). A decisão do Eli fala só da Lista; o dia do Calendário fica para ele conferir.
- **Registro 100% de um lado (Eli, 24/12/2026):** mostra "100% Leve" ou "100% Pesado" junto das partes e emoções; os demais ficam como estão. Substitui o protótipo neste ponto. O "100%" aparece também no dia do Calendário (tech lead, 24/12/2026); fica para o Eli conferir.
- **Anotação na Lista (tech lead, 23/12/2026):** cortada em 2 linhas, como no protótipo. Substitui as 3 linhas da #30.
- **"Descartar" (tech lead, 24/12/2026):** no Novo registro, aparece sempre que há o que descartar: texto, marcação, "É uma escolha" ligada ou ligação a outro registro. Diverge do protótipo, que conta só texto, emoção e pilar e não prevê a continuação; sem o botão, esse rascunho não teria como sair. No retorno, segue o protótipo: só com texto.
- **Evolução (tech lead, 24/12/2026, revisão do PR #305):**
  - Como dizem a tabela de movimento e o protótipo, as barras, os percentuais e as contagens partem do ponto inicial a cada entrada na Evolução, e não só uma vez por carregamento do app. Registros e Escolhas partem de 0, como no protótipo.
  - Período anterior sem registros: só "Sem registros", sem a barra tracejada do D-08. Valem o critério da RD-05 ("sem barra") e o protótipo, mais novos que o D-08. Fica para o Eli conferir.
  - Em tela de telefone, emoção e pilar mais presentes ocupam a linha inteira, como no protótipo, no lugar do 2 por 2 da p. 21 do guia. Fica para o Eli conferir. Conta feita pelo código da Evolução, sem conferência em tela: abaixo de cerca de 524 px, linha inteira; de 524 a 959 px, lado a lado; com fonte ampliada acima de 1,3, uma coluna (veredito do PR #311).
  - No computador, os quatro cartões têm a mesma largura, como na p. 13 do guia. Entre 960 e 1279 px de largura, ficam 2 por 2, com a mesma largura: o guia não mostra essa faixa, e com os quatro em linha "Relacionamento" quebraria (tech lead, 25/12/2026; fica para o Eli conferir).
  - A barra segue com 16 px e sem respiro, que não foi aprovado.
  - Os textos que mudam entram com fade de 200 ms, sem deslocamento.
- **Pilares (tech lead, 24/12/2026, revisão do PR #306):**
  - Só o interruptor alterna. O critério é "interruptor no lugar do cadeado", e o cadeado também era o único controle da linha. No protótipo a linha inteira alterna. Fica para o Eli conferir.
  - Os valores ficam em pílulas embaixo do nome (D-08).
  - A barra inferior fica à vista, sem "Voltar" (N1 e RD-03).
  - No computador, Pilares troca na hora, como as outras áreas (RD-03).
- **Registro guardado, volta ao diário e apagar (tech lead, 25/12/2026, revisão do PR #308; RD-07):** todos os pontos ficam para o Eli conferir na tela.
  - Enquanto a folha está aberta, o registro novo e o nível novo esperam a volta para aparecer. Registro apagado, inclusive em outra aba, sai da página na hora: conteúdo apagado não fica à espera de animação.
  - O movimento acontece na primeira vez que a pessoa vê o diário depois de guardar ou apagar, mesmo passando antes por outra área. No Calendário, só as baterias assentam.
  - Se o registro novo fica acima do que a pessoa está lendo, a lista não rola nem se desloca.
  - **Registro novo que atrasa (tech lead, 26/12/2026, BUG-03; para o Eli conferir na tela):** se a leitura do banco só traz o registro depois da volta, ou se a lista só monta a linha dele mais tarde, ele chega com o mesmo movimento, uma vez só. O limite vale depois que a leitura o trouxe: se antes de a linha nascer a lista andou mais de uma altura de janela, ou a pessoa saiu da Lista (Calendário, folha ou outra tela), o registro aparece no lugar, sem movimento. Ir ao Calendário e voltar antes de a leitura chegar não tira o movimento; abrir a folha ou sair do diário tira.
  - O nível anda depois que o espaço abre, como diz a tabela de movimento. Diverge do protótipo, em que os dois andam quase juntos.
  - A bateria vizinha desliza junto com o nível quando um lado sai de 100% ou chega a ele, no lugar do salto que o tamanho maior do "100%" (RD-04) causaria.
  - A barra de peso continua inteiriça, como na p. 15 do guia, sem o vão de 2 px do protótipo: a tarefa muda só o movimento.
  - Ao apagar, o nível assenta sem espera e sem mover a onda: a V5 fala só de abrir o diário e de guardar.
  - **"Registro guardado" com o registro apagado em outra aba (Eli, 25/12/2026):** não precisa voltar ao diário. Quem acessa depois não encontra o registro apagado. A tela aberta não precisa mudar (tech lead, #314; RG-07).
- **Lista e registro lado a lado (tech lead, 25/12/2026; RD-09):** o desenho é a seção "No computador, a lista e o registro ficam lado a lado" do protótipo. Todos os pontos ficam para o Eli conferir na tela.
  - Vale na Lista de Meu diário, a partir de 1.200 px. O Calendário e os registros abertos a partir de Escolhas e retornos continuam como hoje: os critérios e o protótipo só mostram a Lista.
  - Sem registro escolhido, em `/meu-diario`, a terceira coluna mostra o primeiro registro da lista, como no protótipo. Com o diário vazio, ela fica vazia, sem texto novo.
  - Depois de apagar, o registro ao lado passa a ser o primeiro da lista, como no protótipo.
  - O registro ao lado entra com fade e 12 px em 250 ms, como diz a #285. A tabela de movimento só trata do registro em tela própria.
  - Em tela própria (menos de 1.200 px), o registro entra da direita em 460 ms e volta em 320 ms, com a tela anterior recuando, como na linha "Abrir um registro, Pilares e Modo vitrine" da tabela.
  - Apagar, apagar pedido e responder o retorno continuam com as telas e os textos de hoje.
  - O diário só fica à espera da volta quando está atrás da folha (#283). Com a lista ao lado do registro, ela se atualiza na hora.
  - O cabeçalho do diário continua como hoje e na p. 11 do guia: data, título "Meu diário" e "Novo registro", atravessando a lista e o registro. O quadro do protótipo não mostra o cabeçalho, e nenhum documento manda tirá-lo nem levar "Novo registro" para o menu (revisão do PR #310).
  - O conteúdo do registro ao lado é o mesmo do registro aberto (D-03), com os mesmos textos e "Apagar registro". Diverge do quadro do protótipo, que é um resumo, sem como apagar nem ver as ligações; da seção do protótipo valem as colunas, a escolha do primeiro registro e o realce na lista (revisão do PR #310).
  - O registro aberto é realçado na lista com o fundo do painel, como no protótipo aprovado em 18/12/2026, e `aria-current` para o leitor de tela. **Pergunta ao Eli, respondida:** o contraste desse fundo com a página é de cerca de 1,1:1, e nenhum outro sinal marca a linha; manter ou acrescentar um sinal que não dependa da cor (revisão do PR #310). **Respondida em 25/12/2026 (Eli):** sem contorno; fica só o fundo.
  - Na coluna de 400 px, a anotação é cortada em 2 linhas, como decidido em 23/12/2026; o limite de 65 letras é o meio de cumprir isso nessa largura (revisão do PR #310).
  - O registro escolhido com Enter entra com o mesmo fade e os mesmos 12 px (revisão do PR #310). **Pergunta ao Eli, respondida** (#187, 24/12/2026, sobre a RD-08, pergunta 2): "O que não se move" cita a navegação por teclado. O app entende que mover o foco não anima, mas abrir uma tela pelo teclado anima, desde a RD-04, e o registro ao lado escolhido com Enter entra com o mesmo fade e os mesmos 12 px. Deixar assim? Recomendação do tech lead: deixar. A resposta vale para os dois casos. **Respondida em 25/12/2026 (Eli):** opção A. Andar com Tab não anima; abrir uma tela ou escolher um registro anima, como hoje.

## Tarefas

Ordem de entrega: 1. teste do Reanimated (política de segurança, peso e hidratação); 2. tipografia, estados de toque e foco, áreas seguras; 3. barra inferior e área Evolução; 4. diário (baterias, retorno em linha e lista); 5. registro em três passos e rascunho em memória; 6. guardado, Pilares, Escolhas e as três colunas do computador.

| Tarefa | Issue | Mudanças e movimento |
| --- | --- | --- |
| RD-00 | #276 | Este registro |
| RD-01 | #277 | Prova do Reanimated e tokens de duração e curva |
| RD-02 | #278 | V3, V4, toque e foco, interruptores e emoções, diálogos, áreas seguras |
| RD-03 | #279 | N1, N2, troca de área na barra, saída da faixa compacta no celular |
| RD-04 | #280 | N3, V1, V2, V5, cabeçalho do diário, Lista e Calendário, dia do calendário |
| RD-05 | #281 | Evolução: números que contam e barras que andam (pedido do Eli) |
| RD-06 | #282 | F1, F2, folha e passos do registro, partes do pilar e prazo |
| RD-07 | #283 | Registro guardado, volta ao diário e apagar |
| RD-08 | #284 | P1, Escolhas ligadas ao retorno, Modo vitrine |
| RD-09 | #285 | C1, registro ao lado da lista |
| RD-10 | #288 | Correções da auditoria de 18/12/2026 que não mudam o visual (não depende de nenhuma outra) |

A T1 (textos novos) entra nas tarefas que usam cada texto. A ligação de cada texto a uma tarefa, e a das linhas de movimento acima, é do Claude Code e não vem da tabela aprovada.
