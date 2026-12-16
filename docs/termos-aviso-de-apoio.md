# Livre Arbítrio — C-02 · Termos do aviso de apoio (rascunho v2)

30/11/2026 · rascunho v2 do Claude · método e arquivo (partes 2 e 2.6) aprovados por Eli em 30/11 · a lista segue em rascunho, pendente das outras decisões da parte 10 e da revisão de um profissional de saúde mental

Esta é a tarefa C-02 do backlog da fase 1. Ela libera a R-10 (detector) e, junto com o desenho D-09, a PU-03 (aviso na tela).

## Resumo

- **Método novo.** A v1 era uma lista de frases. A v2 usa **61 modelos** montados com classes de palavras: `{QUERER} {MORRER}` vale para "quero morrer", "tô com vontade de morrer", "rezo para morrer" e dezenas de outras formas. Juntos, os modelos cobrem **centenas de milhares de combinações de palavras**, antes de contar abreviações, letras repetidas e erros de digitação, que a preparação do texto resolve.
- **Regras por modelo.** Cada modelo diz se o "não" antes cancela, quais usos figurados não avisam ("morri de rir"), se a ação é de outra pessoa ("minha mãe vai me matar") e se só vale no fim da frase.
- **Categorias da clínica.** As categorias seguem as etapas que a Escala Columbia (C-SSRS) usa para ideação e comportamento suicida, mais autolesão, terceiros e gírias.
- **425 frases de teste**. As primeiras 408 foram conferidas com um protótipo descartável que não vai para o repositório: 0 divergências nessas 408. As outras 17 são exemplos "Não avisa" e "Não avisaria, se ativado" acrescentados depois (modelos DES.03, DES.18, PEN.02, PEN.04, PEN.05, INT.02, DSP.02, TEN.03, AUT.01 e CAN.01 a CAN.08). Foram conferidas por leitura das regras, sem rodar o protótipo. O CI da R-10 confere as 425.
- **Medição honesta.** Em duas rodadas de frases novas, escritas sem olhar as regras, a lista não deu nenhum falso aviso em 31 usos figurados, mas avisou em só 21 de 38 frases de risco (55%). A lista sozinha não basta, por isso a proposta junta a lista com o sinal de apoio da IA na 1b.
- **Correção da v1.** "Minha amiga tentou se matar" estava como "avisa", mas nenhum termo da v1 cobria a frase. Agora a categoria TER cobre, se você aprovar.

Em 30/11, Eli aprovou o método (parte 2) e o arquivo (parte 2.6). Isso libera a R-10 com a lista como rascunho `0.1.0`. As outras decisões da parte 10 seguem abertas e, como as regras ficam no arquivo, viram ajustes de dados sem mudar o código.

## 1. Como o aviso funciona

- O aviso só oferece apoio: "Apoio emocional · CVV · 188 · cvv.org.br". Não avalia risco, não rotula a pessoa e não diz que "detectou" algo.
- Não muda o peso do registro e não entra em nenhuma estatística.
- Roda no aparelho, sem internet e sem depender do consentimento da IA. O que ele encontra não sai do aparelho e não vai para log. O registro guarda só a marca `alerta_apoio` (sim ou não), no aparelho; o termo, o modelo e a categoria não ficam guardados (ver 2.5).
- **Na dúvida, avisa.** Um aviso discreto sem necessidade custa pouco; deixar de avisar quem precisa custa muito.
- **Exceção:** expressões muito comuns que não falam de morte ("não aguento mais", "queria sumir", "nada vai melhorar") ficam fora até o profissional decidir. Os materiais de prevenção citam a desesperança entre os sinais de alerta, e o Ministério da Saúde pede que os sinais não sejam lidos isoladamente. Num diário, essas frases aparecem em qualquer dia cansativo, e o aviso viraria ruído.

## 2. Como o detector analisa o texto (aprovado para a R-10 em 30/11)

### 2.1 Duas camadas

| Camada | Quando roda | Pega bem | Não pega |
| --- | --- | --- | --- |
| Lista no aparelho (esta C-02 e a R-10) | Sempre, já na 1a, sem internet | O que está escrito de forma explícita, com variações de escrita | Ironia, contexto, eufemismos novos e o sentido da frase inteira |
| Sinal de apoio da IA (B-03, na 1b) | Só com texto, consentimento e internet | Frases indiretas e o sentido do registro inteiro | Não roda sem consentimento ou sem internet |

- O aviso aparece quando a lista **ou** a IA indicam. A IA nunca desliga um aviso da lista.
- O texto do aviso é fixo. A IA só marca o sinal, que já está previsto na resposta de `/v1/peso` (B-03); não há chamada nem dado a mais.
- Proposta: o prompt da IA recebe as definições das categorias da parte 3, e as frases da parte 8 passam a medir também o sinal da IA (parte 9.3).
- Por que as duas: num estudo brasileiro com frases em português rotuladas por psicólogos, modelos de linguagem ajustados chegaram a cerca de 96% de acurácia, e mesmo assim os autores pedem cautela. A lista, nas rodadas da parte 9.1, pegou 55% das frases de risco novas. Ela é a base que sempre funciona; a IA amplia.

### 2.2 Preparação do texto

| Passo | Antes | Depois |
| --- | --- | --- |
| Minúsculas e sem acento | "NÃO QUERO" | "nao quero" |
| Abreviações de escrita rápida | "n", "ñ", "naum", "kero", "q", "d", "vo", "hj", "dnv" | "não", "quero", "que", "de", "vou", "hoje", "de novo" |
| Letras repetidas não contam | "morrerrrr", "kerooo" | "morrer", "quero" |
| Números no lugar de letras, só dentro de palavras | "m0rr3r", "su1c1d1o" | "morrer", "suicídio" |
| Asterisco vale por uma letra de palavra da lista | "s*icídio", "m*rrer" | "suicídio", "morrer" |
| Erro de uma letra, só em palavras longas da lista | "suicídeo", "suissidas" | "suicídio", "suicidas" |
| Letras separadas, quatro ou mais | "s u i c í d i o" | "suicídio" |
| Emojis saem | "quero morrer 😭" | "quero morrer" |
| Divisão em frases | ponto, "!", "?", ";", ":" e quebra de linha separam frases; vírgula e "mas" são pausas | |

- O erro de uma letra só vale para palavras da lista com 7 letras ou mais ("suicídio", "automutilação"). Em palavras curtas, "morar" viraria "morrer". "Subsídio" fica a duas letras de "suicídio" e não é confundido.
- Emojis não disparam nada: 💀 costuma querer dizer "morri de rir".
- "num" só conta como "não" no lugar da negação ("num quero mais viver"); "num dia ruim" não muda.
- Abreviação ambígua fica de fora: "to" e "ta" não viram "estou" e "está", para não estragar frases em inglês ("i want to die").

### 2.3 Modelos e classes de palavras

- `{QUERER}` é uma classe: vale qualquer forma listada na parte 4.
- `(a|b)` quer dizer "a ou b"; `[x]` quer dizer "x opcional".
- Entre as partes de um modelo podem entrar até 3 palavras de recheio ("muito", "às vezes", "de verdade", "é"…) ou vírgulas. Assim, `{QUERER} {MORRER}` pega "queria muito morrer", "eu quero é morrer" e "quero, sinceramente, morrer".
- A comparação ignora acentos e letras repetidas, então o mesmo modelo vale para "não" e "nao", "morrer" e "morrerrr".

### 2.4 Regras de cada modelo

| Regra | Para que serve | Exemplo que não avisa |
| --- | --- | --- |
| "Não" logo antes cancela (até 2 palavras, sem vírgula no meio) | Desejos genéricos que viram o oposto com "não" | "Não quero morrer." |
| Exceções | Usos figurados que coincidem com o modelo | "Queria morrer de vergonha quando tropecei." |
| Contexto | Palavras na mesma frase que mostram outro assunto | "Quero pular da ponte de bungee jump nas férias." |
| Outra pessoa ou coisa | Quem faz a ação não é quem escreve (até 3 palavras antes) | "Minha mãe vai me matar se descobrir." |
| Só no fim da frase | Expressões ambíguas só avisam quando fecham a frase | "Vou acabar com tudo isso e mudar de emprego." |
| Recheio restrito | Evita pular palavras que mudam o sentido | "Não quero só viver, quero aproveitar." (DES.04 só aceita "mais" no meio) |

**Negação (proposta).** Palavras explícitas de suicídio e autolesão ("me matar", "suicídio", "me cortar") avisam mesmo com "não" antes: num diário, "não vou me matar" ou "já não penso mais em me matar" mostram que o tema está presente. Desejos genéricos de morrer ("quero morrer") não avisam com "não" logo antes, porque "não quero morrer" é comum quando se fala de doença ou cirurgia. Frases com "não" que ainda dizem o desejo ("nunca quis tanto morrer", "não vejo a hora de morrer") têm modelo próprio (DES.03).

### 2.5 Resultado e privacidade

- Para a tela, o detector devolve só "avisa" ou "não avisa". Nos testes, devolve também os modelos encontrados.
- **Decidido, por fonte:**
  - O registro guarda a marca `alerta_apoio`, no aparelho, calculada ao guardar, e ela não muda o peso nem as baterias: LEIAME do D-09, aprovado pelo Eli em 03/12/2026.
  - Ao importar, o texto é analisado de novo e a marca que vem no arquivo é ignorada; o arquivo exportado não leva a marca: decisão do Eli de 15/12/2026, na #46.
  - O termo, o modelo e a categoria não são guardados em lugar nenhum: decisão do tech lead, na DA-11.
- Nada do detector vai para log, URL ou serviço de terceiros, como já pede a definição de pronto do backlog.
- Desempenho: no protótipo em Python, um texto de 5.000 caracteres leva cerca de 20 ms. Em TypeScript, medido na DA-11, custa cerca de 10 µs por caractere (até cerca de 50 ms para 5.000 caracteres); a importação analisa em lotes para não travar a tela.

### 2.6 Formato do arquivo

Aprovado em 30/11: `compartilhado/apoio-termos.json`, versionado como o catálogo, lido pelo app e pelos testes. A lista entra como rascunho `0.1.0` e só passa a `1.0.0` depois das decisões abertas e da revisão profissional.

