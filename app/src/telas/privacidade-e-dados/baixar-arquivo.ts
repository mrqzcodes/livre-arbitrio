// Download no próprio aparelho (PD-02): Blob e link temporário com `download`.
// Sem rede e sem dependência. O conteúdo nunca vai a log, URL ou mensagem.
const ATRASO_PARA_REVOGAR_MS = 60_000;

export function baixarArquivo(conteudo: string, nome: string): void {
  const url = URL.createObjectURL(
    new Blob([conteudo], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  link.rel = 'noopener';
  link.style.display = 'none';
  // O link precisa estar no documento para o Firefox e o Safari aceitarem o clique.
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    // Revogar na hora corta o download no Safari: espera o navegador começar.
    setTimeout(() => URL.revokeObjectURL(url), ATRASO_PARA_REVOGAR_MS);
  }
}
