// Textos aprovados no D-06 (docs/desenhos/D-06/LEIAME.md, "Textos aprovados").
export const textos = {
  titulo: 'Privacidade e dados',
  aviso: 'O Livre Arbítrio não é terapia e não substitui um psicólogo.',
  grupoDoAparelho: 'Neste aparelho',
  exportar: 'Exportar diário',
  importar: 'Importar diário',
  instalar: 'Instalar na tela inicial',
  instalado: 'Instalado na tela inicial',
  grupoDaAparencia: 'Aparência',
  ajudaDaAparencia: 'Automático segue o tema do aparelho.',
  automatico: 'Automático',
  claro: 'Claro',
  escuro: 'Escuro',
  apagar: 'Apagar o diário inteiro',
  voltar: 'Privacidade e dados',
  tituloDaConfirmacao: 'Apagar o diário inteiro?',
  oQueAcontece: [
    'Todos os registros guardados neste aparelho serão apagados.',
    'Não há como desfazer nem recuperar.',
    'Arquivos que você exportou antes não são apagados.',
    'Depois, o app volta à tela de boas-vindas.',
  ],
  copiaAntes: 'Para guardar uma cópia, ',
  copiaLink: 'exporte o diário',
  copiaDepois: ' antes.',
  rotuloDoCampo: 'Para confirmar, digite APAGAR',
  palavraDeConfirmacao: 'APAGAR',
  erroDoCampo: 'Digite APAGAR para confirmar.',
  // Aprovado pelo Eli em 15/12/2026 (D-06).
  erroAoApagar: 'Não foi possível apagar o diário. Tente novamente.',
  cancelar: 'Cancelar',
  apagarDiario: 'Apagar o diário',
  textoDeExportar:
    'O arquivo traz o diário inteiro deste aparelho. Serve como cópia de segurança e para levar o diário a outro aparelho, pelo Importar diário.',
  avisoDaSenha:
    'O arquivo não tem senha: quem tiver o arquivo consegue ler os seus registros. Guarde em um lugar seguro.',
  rotuloDoNomeDoArquivo: 'Nome do arquivo',
  baixarArquivo: 'Baixar arquivo',
  arquivoGerado: 'Arquivo gerado',
  procure: (nome: string) => `Procure ${nome} nos downloads do aparelho.`,
  arquivoNaoGerado: 'O arquivo não foi gerado',
  nadaMudou: 'Nada mudou no diário. Tente de novo.',
  textoDeImportar:
    'Escolha um arquivo baixado em Exportar diário. Entram só os registros que ainda não estão neste aparelho; os que já estão não mudam.',
  escolherArquivo: 'Escolher arquivo',
  escolherOutroArquivo: 'Escolher outro arquivo',
  conferindoOArquivo: 'Conferindo o arquivo…',
  importacaoConcluida: 'Importação concluída',
  entraram: 'Entraram',
  jaEstavam: 'Já estavam no diário',
  recusados: 'Recusados',
  explicacaoDosRecusados:
    'Recusados são itens com dados que o app não reconhece ou retornos de uma escolha que já tem retorno; eles ficaram de fora.',
  nadaDoQueEstavaMudou: 'Nada do que já estava no diário mudou.',
  arquivoNaoReconhecido: 'Arquivo não reconhecido',
  precisaSerDiarioExportado:
    'O arquivo precisa ser um diário baixado em Exportar diário, sem alterações. Nada mudou no diário.',
  // Decisão do techlead (16/12/2026); aprovada pelo Eli em 17/12/2026 (#41).
  falhaAoImportar: 'Não foi possível importar o diário. Tente novamente.',
  textoDeInstalar:
    'Instalado, o Livre Arbítrio abre direto da tela inicial, como um app. Instalar também ajuda a manter os dados guardados neste aparelho.',
  botaoInstalar: 'Instalar',
  navegadorVaiPedir: 'O navegador vai pedir a sua confirmação.',
  avisoDoIphone:
    'No iPhone, o app instalado começa vazio: os registros feitos no Safari continuam no Safari. Se você já registrou aqui, exporte o diário antes e importe o arquivo no app instalado.',
  noSafari: 'No Safari',
  // Cada passo é uma lista de partes; o ícone entra entre as partes.
  passo1: ['Toque em Compartilhar', '. Se não aparecer, toque antes em •••.'],
  passo2: [
    'Escolha Adicionar à Tela de Início',
    '. Talvez seja preciso rolar a lista.',
  ],
  passo3: 'Deixe ligado Abrir como app web, se aparecer, e toque em Adicionar.',
  depoisAbra: 'Depois, abra o Livre Arbítrio pelo ícone na tela inicial.',
  semPedidoDeInstalacao:
    'Este navegador não mostrou o pedido de instalação. Procure no menu do navegador a opção Instalar app ou Adicionar à tela inicial.',
} as const;