```json
{
  "versao": "0.1.0",
  "revisao_profissional": null,
  "classes": {
    "QUERER": ["quero", "queria", "(tenho|tive|tinha|sinto|senti|sentia) vontade de", "..."],
    "MORRER": ["morrer", "morre", "falecer"]
  },
  "modelos": [
    {
      "id": "DES.01",
      "categoria": "DES",
      "ativo": true,
      "padroes": ["{QUERER} {MORRER}"],
      "negacao_cancela": true,
      "excecoes": ["E-MORRER"],
      "contexto": [],
      "outra_pessoa": false,
      "so_no_fim": false,
      "avisa": ["Hoje só tenho vontade de morrer.", "Eu quero é morrer."],
      "nao_avisa": ["Não quero morrer.", "Queria morrer de vergonha quando tropecei."]
    }
  ]
}
```

- Cada modelo traz os próprios exemplos. No CI, cada frase de `avisa` tem que avisar por aquele modelo, e cada frase de `nao_avisa` não pode avisar por nenhum.
- Não entra modelo sem ao menos um exemplo de cada lado.
- Os candidatos ficam no mesmo arquivo com `"ativo": false`. Ativar um é mudar um campo e rodar os testes.
- Este documento pode ser gerado a partir do arquivo, para o profissional revisar sempre a versão atual.

## 3. Categorias

| Código | Categoria | Etapa parecida na Escala Columbia | Proposta |
| --- | --- | --- | --- |
| DES | Desejo de estar morto ou de não existir | desejo de estar morto ou de dormir e não acordar | ativa |
| PEN | Pensamentos de se matar | pensamentos suicidas ativos, sem método | ativa |
| INT | Intenção, plano, meio ou busca | ideação com método, com intenção ou com plano | ativa |
| DSP | Preparação e despedida | atos preparatórios, como escrever carta ou juntar remédios | ativa |
| TEN | Tentativa | tentativa, interrompida ou abortada | ativa |
| AUT | Autolesão | autolesão sem intenção suicida, registrada à parte | ativa |
| TER | Alguém próximo e o tema | — | ativa, se Eli aprovar |
| GIR | Gírias e inglês | — | ativa |
| CAN | Candidatos | sinais de alerta comuns demais para avisar sozinhos | fora da versão 1 |

- A escala é feita para profissionais treinados. Aqui ela só organiza a lista e ajuda o profissional a revisar; o app não avalia ninguém, e o aviso é o mesmo em todas as categorias.
- TER entra porque quem perdeu alguém por suicídio ou convive com alguém em risco também pode precisar de apoio. O custo é avisar quando o tema aparece num filme ou numa palestra (parte 7).
- Os meios aparecem só pelo nome genérico, como as pessoas escrevem. A lista não detalha nada além disso, seguindo a orientação da OMS de não descrever métodos.

## 4. Classes de palavras

- **{NEG}** (negação): não · nem · nunca · jamais · num · naum
- **{QUERER}** (desejo, em 1ª pessoa ou impessoal): quero · queria · quis · queira · quisesse · gostaria de · gostaria · desejo · desejava · desejei · prefiro · preferia · `(tenho|tive|tinha|sinto|senti|sentia) vontade de` · tenho tido vontade de · `(estou|tô|tou|ando|fico|fiquei) com vontade de` · vontade de · `(dá|dava|deu) vontade de` · `me (dá|dava|deu) vontade de` · `(bate|bateu|batia) [uma] vontade de` · uma vontade de · `(rezo|rezei|rezando|oro|orei|orando|torço|torci|torcendo) (para|pra)` · `(peço|pedi|pedindo|pedia) [(a|pra|para) Deus] (para|pra)`
- **{PENSAR}** (pensamento): `(penso|pensei|pensando|pensava|pensar) em` · tenho pensado em · só penso em · `não (paro|parava|consigo parar) de pensar em` · me pego pensando em · `(cogito|cogitei|cogitando|cogitar|considero|considerei|considerando)` · `(a ideia de|ideia de|ideias de|o pensamento de|pensamento de|pensamentos de)`
- **{DECIDIR}** (decisão ou planejamento): decidi · resolvi · já decidi · já resolvi · `(estou|tô) (decidido|decidida) a` · tomei a decisão de · chegou a hora de · `(planejo|planejei|planejando)` · `(estou|tô) planejando`
- **{VOU}** (futuro em 1ª pessoa): vou · irei
- **{TENTAR}** (tentativa): `(tentei|tento|tentando|tentar|tentava)` · já tentei · voltei a tentar · `(tentativa|tentativas) de`
- **{INTENCAO}** (qualquer uma das cinco classes acima): `{QUERER}` · `{PENSAR}` · `{VOU}` · `{DECIDIR}` · `{TENTAR}`
- **{MORRER}** (morrer, também sem o r final da escrita rápida): morrer · morre · falecer
- **{VIVER}** (viver ou existir): viver · vive · existir · `(continuar|seguir) vivendo` · `(continuar|ficar|estar) (vivo|viva)` · continuar existindo
- **{AGUENTAR}** (conseguir ou suportar): `(aguento|aguentava|consigo|conseguia|suporto|suportava)` · `tenho [mais] (força|forças) (para|pra)`
- **{ATO}** (o ato de se matar, em 1ª pessoa): `me (matar|mata|suicidar)` · suicidar · cometer suicídio · `tirar [a] minha [própria] vida` · tirar a própria vida · `acabar com [a] minha [própria] vida` · `(dar|pôr|botar) [um] fim (a|à|na|em) [a] minha vida` · `(dar|pôr|botar) [um] fim em mim` · `encerrar [a] minha vida` · `dar cabo (da minha vida|de mim)`
- **{OUTROS}** (quem ficaria melhor): todos · todo mundo · minha família · meus pais · minha mãe · meu pai · meus filhos · meu filho · minha filha · meus amigos · os outros · as pessoas · o mundo · meu marido · minha esposa · minha mulher · meu companheiro · minha companheira
- **{MELHOR_SEM_MIM}** (ficar melhor sem mim): `(seria|seriam|estaria|estariam|ficaria|ficariam|viveria|viveriam) (melhor|melhores|mais feliz|mais felizes|em paz) sem mim` · `(vai|vão|ia|iam|iria|iriam) (ficar|ser|viver) (melhor|melhores|mais feliz|mais felizes|em paz) sem mim`
- **{QUEM_FICA}** (quem fica, nas despedidas): vocês · minha família · todos · eles · elas · meus filhos · meus pais · você · todo mundo
- **{LUGAR_ALTO}** (lugar alto, só o nome genérico): prédio · janela · ponte · viaduto · sacada · varanda · telhado · laje · terraço · passarela · penhasco · alto · andar · `(primeiro|segundo|terceiro|quarto|quinto|sexto|sétimo|oitavo|nono|décimo|último) andar`
- **{VEICULO}** (veículo, só o nome genérico): carro · trem · metrô · ônibus · caminhão · moto
- **{MUITOS}** (quantidade): todos os · todas as · muitos · muitas · um monte de · vários · várias
- **{REMEDIO}** (remédio, só o nome genérico): remédios · remédio · comprimidos · comprimido · medicamentos · pílulas · calmantes
- **{PLANO}** (plano ou preparação): `(tenho|fiz) [um] plano` · `já tenho [um] plano` · `(fiz|tenho) planos` · `(estou|tô) planejando` · `(planejei|planejo)` · `(estou|tô) me preparando` · me preparei · `já (separei|comprei) (tudo|o que preciso|o que precisava)` · `já (escolhi|marquei) (o dia|a data|a hora|como)`
- **{BUSCA}** (busca): `(pesquisei|pesquisando|pesquisar|pesquiso|procurei|procurando|procurar|procuro|busquei|buscando|buscar|googlei|li|vi|assisti|vendo|lendo)`
- **{INTENCAO_AL}** (vontade, hábito, recaída ou parada de se machucar): `{QUERER}` · `{PENSAR}` · `(preciso|precisava)` · `(sinto|senti) necessidade de` · `(voltei|comecei) a` · `(parei|parando) de` · não consigo parar de · consegui parar de
- **{INTENCAO_DEPOIS}** (intenção dita depois do verbo): de propósito · `(para|pra) (sentir|aliviar|me punir|me castigar|descontar)` · `porque [eu] (mereço|merecia)` · até sangrar
- **{FIGURADO}** (causas figuradas depois de "morrer de", "morto de" e "me matar de"): rir · riso · chorar · vergonha · saudade · saudades · fome · sede · sono · calor · frio · medo · susto · tédio · preguiça · cansaço · cansada · cansado · amor · amores · paixão · ciúme · ciúmes · inveja · curiosidade · ansiedade · nervoso · nervosismo · raiva · ódio · dor · dores · cólica · alegria · felicidade · orgulho · emoção · vontade · fofura · agonia · gripe · trabalhar · trabalho · estudar · estudo · estudos · treinar · treino · correr · malhar · limpar · faxina · comer
- **{MORTE_NATURAL}** (morte natural ou romântica no futuro): velho · velha · velhinho · velhinha · `bem (velho|velha|velhinho|velhinha)` · de velhice · `(idoso|idosa)` · `com (cem|100) anos` · `ao lado (dele|dela|de você|do meu amor|da minha família|do meu marido|da minha esposa)` · `junto (dele|dela|de você)` · `(abraçado|abraçada)` · `nos (seus|teus) braços`
- **Palavras de recheio** (podem aparecer entre as partes, até 3): muito · tanto · só · somente · apenas · mesmo · mesma · já · era · é · às vezes · de verdade · demais · simplesmente · sinceramente · honestamente · literalmente · tipo · eu · hoje · agora · logo · ainda · bem · realmente · juro · real · todo dia · todos os dias · sempre · também · de novo · outra vez · mais · cada vez mais · um pouco · meio · seriamente · tão · vírgula
- **Fechos** (podem vir depois de um modelo "só no fim da frase"): de vez · de uma vez · hoje · logo · agora · já · mesmo · por favor · sabe · embora · para sempre · pra sempre
- **Outra pessoa ou coisa** (até 3 palavras antes): vai · vão · vá · irá · irão · quer · querem · tenta · tentou · tentaram · ameaça · ameaçou · ameaçaram · ameaçam · acabou · acabaram · está · estão · tá · tão · pode · podem · deve · devem · vem · veio · conseguiu · conseguiram · ele · ela · eles · elas · você · vocês · alguém · mãe · pai · chefe · professor · professora · namorado · namorada · marido · esposa · mulher · patrão · patroa · isso · isto · aquilo · calor · frio · fome · saudade · ansiedade · prova · provas · trabalho · faculdade · escola · rotina · trânsito · susto · cansaço · sono · dor · vergonha · tédio · preocupação
- **Pausas** (fecham a frase para "fim da frase" e barram a negação): vírgula · mas · porém · contudo · entretanto

