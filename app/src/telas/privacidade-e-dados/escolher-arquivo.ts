// Seletor de arquivo do aparelho (PD-03), só com `.json`. A entrada é nova a
// cada chamada: escolher o mesmo arquivo de novo dispara `change` outra vez.
// Chame direto do toque, antes de qualquer `await`, para o navegador aceitar.
// O conteúdo e o nome do arquivo nunca vão a log, URL ou mensagem.
export type ArquivoEscolhido = {
  size: number;
  text: () => Promise<string>;
};

// Entrada que ficou no documento porque o navegador não disparou `cancel`.
let entradaAnterior: HTMLInputElement | null = null;

export function escolherArquivoJson(): Promise<ArquivoEscolhido | null> {
  entradaAnterior?.remove();
  return new Promise((resolver) => {
    const entrada = document.createElement('input');
    entrada.type = 'file';
    entrada.accept = '.json';
    entrada.style.display = 'none';
    entradaAnterior = entrada;
    const terminar = (arquivo: ArquivoEscolhido | null) => {
      entrada.remove();
      resolver(arquivo);
    };
    entrada.addEventListener('change', () =>
      terminar(entrada.files?.[0] ?? null),
    );
    entrada.addEventListener('cancel', () => terminar(null));
    // Na página, para o Firefox e o Safari aceitarem o clique.
    document.body.appendChild(entrada);
    entrada.click();
  });
}
