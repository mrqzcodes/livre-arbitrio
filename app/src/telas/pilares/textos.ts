// Textos da área Pilares. A frase de apoio vem da prancha D-08 (pilar aberto);
// "Nenhum registro neste pilar." é o texto aprovado do D-08. O nome do cadeado
// é decisão do Eli de 15/12/2026 (#37).
export const textos = {
  titulo: 'Pilares',
  apoio: 'Você escolhe quais baterias mostrar.',
  pilarSemRegistros: 'Nenhum registro neste pilar.',
  leve: (percentual: number) => `Leve ${percentual}%`,
  pesado: (percentual: number) => `Pesado ${percentual}%`,
  nomeDoCadeado: (pilar: string) => `Mostrar baterias de ${pilar}`,
};