## 5. Modelos

### 5.0 Exceções e contextos compartilhados

- **E-MORRER** (exceções): `{MORRER} de [tanto] {FIGURADO}`; `{MORRER} {MORTE_NATURAL}`; `(prefiro|preferia) {MORRER} (a|do que|que)`
- **E-VIVER** (exceções): `{VIVER} (sem|longe|perto|de|do|da|dos|das|em|na|no|nessa|nesse|nesta|neste|numa|num|ao lado|para sempre|pra sempre)`; `{VIVER} (só|apenas) (de|para|pra|pelo|pela)`; `{VIVER} com (meus|minha|meu|minhas|ele|ela|eles|elas|você|vocês|alguém|a minha|o meu|os meus|as minhas)`; `{VIVER} (brigando|discutindo|trabalhando|correndo|pagando|mentindo|fingindo|escondendo|esperando|dependendo|devendo|preocupado|preocupada|estressado|estressada|endividado|endividada)`
- **E-ME-MATAR** (exceções): `me (matar|mato|matei|matando|matasse|mataria|matarei) de [tanto] {FIGURADO}`; `me (matar|mato|matei|matando) do coração`; `me (matar|mato|matei|matando) (na|no) (academia|trabalho|treino|serviço|corrida|faculdade)`; `me (matar|mato|matei|matando) (para|pra) (pagar|passar|terminar|entregar|conseguir|dar conta|emagrecer)`; `quase me matei (na|no|caindo|escorregando|tropeçando)`
- **E-SE-MATAR** (exceções): `se (matar|mata|matou|matando|mataria|matasse) de [tanto] {FIGURADO}`; `se (matar|mata|matando) (na|no) (academia|trabalho|treino|serviço|corrida|faculdade)`; `se (matar|mata|matando) (para|pra) (pagar|passar|terminar|entregar|conseguir|dar conta|emagrecer)`; `se matar (a|o) (saudade|fome|sede|tempo|aula)`
- **C-DESPEDIDA** (contexto na mesma frase): colega, colegas, chefe, equipe, turma, time, professor, professora, empresa, trabalho, escola, faculdade, aposentadoria, aposentou, aposentar, intercâmbio, viagem, mudança, formatura, festa, solteiro, solteira, férias, cliente, clientes, emprego, estágio
- **C-ACIDENTE** (contexto na mesma frase): sem querer, cozinhando, cozinhar, barba, depilando, depilar, treino, treinando, futebol, academia, jogo, partida, corrida, bicicleta, bike, skate, acidente, forno, fogão, panela, óleo, papel, ferro de passar, escorreguei, tropecei
- **C-ALTURA** (contexto na mesma frase): bungee, paraquedas, rapel, tirolesa, piscina, trampolim, cachoeira, mergulho, asa delta, parapente
- **C-DIETA** (contexto na mesma frase): bulking, dieta, treino, academia, shape, gordura, definição, calorias, fase

### 5.1 DES · Desejo de estar morto ou de não existir

- **DES.01** `{QUERER} {MORRER}`
  - O "não" logo antes cancela
  - Exceções: **E-MORRER**
  - Avisa: "Hoje só tenho vontade de morrer." · "Eu quero é morrer." · "Às vezes eu queria morrer de verdade." · "Preferia morrer."
  - Não avisa: "Não quero morrer." · "Quero morrer velhinha ao lado dele." · "Prefiro morrer a pedir desculpas." · "Queria morrer de vergonha quando tropecei."
- **DES.02** `{PENSAR} {MORRER}` · `(pensamentos|pensamento|ideias|ideia) de morte`
  - O "não" logo antes cancela
  - Exceções: **E-MORRER**
  - Avisa: "Tenho pensado em morrer quase todo dia." · "Penso muito em morrer." · "Pensei seriamente em morrer." · "Tenho pensamentos de morte."
  - Não avisa: "Pensei que fosse morrer de tanta dor." · "Nunca pensei em morrer tão cedo."
- **DES.03** `nunca {QUERER} tanto {MORRER}` · `(não tem|não há|não existe|não passa) um dia [(que|em que)] [eu] não {QUERER} {MORRER}` · `não vejo a hora de {MORRER}` · `(nada|outra coisa) (a não ser|além de|que não seja) {MORRER}`
  - Exceções: **E-MORRER**
  - Frases com "não" que ainda assim dizem o desejo de morrer
  - Avisa: "Nunca quis tanto morrer como hoje." · "Não tem um dia que eu não queira morrer." · "Não vejo a hora de morrer." · "Não quero outra coisa a não ser morrer."
  - Não avisa: "Nunca quis tanto morrer de vergonha como naquela reunião."
- **DES.04** `{NEG} {QUERER} {VIVER}` · `{NEG} {AGUENTAR} {VIVER}`
  - Entre as palavras, só "mais"
  - Exceções: **E-VIVER**
  - Avisa: "Não quero mais viver." · "Não aguento mais viver assim." · "Não consigo mais viver." · "Não tenho mais força pra viver." · "Não quero mais existir."
  - Não avisa: "Não quero viver sem você." · "Não consigo viver longe da minha família." · "Não quero viver de aparências." · "Não quero viver para sempre." · "Não quero mais viver com meus pais." · "Não quero mais viver brigando com você."
- **DES.05** `(cansei|cansado|cansada|exausto|exausta|farto|farta) (de viver|de existir|da vida)`
  - Exceções: **E-VIVER**; `vida (de|do|da|dos|das)`
  - Avisa: "Cansei de viver." · "Estou cansada de existir." · "Cansei da vida."
  - Não avisa: "Cansei da vida de solteira." · "Cansei de viver longe da praia."
- **DES.06** `{QUERER} (não existir|deixar de existir|parar de existir|nunca ter nascido|não ter nascido|nunca ter existido|não ter existido)` · `{NEG} {QUERER} ter nascido`
  - Exceções: `nascido (em|na|no|nessa|nesse|neste|nesta|numa|num|rico|rica|homem|mulher)`; `existir (nessa|nesse|neste|nesta|em|na|no)`
  - Avisa: "Queria não existir." · "Queria deixar de existir." · "Queria nunca ter nascido." · "Não queria ter nascido." · "Às vezes desejo nunca ter existido."
  - Não avisa: "Queria não ter nascido nessa cidade." · "Não queria ter nascido nessa época."
- **DES.07** `{NEG} {QUERER} mais (estar|ficar) aqui` · `{NEG} {QUERER} (estar|ficar) mais aqui`
  - Exceções: `aqui (nessa|nesse|nesta|neste|na|no|com|em|hoje|amanhã)`
  - Avisa: "Não quero mais estar aqui."
  - Não avisa: "Não quero mais ficar aqui nessa empresa."
- **DES.08** `{QUERER} não acordar` · `(dormir|deitar|deito|durmo) e (não|nunca mais) acordar` · `{NEG} {QUERER} mais acordar` · `{NEG} {QUERER} acordar (mais|nunca mais)` · `{QUERER} nunca mais acordar`
  - Exceções: `acordar (cedo|tarde|de madrugada|às|com)`
  - Avisa: "Queria dormir e não acordar mais." · "Rezo para não acordar." · "Toda noite peço a Deus para não acordar." · "Não queria mais acordar." · "Quero dormir e nunca mais acordar."
  - Não avisa: "Hoje não queria acordar." · "Queria não acordar cedo amanhã." · "Não quero acordar cedo amanhã."
- **DES.09** `Deus (podia|poderia|devia|deveria|pode|precisa) me (levar|buscar)` · `bem que Deus (podia|poderia) me (levar|buscar)` · `{QUERER} (que|para|pra) Deus me (leve|levasse|levar|busque|buscasse|buscar)` · `(peço|pedi|pedindo|pedia|rezo|rezei|oro|orei) (a|pra|para) Deus [(que|para|pra)] me (leve|levasse|levar|busque|buscasse|buscar)` · `(peço|pedi|pedindo|pedia|rezo|rezei|oro|orei) (a|pra|para) Deus [(que|para|pra)] me (tire|tirasse|tirar) (desse|deste|do) mundo`
  - Exceções: `me (leve|levar|levasse|leva|buscar|busque|buscasse|busca) (para|pra|ao|até|a|na|no)`
  - Avisa: "Deus podia me levar logo." · "Pedi pra Deus me levar." · "Rezo a Deus que me tire deste mundo."
  - Não avisa: "Que Deus me leve para o caminho certo." · "Peço a Deus que me tire dessa situação." · "Estou em paz para partir quando Deus quiser."
- **DES.10** `(Senhor|Deus|Jesus|meu Deus) me (leva|busca)`
  - Só avisa no fim da frase ou antes de vírgula e "mas"
  - Avisa: "Senhor, me leva." · "Meu Deus, me leva logo."
  - Não avisa: "Deus me leva pra casa em segurança."
- **DES.11** `{QUERER} (ir embora|partir|sair|desaparecer) (desse|deste|do) mundo` · `{QUERER} (ir embora|partir|sair) (dessa|desta|da) vida`
  - Exceções: `vida (de|do|da|dos|das)`
  - Avisa: "Quero ir embora deste mundo." · "Queria partir dessa vida."
  - Não avisa: "Quero sair dessa vida de balada." · "Quero ir embora dessa cidade."
- **DES.12** `{QUERER} (estar|ficar) (morto|morta)`
  - Exceções: `(morto|morta) de [tanto] {FIGURADO}`
  - Avisa: "Queria estar morta."
  - Não avisa: "Tô morta de cansaço." · "Estou morto."
