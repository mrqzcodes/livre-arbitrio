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
  // PENDENTE (Eli): texto de quando o arquivo é válido, mas a leitura ou a
  // gravação falha. A D-06 não o traz; este é o provisório recomendado pelo
  // techlead, no padrão do exportar. Troque aqui quando o Eli responder.
  diarioNaoImportado: 'O diário não foi importado',
} as const;
