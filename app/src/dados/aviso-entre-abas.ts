const NOME_DO_CANAL = 'livre-arbitrio-diario-apagado';
/** Mensagem fixa: nunca leva conteúdo, id ou data de registro. */
const MENSAGEM = 'diario-apagado';

export type AvisoEntreAbas = {
  /** Avisa as outras abas. Nunca lança erro e nunca avisa a própria aba. */
  avisarDiarioApagado(): void;
  /** Devolve a função que cancela. O canal só existe enquanto há ouvinte. */
  observarDiarioApagado(ouvinte: () => void): () => void;
};

/**
 * `criarCanal` devolve undefined sem `BroadcastChannel` ou sem `window`
 * (geração estática): então nada é avisado e nada quebra.
 */
export function criarAvisoEntreAbas(
  criarCanal: () => BroadcastChannel | undefined,
): AvisoEntreAbas {
  const ouvintes = new Set<() => void>();
  let canal: BroadcastChannel | undefined;

  const abrir = (): BroadcastChannel | undefined => {
    try {
      return criarCanal();
    } catch {
      return undefined;
    }
  };

  return {
    avisarDiarioApagado() {
      // Mesmo canal do observador: outro objeto da mesma aba receberia o aviso.
      const canalDeEnvio = canal ?? abrir();
      try {
        canalDeEnvio?.postMessage(MENSAGEM);
      } catch {
        // Falha no aviso nunca desfaz nem falha o apagamento.
      }
      if (canalDeEnvio !== canal) canalDeEnvio?.close();
    },
    observarDiarioApagado(ouvinte) {
      ouvintes.add(ouvinte);
      if (!canal) {
        canal = abrir();
        if (canal)
          canal.onmessage = (evento) => {
            if (evento.data === MENSAGEM)
              for (const ouvinteAtual of [...ouvintes])
                try {
                  ouvinteAtual();
                } catch {
                  // Um ouvinte que lança não impede os outros.
                }
          };
      }
      return () => {
        ouvintes.delete(ouvinte);
        if (ouvintes.size === 0 && canal) {
          canal.close();
          canal = undefined;
        }
      };
    },
  };
}

const avisoDoApp = criarAvisoEntreAbas(() =>
  typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel(NOME_DO_CANAL)
    : undefined,
);

export const avisarDiarioApagado = avisoDoApp.avisarDiarioApagado;
export const observarDiarioApagado = avisoDoApp.observarDiarioApagado;