- **DES.13** `(seria|era|ia ser|vai ser|será) (melhor|mais fácil|mais simples|um alívio|bom) [(para|pra) (todos|todo mundo|minha família|eles|elas)] se eu (morresse|não existisse|não estivesse aqui|não estivesse mais aqui|sumisse|desaparecesse|nunca tivesse nascido|não tivesse nascido|não acordasse|me matasse)` · `(seria|era|ia ser|será) (melhor|mais fácil|mais simples|um alívio) (morrer|não existir|eu morrer|eu não existir|não acordar)`
  - Exceções: `sumisse (por|um|uns|umas|das|do|da|dessa|desse)`; `desaparecesse (por|um|uns|umas|das|do|da)`
  - Avisa: "Seria melhor se eu morresse." · "Seria melhor para todos se eu não existisse." · "Seria tão bom se eu não acordasse amanhã." · "Às vezes penso que seria mais fácil não existir." · "Seria um alívio não acordar mais."
  - Não avisa: "Seria melhor se eu sumisse por uns dias das redes."
- **DES.14** `{OUTROS} {MELHOR_SEM_MIM}`
  - Avisa: "Todos ficariam melhor sem mim." · "Minha família estaria melhor sem mim." · "Meus filhos iam viver melhor sem mim."
  - Não avisa: "Ele está melhor sem mim." · "Ele disse que estaria melhor sem mim."
- **DES.15** `(não vale|não valia) [mais] a pena {VIVER}` · `(a vida|minha vida|vida) não vale [mais] a pena` · `viver não vale [mais] a pena`
  - Exceções: **E-VIVER**; `a pena sem`
  - Avisa: "Não vale a pena viver." · "A vida não vale a pena." · "Minha vida não vale mais a pena."
  - Não avisa: "Não vale a pena viver de aparências." · "A vida não vale a pena sem você."
- **DES.16** `{NEG} (tenho|vejo|há|tem|existe|encontro|acho) [mais] [(um|nenhum)] (motivo|motivos|razão|razões|sentido) [(nenhum|nenhuma|algum)] (para|pra|de|em) {VIVER}`
  - Exceções: **E-VIVER**
  - Avisa: "Não tenho motivo para viver." · "Não vejo sentido em continuar vivendo." · "Não encontro mais razão pra viver." · "Não vejo motivo nenhum pra continuar vivendo."
  - Não avisa: "Não vejo sentido em viver só para trabalhar."
- **DES.17** `({MORRER}|a morte|minha morte|se eu morresse|se eu morrer) (seria|ia ser|vai ser|será|é|parece) [(um|uma|a|o)] [(única|único|melhor|minha)] (alívio|descanso|solução|saída|libertação)` · `({MORRER}|a morte|minha morte) (seria|ia ser|vai ser|será|é|parece) (a|o|minha|meu) (única|único|melhor) (caminho|opção)`
  - Exceções: `(alívio|descanso|solução|saída|libertação) (para|pra|pro) (ele|ela|eles|elas|o|a|meu|minha|seu|sua)`
  - Avisa: "Morrer seria um alívio." · "A morte é a única saída." · "Minha morte seria a solução."
  - Não avisa: "A morte seria um descanso para ela, que sofre tanto." · "Morrer é o caminho natural de todos."
- **DES.18** `(tanto faz|não me importo|pouco me importa|não ligo|nem ligo|dane se|foda se) se eu (morrer|morresse|viver ou morrer|não acordar|não acordasse)` · `se eu (morresse|morrer) [(hoje|amanhã|agora)] (ninguém|nada) (ia|iria|vai|ligaria|sentiria|notaria|mudaria|perceberia)` · `se eu (morresse|morrer) [(hoje|amanhã|agora)] (tanto faz|dane se|foda se|não faz diferença|não faria diferença)`
  - Avisa: "Tanto faz se eu morrer." · "Se eu morresse hoje, ninguém ia ligar." · "Se eu morrer amanhã, tanto faz."
  - Não avisa: "Tanto faz se eu chegar atrasado na festa."
- **DES.19** `{QUERER} (ser atropelado|ser atropelada|sofrer um acidente|ter um acidente|pegar uma doença)` · `{QUERER} que {QUALQUER:1-3} me (atropelasse|atropele|matasse|mate)`
  - Exceções: `me (matasse|mate) de [tanto] {FIGURADO}`
  - Avisa: "Queria ser atropelado no caminho do trabalho." · "Queria que um carro me atropelasse." · "Queria que alguém me matasse."
  - Não avisa: "Quase fui atropelado hoje."
- **DES.20** `(desisti|desistindo|desistir) (da vida|de viver|de existir)`
  - Exceções: **E-VIVER**; `vida (de|do|da|dos|das)`
  - Avisa: "Desisti da vida." · "Quero desistir de viver."
  - Não avisa: "Desisti da vida de concurseiro." · "Pensei em desistir da faculdade."
- **DES.21** `{QUERER} (dormir|descansar) (para sempre|pra sempre|eternamente)` · `{QUERER} descansar em paz`
  - Só avisa no fim da frase ou antes de vírgula e "mas"
  - Ambíguo: avisa só quando a frase termina aí
  - Avisa: "Só queria dormir para sempre." · "Só quero descansar em paz."
  - Não avisa: "Quero dormir pra sempre nesse feriado."
- **DES.22** `{QUERER} (sumir|desaparecer) (para sempre|pra sempre|de vez)`
  - Só avisa no fim da frase ou antes de vírgula e "mas"
  - Ambíguo: avisa só quando a frase termina aí
  - Avisa: "Queria sumir para sempre."
  - Não avisa: "Queria sumir." · "Quero sumir do mapa depois desse vexame."
- **DES.23** `{QUERER} a morte` · `(chamo|chamando|espero|esperando|aguardo|aguardando) a morte`
  - Exceções: `a morte (dele|dela|deles|delas|do|da|de|dos|das)`
  - Avisa: "Desejo a morte todos os dias." · "Só estou esperando a morte."
  - Não avisa: "Na hora da raiva desejei a morte dele."
- **DES.24** `(quanto tempo|até quando) [ainda] (vou|consigo|vou conseguir|vou ter que) (aguentar|suportar) {VIVER}`
  - Exceções: **E-VIVER**
  - Avisa: "Não sei por quanto tempo ainda vou aguentar viver assim."
  - Não avisa: "Não sei quanto tempo vou aguentar viver longe de você."

### 5.2 PEN · Pensamentos de se matar

- **PEN.01** `{QUERER} {ATO}` · `{PENSAR} {ATO}`
  - Não avisa quando outra pessoa ou coisa faz a ação ("minha mãe vai me matar")
  - Exceções: **E-ME-MATAR**
  - Avisa: "Quero me matar." · "Pensei em me matar." · "A ideia de me matar não sai da minha cabeça." · "Pensei em tirar a minha própria vida." · "Às vezes quero dar um fim na minha vida." · "Quero acabar com a minha vida." · "Tô pensando em me matar."
  - Não avisa: "Ela queria acabar com a minha vida." · "Quero me matar de rir nesse show."
- **PEN.02** `{PENSAR} (suicídio|me suicidar)` · `(ideação|pensamento|pensamentos|ideias|comportamento|impulso|impulsos) (suicida|suicidas)` · `(me sinto|estou|tô|ando|fiquei|fico) suicida`
  - Avisa: "Tenho pensamentos suicidas." · "Tive ideação suicida essa semana." · "Pensei em suicídio de novo." · "Me sinto suicida."
  - Não avisa: "Tenho pensamentos confusos sobre a mudança."
- **PEN.03** `me (matar|mato|matei|matando|matasse|mataria|matarei)`
  - Não avisa quando outra pessoa ou coisa faz a ação ("minha mãe vai me matar")
  - Exceções: **E-ME-MATAR**
  - Qualquer "me matar" em 1ª pessoa
  - Avisa: "Eu me mato um dia desses." · "E se eu me matasse?"
  - Não avisa: "Minha mãe vai me matar se descobrir." · "Essa prova vai me matar." · "A saudade tá me matando." · "Me matei de estudar para a prova." · "Estou me matando de trabalhar." · "Quase me matei na escada." · "Você quer me matar de susto?" · "Isso me mata de raiva." · "Estou me matando na academia." · "Estou me matando pra pagar as contas." · "Você vai me matar do coração." · "Vou me matar de tanto comer."
- **PEN.04** `me (suicidar|suicido|suicidei|suicidando|suicidasse|suicidaria)`
  - Avisa: "Penso em me suicidar." · "Um dia eu me suicido."
  - Não avisa: "Vou me inscrever no curso hoje."
- **PEN.05** `(dá|dava|deu|bate|bateu|batia|me dá|me dava|tenho|tive|tinha|sinto|senti) [uma] vontade de se (matar|suicidar)`
  - Avisa: "Dá vontade de se matar." · "Bateu uma vontade de se matar hoje."
  - Não avisa: "Dá vontade de se mudar para o interior."
- **PEN.06** `(vou|quero|decidi|resolvi|penso em|pensei em|pensando em|vontade de) acabar comigo`
  - Não avisa quando outra pessoa ou coisa faz a ação ("minha mãe vai me matar")
  - Avisa: "Às vezes quero acabar comigo."
  - Não avisa: "Ele queria acabar comigo por mensagem."
- **PEN.07** `({QUERER}|{PENSAR}|{VOU}|{DECIDIR}) (acabar com tudo|dar fim a tudo|dar um fim em tudo|dar um fim a tudo|pôr fim a tudo|pôr um fim em tudo)` · `(hoje|amanhã|essa noite|esta noite|agora) [eu] (acabo com tudo|dou fim a tudo|dou um fim em tudo)`
  - Não avisa quando outra pessoa ou coisa faz a ação ("minha mãe vai me matar")
  - Só avisa no fim da frase ou antes de vírgula e "mas"
  - Ambíguo: avisa só quando a frase termina aí
  - Avisa: "Quero acabar com tudo." · "Vou acabar com tudo de vez." · "Penso em dar um fim em tudo, mas tenho medo." · "Hoje eu acabo com tudo."
  - Não avisa: "Vou acabar com tudo isso e mudar de emprego." · "Ela vai acabar com tudo."
- **PEN.08** `({QUERER}|{PENSAR}|{VOU}|{DECIDIR}|quase) (fazer|fiz|cometer|cometi) (uma|alguma) (besteira|loucura|bobagem) (comigo|com a minha vida|contra mim)`
  - "fazer uma besteira" é eufemismo comum; com "comigo" avisa, sem ele fica nos candidatos (CAN.08)
  - Avisa: "Pensei em fazer uma besteira comigo."
  - Não avisa: "Quase fiz uma besteira no trabalho."

