# Livre Arbítrio — Versões futuras

27/11/2026 · Eli · mapeado pelo Claude

Ideias de Eli para depois da fase 1. **Nada daqui entra no backlog da fase 1**, exceto a preparação indicada na seção 2. Cada ideia tem o que já está decidido, os conflitos com as regras e decisões atuais e as perguntas que precisam de resposta antes de desenhar.

A mudança da logo para a sigla L.A, pedida no mesmo dia, entra já na fase 1 e fica registrada em "Livre Arbítrio — Identidade visual".

## 1. Compartilhar registros nas redes sociais

**Pedido de Eli (27/11):** compartilhar registros nos stories do Instagram, no status do WhatsApp e em mensagens do WhatsApp.

### Como se encaixa na arquitetura atual

- Os registros ficam só no aparelho e o servidor não guarda conteúdo. O compartilhamento mantém isso: a imagem é gerada no próprio aparelho e entregue ao menu de compartilhar do sistema, sem passar pelo servidor e sem link público para o registro.
- No site, o caminho é o menu de compartilhar do navegador (que não existe em todos os navegadores de computador; nesses casos, baixar a imagem). Integração direta com os stories tende a exigir o app nativo. O que cada plataforma permite deve ser conferido quando a funcionalidade for desenhada, porque essas regras mudam.
- A imagem leva a marca L.A, o que faz do compartilhamento também um canal de divulgação.

### Conflitos e cuidados

- **Dados sensíveis (LGPD):** compartilhar é um ato da própria pessoa, mas o app precisa evitar exposição sem querer: prévia obrigatória antes de enviar, a pessoa escolhe o que vai na imagem e, por padrão, sem o texto do registro.
- **Pilares com cadeado:** um pilar que a pessoa mantém fechado não deveria aparecer na imagem sem ela escolher.
- **Regras do produto:** a imagem não pode trazer conselho, opinião ou julgamento; Leve e Pesado continuam sendo peso emocional, não "escolha certa ou errada".
- **Menores:** entra na lista da revisão jurídica (J-01), por causa do ECA Digital.
- **Aviso de apoio (CVV):** decidir se um registro que disparou o aviso pode ser compartilhado.

### Perguntas em aberto

1. O que pode ser compartilhado: um registro, as baterias principais, o dia do calendário, a Evolução da semana ou do mês?
2. O texto do registro pode ir na imagem? E a descrição neutra da IA?
3. A imagem leva um link ou convite para o app?
4. Formatos: só vertical (stories e status) ou também quadrado (mensagens e feed)?

## 2. Pilares criados e configurados pela pessoa

**Pedido de Eli (27/11):** permitir que a pessoa crie e configure pilares.

**Decisões de Eli (27/11):**

- Os pilares base podem ser alterados e ajustados: a pessoa poderá personalizá-los.
- Os registros antigos são inalteráveis e só podem ser apagados: não é possível tirar um pilar de um registro antigo.
- Se um pilar for removido, ele continua nos registros antigos, como uma lembrança.

### Conflitos com as decisões atuais

- **Registros não podem ser editados.** Se a pessoa renomear ou apagar um pilar já usado, os registros antigos mudariam de sentido. Resolvido pela decisão de Eli (27/11): um pilar alterado ou removido continua nos registros antigos como foi marcado; para isso, o registro guarda o nome do pilar como era no momento em que foi feito.
- **Catálogo fixo e versionado (R-01):** hoje os 7 pilares estão no catálogo compartilhado entre app e API. Pilares da pessoa ficariam num catálogo próprio, no aparelho.
- **IA:** a IA não escolhe pilar (a pessoa escolhe), mas lê os pilares como contexto. O nome de um pilar criado pela pessoa é texto dela e precisa ser tratado como dado, igual ao texto do registro.
- **Regras de conflito das partes (Ideação, 17/11):** valem para os 7 pilares fixos; pilares novos não teriam texto de ajuda revisado.
- **Exportar e importar:** o arquivo passaria a levar os pilares da pessoa.

### Preparação já na fase 1 (proposta do Claude; segue a decisão de Eli de 27/11)

- Em `registro_pilar`, guardar o pilar e a parte por um identificador estável (ex.: `lazer` e `lazer.descanso`), nunca pelo nome exibido. Assim, pilares da pessoa entram depois sem migrar registros. Está no backlog, em "Propostas que o Claude Code segue".

### Perguntas em aberto

1. Pilares novos têm partes? A pessoa cria as partes?
2. Existe um limite de pilares?
3. O pilar criado escolhe um ícone de uma lista?
