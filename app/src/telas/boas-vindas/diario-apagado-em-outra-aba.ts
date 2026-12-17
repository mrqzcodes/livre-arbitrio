import { useEffect } from 'react';
import { observarDiarioApagado } from '../../dados/aviso-entre-abas';
import type { RepositorioDoDiario } from '../../dados/repositorio';
import { repositorioDoApp } from '../../dados/repositorio-do-app';
import { definirAvisoDeDiarioApagado, lerFase } from './estado';

export type FonteDoIdentificador = Pick<
  RepositorioDoDiario,
  'lerIdentificadorDoDiario'
>;

// Identificador do diário que esta aba conhece. `undefined`: ainda não lido
// (ou a leitura falhou): a próxima conferência só o adota, sem avisar.
let conhecido: string | null | undefined;
let adocaoEmCurso: Promise<void> = Promise.resolve();

/**
 * Passa a conhecer o identificador atual. Também é chamada pela aba que apaga
 * o diário, para o identificador novo dela não parecer apagamento alheio.
 */
export function adotarIdentificadorAtual(
  repositorio: FonteDoIdentificador,
): Promise<void> {
  const adocao = (async () => {
    try {
      conhecido = await repositorio.lerIdentificadorDoDiario();
    } catch {
      conhecido = undefined;
    }
  })();
  adocaoEmCurso = adocao;
  return adocao;
}

/** Diário apagado fora desta aba: mesmas boas-vindas e aviso do apagar. */
export function mostrarDiarioApagadoEmOutraAba(
  repositorio: FonteDoIdentificador,
) {
  if (lerFase() !== 'mostrar') definirAvisoDeDiarioApagado();
  void adotarIdentificadorAtual(repositorio);
}

async function conferir(repositorio: FonteDoIdentificador) {
  await adocaoEmCurso;
  let atual: string | null;
  try {
    atual = await repositorio.lerIdentificadorDoDiario();
  } catch {
    // Sem leitura, nada indica apagamento: a aba segue como estava.
    return;
  }
  if (conhecido === undefined) conhecido = atual;
  else if (atual !== conhecido) mostrarDiarioApagadoEmOutraAba(repositorio);
}

/** Só para os testes. */
export function reiniciarDiarioApagadoEmOutraAba() {
  conhecido = undefined;
  adocaoEmCurso = Promise.resolve();
}

// No celular nativo `window` existe, mas sem esses eventos.
const naWeb = () =>
  typeof window !== 'undefined' &&
  typeof window.addEventListener === 'function' &&
  typeof document !== 'undefined';

/** Identificador que esta aba conhece, ou `undefined` se não sabe. */
export const identificadorConhecido = () => conhecido;

/**
 * Um só observador, montado no layout. Na volta da página da memória do
 * navegador, esconde a página na hora (`visibility` direto no documento, que
 * vale antes da próxima pintura, sem esperar o React) até a comparação
 * terminar; se o diário não mudou, a página volta como estava.
 */
export function useDiarioApagadoEmOutraAba(
  repositorio: FonteDoIdentificador = repositorioDoApp,
) {
  useEffect(() => {
    // Observa antes de ler o banco.
    const cancelar = observarDiarioApagado(() =>
      mostrarDiarioApagadoEmOutraAba(repositorio),
    );
    void adotarIdentificadorAtual(repositorio);
    const aoVoltarDaMemoria = (evento: PageTransitionEvent) => {
      if (!evento.persisted) return;
      document.documentElement.style.visibility = 'hidden';
      void conferir(repositorio).finally(() => {
        document.documentElement.style.visibility = '';
      });
    };
    const aoFicarVisivel = () => {
      if (document.visibilityState === 'visible') void conferir(repositorio);
    };
    if (naWeb()) {
      window.addEventListener('pageshow', aoVoltarDaMemoria);
      document.addEventListener('visibilitychange', aoFicarVisivel);
    }
    return () => {
      cancelar();
      if (naWeb()) {
        window.removeEventListener('pageshow', aoVoltarDaMemoria);
        document.removeEventListener('visibilitychange', aoFicarVisivel);
      }
    };
  }, [repositorio]);
}