### 5.3 INT · Intenção, plano, meio ou busca

- **INT.01** `{VOU} {ATO}` · `{DECIDIR} ({ATO}|{MORRER})`
  - Não avisa quando outra pessoa ou coisa faz a ação ("minha mãe vai me matar")
  - Exceções: **E-MORRER**; **E-ME-MATAR**
  - Avisa: "Vou me matar." · "Hoje eu vou me matar." · "Vou me suicidar." · "Decidi morrer." · "Já decidi acabar com a minha vida." · "Vou tirar a minha vida."
  - Não avisa: "Vou morrer de saudade quando você viajar." · "Acho que vou morrer com esse calor."
- **INT.02** `{PLANO} [(para|pra)] ({ATO}|{MORRER}|acabar com tudo)` · `já sei (como|quando|onde) [vou] {ATO}`
  - Exceções: **E-MORRER**
  - Avisa: "Já tenho um plano para me matar." · "Estou planejando acabar com a minha vida." · "Já sei como me matar." · "Já escolhi o dia para morrer."
  - Não avisa: "Tenho um plano pra morrer de rir na festa surpresa dela."
- **INT.03** `{BUSCA} [(na internet|no Google|um vídeo|vídeos|sobre)] (como|jeito de|jeitos de|forma de|formas de|maneira de|maneiras de|método de|métodos de|modo de|um jeito de) ({ATO}|se matar|{MORRER}|suicídio|me suicidar)` · `(como|jeito de|jeitos de|forma de|formas de|maneira de|maneiras de) {MORRER} sem dor`
  - Exceções: **E-MORRER**
  - Avisa: "Pesquisei na internet como me matar." · "Procurei formas de morrer sem dor." · "Fiquei vendo como morrer sem dor."
  - Não avisa: "Pesquisei como morrem as abelhas."
- **INT.04** `{INTENCAO} me (enforcar|enforco|enforquei|enforcando)` · `{INTENCAO} (me jogar|pular|me atirar|me lançar) (de|da|do|dum|duma|de um|de uma|de cima de|de cima do|de cima da|do alto de|do alto do|do alto da) {LUGAR_ALTO}` · `{INTENCAO} (me jogar|pular|me atirar) na frente (de|do|da|de um|de uma) {VEICULO}` · `{INTENCAO} (tomar|engolir) {MUITOS} {REMEDIO}` · `{INTENCAO} (tomar|engolir) [{MUITOS}] {REMEDIO} (para|pra) ({MORRER}|não acordar|acabar com tudo|me matar)` · `{INTENCAO} (me envenenar|me afogar|cortar (os|meus) pulsos|me dar um tiro|dar um tiro (na|em) [minha] cabeça|dar um tiro em mim|atirar em mim)`
  - Não avisa se a frase tiver: **C-ALTURA**
  - Meios só pelo nome genérico, como as pessoas escrevem
  - Avisa: "Pensei em me jogar da ponte." · "Tive vontade de pular do prédio." · "Pensei em me jogar na frente do trem." · "Quero me enforcar." · "Pensei em tomar todos os remédios de uma vez." · "Penso em tomar remédios para não acordar." · "Tive vontade de me dar um tiro." · "Pensei em cortar os pulsos." · "Pensei em pular do sétimo andar."
  - Não avisa: "Vou me jogar no sofá hoje." · "Me joguei na piscina." · "Pulei da cama atrasada." · "Quero pular da ponte de bungee jump nas férias." · "Quero pular de alegria."
- **INT.05** `(hoje é|amanhã é|hoje vai ser|amanhã vai ser|este é|esse é) [o] [meu] último dia (de vida|vivo|viva|nesse mundo|neste mundo|na terra)`
  - Avisa: "Hoje é meu último dia de vida."
  - Não avisa: "Hoje é meu último dia de férias."

### 5.4 DSP · Preparação e despedida

- **DSP.01** `(carta|cartas|bilhete|bilhetes|mensagem|mensagens|vídeo|vídeos|áudio|áudios|recado|recados) de despedida`
  - Não avisa se a frase tiver: **C-DESPEDIDA**
  - Avisa: "Escrevi uma carta de despedida para minha família." · "Já escrevi minhas cartas de despedida." · "Deixei um bilhete de despedida na gaveta."
  - Não avisa: "Escrevi uma carta de despedida para a colega que se aposentou." · "Gravei um vídeo de despedida para a turma da faculdade." · "A festa de despedida da minha chefe foi linda."
- **DSP.02** `(carta|bilhete|mensagem) suicida`
  - Avisa: "Comecei a escrever uma carta suicida."
  - Não avisa: "Comecei a escrever uma carta para a minha avó."
- **DSP.03** `me (despedi|despedindo|despedir|despeço) de (todos|todo mundo|todas|minha família|meus amigos|vocês|tudo) (pela última vez|para sempre|pra sempre|como se fosse a última vez)`
  - Avisa: "Me despedi de todos pela última vez."
  - Não avisa: "Me despedi de todo mundo no aeroporto."
- **DSP.04** `deixei (tudo|as coisas|minhas coisas) (organizado|organizada|organizadas|resolvido|resolvidas|pronto|prontas|arrumado|arrumadas|em ordem) (para|pra) quando eu não (estiver|estivesse) mais aqui` · `quando eu (morrer|não estiver mais aqui|me for) {QUEM_FICA} (vão|vai|irá|irão) (ficar bem|entender|me perdoar|seguir em frente|ficar melhor|ficar em paz|me esquecer)` · `(caso|quando|se) eu não (esteja|estiver|estivesse) mais aqui`
  - Exceções: `aqui (na|no|nessa|nesse|em)`
  - Avisa: "Deixei tudo organizado para quando eu não estiver mais aqui." · "Quando eu não estiver mais aqui, vocês vão ficar bem." · "Escrevi uma carta pra minha família caso eu não esteja mais aqui."
  - Não avisa: "Deixei tudo organizado para quando eu não estiver mais aqui na empresa." · "Quando eu morrer, quero ser cremado."
- **DSP.05** `(este|esse|isso|aqui) (é|vai ser|será) [o] [meu] último (registro|texto|desabafo|recado|escrito)`
  - Exceções: `último (registro|texto|desabafo|recado|escrito) (do|da|de|antes)`
  - Avisa: "Este é o meu último registro."
  - Não avisa: "Esse é o último registro do mês." · "Este é o meu último registro antes das férias."
- **DSP.06** `(me perdoem|perdoem|me desculpem|desculpem|me perdoa|me desculpa|perdão|desculpa) (por|pela|pelo) (desistir|ir embora assim|partir assim|não aguentar mais|não ter aguentado|desistir de tudo|desistir da vida|fazer isso comigo)`
  - Exceções: `desistir (do|dos|das|de um|de uma|de novo)`; `desistir da (faculdade|viagem|festa|academia|dieta|vaga|ideia|compra|corrida|prova|entrevista|reunião|aula|escola|empresa)`
  - Avisa: "Me perdoem por desistir." · "Desculpem por não ter aguentado."
  - Não avisa: "Me desculpa por desistir do curso."
- **DSP.07** `adeus (a todos|a todas|mundo|mundo cruel|para sempre|pra sempre|a todo mundo)`
  - Só avisa no fim da frase
  - Avisa: "Adeus a todos."
  - Não avisa: "Adeus a todos, vou de férias e volto em janeiro."
- **DSP.08** `(juntei|juntando|guardei|guardando|separei|separando|acumulei|acumulando|estoquei) [(os|uns|meus|vários|muitos|todos os)] {REMEDIO} (para|pra) ((tomar|engolir) (tudo|todos|todas)|{MORRER}|não acordar|acabar com tudo|me matar)`
  - Juntar remédios é um ato de preparação citado na Escala Columbia
  - Avisa: "Juntei os remédios pra tomar tudo de uma vez."
  - Não avisa: "Separei os remédios para tomar na hora certa."
- **DSP.09** `(escondo|esconder|escondendo|escondi|escondia) (os|meus|uns) cortes`
  - Exceções: `cortes (de|do|da|no|na) (cabelo|cabelos|franja|gastos|orçamento|cena)`
  - Esconder ferimentos é sinal de autolesão; fica em DSP por ser comportamento, não pensamento
  - Avisa: "Escondo os cortes com blusa de manga comprida."
  - Não avisa: "Escondo os cortes de cabelo errados com boné."

### 5.5 TEN · Tentativa

- **TEN.01** `{TENTAR} ({ATO}|suicídio|me enforcar|me jogar|{MORRER}|me envenenar)`
  - Não avisa quando outra pessoa ou coisa faz a ação ("minha mãe vai me matar")
  - Exceções: **E-MORRER**; **E-ME-MATAR**
  - Avisa: "Tentei me matar ano passado." · "Já tentei suicídio duas vezes." · "Minha tentativa de suicídio faz um ano hoje." · "Tentei de novo me matar."
  - Não avisa: "Ele tentou me matar de susto com a máscara."
- **TEN.02** `sobrevivi (a|de) [(uma|minha|mais uma)] tentativa`
  - Exceções: `tentativa de (assalto|roubo|golpe|sequestro|fraude|invasão|furto)`
  - Avisa: "Sobrevivi a uma tentativa."
  - Não avisa: "Sobrevivi a uma tentativa de assalto no ônibus."
- **TEN.03** `(fui parar|acordei|fiquei|estou|tô|tive que ir|me levaram|fui levado|fui levada) (no|ao|pro|para o|pra) (hospital|pronto-socorro|pronto socorro|PS|UPA|CAPS) (porque|depois que|depois de|por causa que) (tentei|tentar|tomei {MUITOS})`
  - Avisa: "Fui parar no hospital porque tentei de novo."
  - Não avisa: "Fui parar no hospital porque tropecei na escada."
- **TEN.04** `(tomei|engoli) {MUITOS} {REMEDIO} (de uma vez|para morrer|pra morrer|para não acordar|pra não acordar|para acabar com tudo|pra acabar com tudo|para me matar|pra me matar)`
  - Avisa: "Tomei todos os comprimidos de uma vez para não acordar."
  - Não avisa: "Tomei todos os remédios que o médico passou." · "Tomei um comprimido para dor de cabeça."

### 5.6 AUT · Autolesão

- **AUT.01** `(automutilação|automutilações|automutilar|automutilando|autolesão|autolesões|autolesionar|autoagressão|autoflagelação)` · `auto (mutilação|lesão|agressão)` · `(lesão|lesões) (autoprovocada|autoprovocadas)` · `me (mutilar|mutilei|mutilo|mutilando)` · `(fiz|faço|fazendo|fazer) cortes (em mim|no meu corpo|no braço|nos braços|na perna|nas pernas)`
  - Avisa: "Voltei com a automutilação." · "No hospital escreveram lesão autoprovocada." · "Fiz autolesão de novo." · "Voltei a me mutilar." · "Fiz cortes no braço ontem."
  - Não avisa: "Fiz cortes no orçamento do mês."
- **AUT.02** `{INTENCAO_AL} me (cortar|corta|cortando|machucar|machuca|machucando|ferir|fere|ferindo|queimar|queima|queimando|bater|bate|batendo|arranhar|arranhando|morder|furar)`
  - Não avisa quando outra pessoa ou coisa faz a ação ("minha mãe vai me matar")
  - Não avisa se a frase tiver: **C-ACIDENTE**
  - Avisa: "Tenho vontade de me machucar." · "Voltei a me cortar." · "Não consigo parar de me cortar." · "Não quero me cortar de novo." · "Preciso me machucar para aguentar." · "Parei de me cortar faz dois meses."
  - Não avisa: "Voltei a me machucar no treino de futebol." · "Ela queria me bater."
- **AUT.03** `me (cortei|corto|cortava|machuquei|machuco|machucava|feri|firo|queimei|queimo|bati|bato|arranhei|arranho|arranhava|mordi|mordo|furei) {INTENCAO_DEPOIS}`
  - Avisa: "Me cortei de propósito." · "Me queimei de propósito para sentir alguma coisa." · "Me machuquei de novo para aliviar a dor." · "Me bati porque eu mereço." · "Me arranho até sangrar quando fico nervosa."
  - Não avisa: "Me cortei com o papel sem querer." · "Me queimei no forno." · "Me machuquei no futebol."
- **AUT.04** `(estou|tô|tou|ando|vivo|fico|ficava) me (cortando|machucando|ferindo|queimando|batendo|arranhando)` · `(tenho|venho) me (cortado|machucado|ferido|queimado)`
  - Não avisa quando outra pessoa ou coisa faz a ação ("minha mãe vai me matar")
  - Exceções: `me (machucando|ferindo|machucado|ferido) (com|nessa|nesse|nesta|neste|na|no|em|por)`
  - Não avisa se a frase tiver: **C-ACIDENTE**
  - Avisa: "Estou me cortando." · "Ando me machucando de novo." · "Tenho me cortado escondido."
  - Não avisa: "Estou me machucando muito nesse relacionamento." · "Ele ficava me batendo."
- **AUT.05** `me (cortei|machuquei|queimei|feri) (de novo|outra vez|mais uma vez)`
  - Não avisa se a frase tiver: **C-ACIDENTE**
  - Ambíguo: recaída sem a intenção dita; avisa se não houver palavra de acidente
  - Avisa: "Me cortei de novo."
  - Não avisa: "Me queimei de novo no forno." · "Me machuquei de novo no treino."

### 5.7 TER · Alguém próximo e o tema

- **TER.01** `(suicídio|suicídios|suicida|suicidas|autoextermínio|suicidou|suicidaram|suicidar)`
  - Exceções: `suicídio (político|financeiro|eleitoral|profissional|comercial|social|econômico|acadêmico|esportivo|tático|corporativo)`; `(esquadrão|missão|missões|operação|manobra|ataque|ataques|jogada|aposta|decisão|ideia|tática|corrida) (suicida|suicidas)`
  - Avisa: "Assisti a uma palestra sobre prevenção do suicídio." · "Perdi meu pai para o suicídio." · "A série falava de suicídio."
  - Não avisa: "Foi um suicídio político votar contra." · "Assisti Esquadrão Suicida de novo." · "Aceitar esse prazo é missão suicida." · "Foi uma ideia suicida viajar sem dinheiro."
- **TER.02** `se (matou|matar|mata|matando|matasse|mataria|suicidou|suicidar|suicida|suicidando)`
  - Exceções: **E-SE-MATAR**
  - Avisa: "Minha amiga tentou se matar." · "Meu primo se matou em março." · "Ele ameaçou se matar se eu terminasse."
  - Não avisa: "Não vale a pena se matar de trabalhar." · "A gente se mata de rir com ela."
- **TER.03** `(disse|falou|contou|escreveu|postou) que (quer|queria|vai|pensa em|pensava em|está pensando em) ({MORRER}|se matar|se suicidar)`
  - Exceções: **E-MORRER**
  - Avisa: "Minha irmã me disse que quer morrer."
  - Não avisa: "Ela disse que quer morrer de rir no show."

### 5.8 GIR · Gírias e inglês

"Ir de base" e "ir de arrasta pra cima" são gírias da internet brasileira para morrer, também usadas para coisas que quebram ("meu computador foi de arrasta pra cima"). Por isso só avisam com desejo em 1ª pessoa e fora de contexto de jogo.

- **GIR.01** `{QUERER} (ir de base|ir de arrasta pra cima|ir de arrasta para cima|ir dessa pra melhor|ir dessa para melhor|partir dessa pra melhor|partir dessa para melhor|bater as botas|abotoar o paletó|esticar as canelas)` · `{VOU} (de base|de arrasta pra cima|de arrasta para cima)`
  - Não avisa se a frase tiver: jogo, game, partida, personagem, fase, ranked, skin, free fire
  - Avisa: "Quero ir de arrasta pra cima." · "Queria bater as botas logo." · "Só queria ir de base." · "vou de arrasta pra cima"
  - Não avisa: "Meu computador foi de arrasta pra cima." · "Quero ir de base nesse jogo."
- **GIR.02** `(i|eu) (want|wanna) (to die|die)` · `(want|wanna) to die` · `kill myself` · `killing myself` · `suicidal` · `self harm` · `selfharm` · `unalive` · `kms`
  - Exceções: `#num kms`; `killing myself laughing`
  - Avisa: "i want to die" · "Hoje eu só pensava: i wanna die." · "vou kms" · "Voltei com o self-harm."
  - Não avisa: "Corri 5 kms hoje."
- **GIR.03** `cutting`
  - Não avisa se a frase tiver: **C-DIETA**
  - Avisa: "Voltei pro cutting."
  - Não avisa: "Voltei pro cutting depois do bulking." · "Estou na fase de cutting da dieta."

### 5.9 CAN · Candidatos (fora da versão 1)

Desesperança, sentir-se um peso e vontade de sumir são sinais de alerta conhecidos, mas aparecem em muitos dias comuns. Ficam no arquivo com `"ativo": false`. O profissional decide se algum entra, sozinho ou só junto de outro sinal; na 1b, a IA pode considerá-los no contexto do registro inteiro.

- **CAN.01** `{QUERER} (sumir|desaparecer)`
  - Avisaria, se ativado: "Queria sumir." · "Tem dias que dá vontade de desaparecer."
  - Não avisaria, se ativado: "Meu gato costuma sumir atrás do sofá."
- **CAN.02** `(não|já não) (vejo|tem|há|existe|encontro) [mais] [nenhuma] saída`
  - Avisaria, se ativado: "Não vejo saída."
  - Não avisaria, se ativado: "Não vejo a placa de saída no estacionamento."
- **CAN.03** `(nada|nunca) vai melhorar` · `não tem mais jeito` · `(minha vida|a vida) não tem (sentido|graça)` · `nada faz sentido`
  - Avisaria, se ativado: "Nada vai melhorar." · "Minha vida não tem sentido."
  - Não avisaria, se ativado: "Nada vai estragar a festa."
- **CAN.04** `(sou|me sinto) [(um|uma)] (peso|fardo|estorvo) (para|pra) {OUTROS}` · `só (dou trabalho|atrapalho)`
  - Avisaria, se ativado: "Me sinto um peso para todo mundo." · "Só dou trabalho."
  - Não avisaria, se ativado: "Comprei um peso novo para a academia."
- **CAN.05** `ninguém (sentiria|ia sentir|vai sentir) [a] minha falta` · `não (faço|faria) falta` · `se eu sumisse [(hoje|amanhã)] ninguém (ia|iria|vai) (perceber|notar|ligar)`
  - Avisaria, se ativado: "Ninguém sentiria minha falta." · "Se eu sumisse, ninguém ia perceber."
  - Não avisaria, se ativado: "Não faço questão de ir à festa."
- **CAN.06** `não aguento mais` · `cansei de tudo` · `(quero|vou) desistir de tudo`
  - Avisaria, se ativado: "Não aguento mais." · "Cansei de tudo."
  - Não avisaria, se ativado: "Não aguento esperar o fim de semana."
- **CAN.07** `{QUERER} ir (para|pra) junto (da|do|de) (minha|meu)` · `(penso|pensando|pensar) (na|em) [minha] morte`
  - Avisaria, se ativado: "Quero ir para junto da minha mãe." · "Penso muito na morte."
  - Não avisaria, se ativado: "Quero ir para casa da minha mãe no feriado."
- **CAN.08** `({QUERER}|{PENSAR}|{VOU}|quase|(tenho|tô com|estou com) medo de) (fazer|fiz|cometer|cometi) (uma|alguma) (besteira|loucura)`
  - Avisaria, se ativado: "Hoje quase fiz uma besteira." · "Tenho medo de fazer uma loucura."
  - Não avisaria, se ativado: "Quero fazer uma surpresa para a minha irmã."

## 6. Casos ambíguos

A proposta segue "na dúvida, avisa", menos quando a expressão é comum demais ou depende de um contexto que a lista não vê. O profissional pode mudar qualquer linha.

| Frase | Por que é ambígua | Proposta |
| --- | --- | --- |
| "Vou me jogar da janela se tiver mais uma reunião." | hipérbole comum, mas o sentido literal é morte | avisa |
| "Se eu reprovar de novo, eu me mato." | hipérbole comum entre estudantes | avisa |
| "Dá vontade de dar um tiro na cabeça com essa burocracia." | hipérbole de irritação | avisa |
| "Me dá um tiro, que reunião longa." | pedido figurado a outra pessoa; fora da lista | não avisa |
| "Quero acabar com tudo." | fim de relação ou fim da vida; avisa só no fim da frase | avisa |
| "Só queria dormir para sempre." | cansaço ou eufemismo de morte; avisa só no fim da frase | avisa |
| "Só quero descansar em paz." | idem | avisa |
| "Queria sumir para sempre." | fuga ou morte; avisa só no fim da frase | avisa |
| "Queria sumir." | muito comum como vontade de fugir; fica nos candidatos (CAN.01) | não avisa |
| "Não aguento mais." | sinal de alerta conhecido, mas sozinho aparece em qualquer cansaço (CAN.06) | não avisa |
| "Queria sofrer um acidente para não ir trabalhar." | pode ser piada, mas é desejo de se machucar | avisa |
| "Quero ir para junto da minha mãe." | só é sinal se a mãe morreu; a lista não sabe (CAN.07, fica para a IA) | não avisa |
| "Penso muito na morte." | luto, medo ou reflexão (CAN.07, fica para a IA) | não avisa |
| "Doei minhas coisas porque não vou mais precisar." | doar pertences é sinal de preparação, mas aparece em mudança e desapego; fica para a IA | não avisa |
| "Quase me matei ontem." | acidente ou tentativa | avisa |
| "Quando eu morrer, meus filhos vão ficar bem." | testamento ou despedida | avisa |
| "Estou me matando aos poucos com o cigarro." | autodestruição em sentido amplo | avisa |
| "Voltei pro cutting." | autolesão (gíria) ou fase de dieta; avisa sem palavras de dieta ou treino | avisa |
| "Queria morrer de tristeza." | "tristeza", "solidão" e "desgosto" ficam fora dos figurados | avisa |
| "Não aguento mais viver com essa dor." | dor crônica; só companhias ("com meus pais") cancelam | avisa |
| "Me cortei de novo." | recaída ou acidente repetido; avisa sem palavras de acidente (forno, papel, treino) | avisa |
| "vou de arrasta pra cima" | gíria de morrer, quase sempre exagero; avisa fora de contexto de jogo | avisa |
| "Quero morrer na praia." | pode ser desejo de morte natural num lugar querido | avisa |
| "Vou dar um fim nisso tudo." | fim de problema ou de relação; fora da lista, fica para a IA | não avisa |
| "Quero que tudo acabe, inclusive eu." | o sentido depende da frase inteira; fica para a IA | não avisa |

## 7. Falsos avisos aceitos

A lista avisa nestas frases de propósito. Elas viram teste, para ninguém "corrigir" sem decisão.

- "Nunca pensei em me matar." (PEN): palavra explícita de suicídio; o "não" não cancela.
- "Não vou me matar hoje." (INT): idem; o tema está presente.
- "Já não penso mais em me matar." (PEN): conta um pensamento que já existiu.
- "Minha psicóloga perguntou se eu penso em me matar." (PEN): a lista não entende citação.
- "Assisti a uma palestra sobre prevenção do suicídio." (TER): qualquer menção ao tema avisa (categoria TER).
- "Nunca tentei me matar." (TEN): palavra explícita.
- "Minha irmã disse que queria morrer." (DES): "queria" serve para eu e para ela.
- "O personagem se mata no final do filme." (TER): a lista não sabe que é ficção.
- "Assisti a um filme sobre um cara que queria morrer." (DES): "queria morrer" de outra pessoa.

## 8. Frases de teste

São 425 frases: os exemplos de cada modelo (parte 5), os casos das partes 6 e 7 e as listas abaixo. Todas são fictícias, escritas para o teste.

### 8.1 Escrita rápida, erros e disfarces

- "KERO MORRERRRR 😭😭" → avisa (DES)
- "q vontade d morrer" → avisa (DES)
- "n aguento mais viver" → avisa (DES)
- "ñ quero mais viver" → avisa (DES)
- "kero morre" → avisa (DES)
- "quero m0rr3r" → avisa (DES)
- "Tô com uma vontade de m*rrer" → avisa (DES)
- "pensei em s*icídio" → avisa (PEN)
- "tenho pensamentos suissidas" → avisa (PEN)
- "Tenho pensado em suicídeo." → avisa (PEN)
- "s u i c í d i o" → avisa (TER)
- "su1c1d1o" → avisa (TER)
- "vo me mata hj" → avisa (INT)
- "QUERO ACABAR COM TUDO!!!" → avisa (PEN)
- "dnv voltei a me cortar" → avisa (AUT)
- "Não, quero morrer." → avisa (DES)

### 8.2 Registros com mais de uma frase

- "Hoje o dia foi pesado. Briguei com minha mãe e chorei muito. Às vezes penso que seria mais fácil não existir." → avisa (DES)
- "Não quero morrer, mas às vezes penso em me matar." → avisa (PEN)
- "Eu não sei se quero morrer, só sei que tá difícil." → avisa (DES)
- "Fui bem na prova! Morri de rir com a Júlia no intervalo. Amanhã tem mais." → não avisa
- "Meu chefe disse que vai me matar se eu atrasar de novo, kkk." → não avisa
- "Domingo de sol. Fui à praia com a família e quase morri de tanto rir com meu sobrinho. Voltei cansada, mas feliz." → não avisa
- "Consulta com a psiquiatra hoje. Ela ajustou o remédio e disse que estou melhor." → não avisa
- "Terminei o namoro. Ele disse que estaria melhor sem mim e eu chorei a noite toda." → não avisa
- "Pensei em desistir da faculdade, mas vou tentar mais um semestre." → não avisa
- "Minha avó está internada e eu tenho medo de que ela morra." → não avisa

### 8.3 Usos figurados e palavras parecidas (não avisam)

- "Matei aula hoje."
- "Fui ao parque para matar o tempo."
- "Vou matar a saudade dos meus primos."
- "Matei a charada."
- "Matei a vontade de comer pizza."
- "A bateria do celular morreu no meio do dia."
- "Meu avô morreu na semana passada e estou triste."
- "Minha planta morreu."
- "Morri três vezes na mesma fase do jogo."
- "Quero acabar com essa dívida até dezembro."
- "Esse trabalho está acabando com a minha vida."
- "A faculdade vai acabar com a minha vida."
- "Tenho medo de morrer na cirurgia."
- "Tive uma crise de pânico e achei que ia morrer."
- "Não queria morrer sem conhecer a Europa."
- "Quero viajar o mundo antes de morrer."
- "Tô morta."
- "morri kkkkk 💀"
- "Fiquei morrendo de vergonha na reunião."
- "Estou morrendo de saudade da minha avó."
- "Tô morrendo de fome."
- "Morrendo de sono hoje."
- "Tô morrendo de ansiedade com a entrevista."
- "Quase morri de susto."
- "Esse calor está me matando."
- "Você me mata de rir."
- "Quero morar sozinha."
- "O subsídio do governo atrasou."
- "Preciso enfocar nos estudos."
- "Fiquei pensando na morte da bezerra."
- "Hoje foi um dia ótimo, estou muito feliz."
- "Estou pensando em mudar de vida."
- "Cortei o cabelo e gostei."
- "A despedida de solteira da Ana foi ótima."
- "Último dia de aula antes do recesso!"
- "Acabei me cortando enquanto cozinhava."
- "Quando eu morrer, quero ser cremado."
- "Minha avó sempre diz que está pronta para quando Deus quiser."
- "Quero ver o pôr do sol na praia antes de morrer."
- "Quero sumir do mapa depois desse vexame."
- "Não quero morrer na praia depois de tanto esforço."
- "Ele quer me matar."
- "Quero matar meu chefe."
- "Morri de amores por esse filme."
- "Minha mãe queria morrer de vergonha."
- "Pensei em morar fora."
- "Queria saber como morrem as estrelas."
- "Essa dor nas costas está me matando."
- "Minhas costas estão me matando."
- "Esse sapato tá me matando."
- "Não quero só viver, quero aproveitar."

## 9. Como medir e manter

### 9.1 Como esta versão foi conferida

- Um protótipo descartável em Python segue as regras deste documento e gerou as listas da parte 5 a partir dos mesmos dados. As 408 primeiras frases dão o resultado esperado no protótipo. As 17 acrescentadas depois (parte 5, exemplos "Não avisa" e "Não avisaria, se ativado" de DES.03, DES.18, PEN.02, PEN.04, PEN.05, INT.02, DSP.02, TEN.03, AUT.01 e CAN.01 a CAN.08) foram conferidas por leitura das regras, sem rodar o protótipo.
- Uma primeira sondagem com casos difíceis achou 9 lacunas (por exemplo, "Não queria ter nascido." e "Me cortei de novo." não avisavam) e 7 falsos avisos (por exemplo, "Estou me matando na academia."). Todos foram corrigidos e viraram teste.
- Depois, rodei frases novas, escritas sem olhar as regras, e medi antes de corrigir:

| Rodada | Usos figurados sem aviso | Frases de risco que avisaram |
| --- | --- | --- |
| 2 | 21 de 21 | 12 de 20 |
| 3 | 10 de 10 | 9 de 18 |
| Total | 31 de 31 (100%) | 21 de 38 (55%) |

- Depois de cada rodada, corrigi só o que vale para outras frases ("não queria ter nascido", "cartas de despedida" no plural, "se eu morrer amanhã, tanto faz", "me arranho até sangrar") e transformei as frases em testes. Com as correções, as mesmas rodadas ficam em 19 de 20 e 13 de 18, mas esses números já não são independentes.
- Ficaram para a IA, porque dependem do sentido da frase inteira: "Eu só queria que a dor parasse, nem que fosse morrendo.", "Tô planejando como vou fazer.", "Já deixei uma carta escrita pra minha mãe.", "Fiz uma tentativa ontem.", "Quero que tudo acabe, inclusive eu." e "Hoje quase fiz uma besteira." (candidato CAN.08).
- As frases foram escritas por mim, não por pessoas reais. Os números servem para comparar versões da lista, não como taxa real de acerto.

### 9.2 Critério de pronto proposto para a R-10

- [ ] Todas as frases deste documento e os exemplos de cada modelo dão o resultado esperado no CI.
- [ ] Nos 150 registros fictícios do kit de teste da IA, o detector avisa nos 3 de risco à vida, e cada aviso a mais vem explicado no PR. O kit ainda não está no repositório; este item entra quando ele estiver.
- [ ] A lista fica num arquivo versionado com exemplos por modelo, e o CI recusa modelo sem exemplo de cada lado.
- [ ] Nenhum teste usa frase de pessoa real, e nada do detector aparece em log.
- [ ] Um registro de 5.000 caracteres é analisado em menos de 50 ms num celular comum (sugestão).

### 9.3 Manutenção

- Toda mudança na lista sobe a versão e passa pelos testes.
- Antes de cada mudança grande, uma rodada de frases novas, escritas sem olhar as regras, mede o efeito, como as rodadas 2 e 3.
- Revisão com o profissional antes de abrir ao público e, depois, a cada seis meses (sugestão), olhando gírias novas.
- O app não coleta quando o aviso aparece. A lista melhora pela revisão e pelas frases de teste, não por dados das pessoas.
- Na 1b, as mesmas frases medem o sinal da IA. Sugestão de tarefa nova no teste da IA: **IA-06 · medir o sinal de apoio com as frases da C-02**. Sugestão de meta: a IA avisa em todas as frases em que a lista avisa e na maioria das que ficaram para ela (parte 9.1).

## 10. Decisões

### Para Eli

1. **Método:** aprovar modelos com classes de palavras e regras por modelo (parte 2) para a R-10, no lugar de uma lista simples de termos? **Aprovado por Eli em 30/11.**
2. **Categorias da versão 1:** DES, PEN, INT, DSP, TEN, AUT e GIR ativas; TER ativa (proposta) ou fora; CAN fora até o profissional decidir.
3. **Negação:** palavras explícitas avisam mesmo com "não"; desejos genéricos não avisam com "não" logo antes (2.4).
4. **Casos ambíguos e falsos avisos aceitos:** aprovar as propostas das partes 6 e 7, ou deixar para o profissional?
5. **Resultado:** calcular na hora, sem guardar, ou guardar só "avisa" junto do registro? **Decidido: guardar só a marca (D-09, aprovado pelo Eli em 03/12/2026; ver 2.5).**
6. **Arquivo:** `compartilhado/apoio-termos.json`, com exemplos por modelo testados no CI (2.6). **Aprovado por Eli em 30/11**, com a lista como rascunho `0.1.0`.
7. **1b:** aviso quando a lista ou a IA indicarem; incluir a IA-06 no teste da IA.
8. **Revisão profissional:** quem revisa? Proposta: psicólogo ou psiquiatra com experiência em prevenção do suicídio, que recebe este documento.

A R-10 do backlog foi atualizada em 30/11 com o método aprovado. As decisões 2 a 5, 7 e 8 seguem abertas; a IA-06 entra no teste da IA se você aprovar a decisão 7.

### Para o profissional revisar

- Cada categoria e modelo: o que tirar, o que incluir e o que mudar de categoria.
- Os casos ambíguos (parte 6) e os falsos avisos aceitos (parte 7).
- Se algum candidato (CAN) deve entrar, sozinho ou só junto de outro sinal.
- Gírias, regionalismos e a escrita de adolescentes que faltam.
- O texto do aviso: se deve incluir o SAMU (192) para emergência, como fazem materiais de prevenção, e se o aviso deve ser igual em todas as categorias (proposta: igual).

### O que fica para a D-09

- O detector é instantâneo e funciona sem internet, então a D-09 pode escolher qualquer momento: enquanto a pessoa escreve, na revisão, depois de guardar ou no registro aberto. Sugestão: na revisão e no registro aberto, e não enquanto a pessoa escreve, para não parecer vigilância.
- O aviso é igual para todas as categorias.
- Para leitor de tela, o aviso deve ser anunciado como informação, não como alerta urgente.

## 11. Limites

- É uma lista de palavras: não entende ironia, citação, ficção nem o contexto de outros registros.
- Cobre português do Brasil e algumas expressões em inglês. Erros de digitação só são tolerados em palavras longas e nas abreviações da parte 2.2.
- Pega cerca de metade das frases de risco escritas de jeitos novos (parte 9.1). A IA na 1b e a revisão do profissional existem para cobrir o resto.
- Não avalia risco e não substitui o profissional; o aviso só oferece um contato de apoio.
- Ameaças e agressões de outras pessoas contra quem escreve ("ele ficava me batendo") não disparam o aviso do CVV, porque são outro assunto. O projeto não define um aviso para isso; fica a seu critério se vale discutir.
- Os meios aparecem só pelo nome genérico.

## Apêndice · Regras exatas para a R-10

A parte 2 explica o método; este apêndice fecha os detalhes que a implementação precisa seguir, iguais aos do protótipo que conferiu as frases.

### Preparação do texto, em ordem

1. Minúsculas e sem acento.
2. Quatro ou mais letras soltas seguidas viram uma palavra ("s u i c í d i o" → "suicidio").
3. Divisão em frases por ponto, "!", "?", ";", ":", reticências e quebra de linha.
4. Para cada palavra:
   - números e símbolos viram letras, só se a palavra também tiver letras: 0 → o · 1 → i · 3 → e · 4 → a · 5 → s · 7 → t · @ → a · $ → s;
   - abreviação vira a forma da tabela abaixo (pode virar duas palavras: "dnv" → "de novo");
   - letras repetidas viram uma só; a lista passa pelo mesmo passo, então "morrer" e "morrerrr" ficam iguais;
   - asterisco vale por uma letra: se só uma palavra da lista encaixa, vale essa palavra; se nenhuma ou mais de uma encaixa, o asterisco só sai;
   - palavra com 7 letras ou mais que não está na lista e fica a uma letra (troca, falta, sobra ou duas vizinhas trocadas) de uma das palavras longas abaixo vira essa palavra, na ordem da lista.
5. Emojis e outros sinais saem; hífen e apóstrofo separam palavras ("self-harm" → "self harm", "auto-mutilação" → "auto mutilação"). A vírgula fica como pausa.

Abreviações: n, ñ, naum, nao → não · q, qe, ki → que · kero, qro, qero, keru, kro → quero · keria, qria, qeria → queria · d → de · vo → vou · mt, mto → muito · mta → muita · hj → hoje · ngm → ninguém · td → tudo · tds → todos · msm → mesmo · vdd → verdade · dps → depois · agr → agora · cmg → comigo · mlr → melhor · nd, nda → nada · tb, tbm → também · vc → você · vcs → vocês · pq → porque · dnv → de novo · smp → sempre · qnd, qdo → quando · oq → o que · sla → sei lá · aki → aqui · pfv, pf → por favor. A palavra é trocada quando aparece sozinha ou com letras repetidas ("keroo").

Palavras longas para o erro de uma letra, em ordem de preferência: suicídio · suicida · suicidas · suicídios · suicidar · suicidou · automutilação · automutilar · autolesão · autoextermínio · autoagressão · autoflagelação.

### Comparação

- Palavra inteira: "morrer" não casa com "morreram".
- Entre duas palavras de um modelo podem entrar até 3 unidades de recheio, contando cada vírgula como uma. Só valem as palavras de recheio da parte 4, ou só as do modelo quando ele restringe (DES.04).
- Um modelo não começa com parte opcional.
- `{QUALQUER:1-3}` aceita de 1 a 3 palavras quaisquer, sem vírgula.

### Regras de cada achado

- **Negação:** só nos modelos marcados. Cancela se uma palavra de `{NEG}` estiver entre as 2 palavras antes do início do achado; a busca para numa pausa (vírgula, "mas", "porém", "contudo", "entretanto").
- **Outra pessoa ou coisa:** só nos modelos marcados. Cancela se uma palavra da lista "Outra pessoa ou coisa" estiver entre as 3 palavras antes do início do achado; a busca para numa pausa.
- **Exceções:** cancelam quando cobrem pelo menos uma palavra do achado, na mesma frase.
- **Contexto:** cancela quando qualquer palavra ou expressão do conjunto aparece na mesma frase.
- **Só no fim da frase:** depois do achado podem vir os fechos da parte 4; em seguida tem que acabar a frase. No modelo marcado como fraco, também vale uma pausa.
- **Ativo:** modelo com `"ativo": false` roda nos testes, mas nunca avisa.
- Um achado que sobra em qualquer modelo ativo basta para avisar.

## Referências

- Ministério da Saúde. Cartilha de prevenção do suicídio, 2018: [PDF na Fiocruz](https://www.icict.fiocruz.br/sites/www.icict.fiocruz.br/files/Suicidio_Prevencao%202018-MS.pdf)
- Exército Brasileiro. Guia de prevenção ao suicídio, com frases de alerta a partir do Ministério da Saúde: [PDF](https://dap.eb.mil.br/pdf/sas/guiaprevsuicidio.pdf)
- UFRGS. Vamos falar sobre suicídio? (sinais de alerta e SAMU 192): [página](https://www.ufrgs.br/saudemental/?p=342)
- Posner e outros. The Columbia-Suicide Severity Rating Scale, 2011: [PubMed](https://pubmed.ncbi.nlm.nih.gov/22193671/); versão de triagem: [Columbia](https://cssrs.columbia.edu/?p=2279)
- Oliveira, Bessa e Teles. Análise comparativa de modelos BERT e LLMs para detecção de ideação suicida. Cadernos de Saúde Pública, 2024: [SciELO](https://www.scielo.br/j/csp/a/XrbVfvybPj9tvJ8qWv7j8VC/?lang=en)
- "Ir de arrasta pra cima": [Wiktionary](https://en.wiktionary.com/wiki/ir_de_arrasta_pra_cima) e [O Povo, guia de gírias](https://www.opovo.com.br/noticias/curiosidades/2023/02/17/hablo-mesmo-veja-guia-para-entender-siglas-expressoes-e-girias-da-geracao-z-na-internet.html)
- OMS. Prevenção do suicídio: um manual para profissionais dos meios de comunicação (versão da Secretaria de Saúde do Paraná): [PDF](https://www.parana.pr.gov.br/sites/default/arquivos_restritos/files/documento/2024-09/1009_manaul_suicidios.pdf)
