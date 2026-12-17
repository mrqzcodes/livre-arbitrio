import { useEffect, useRef, useState } from 'react';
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

/**
 * Um só observador, montado no layout. Devolve `true` enquanto confere a volta
 * da página da memória do navegador: quem chama esconde o conteúdo até lá.
 */
export function useDiarioApagadoEmOutraAba(
  repositorio: FonteDoIdentificador = repositorioDoApp,
): boolean {
  const [conferindo, definirConferindo] = useState(false);
  const ativo = useRef(true);
  useEffect(() => {
    ativo.current = true;
    // Observa antes de ler o banco.
    const cancelar = observarDiarioApagado(() =>
      mostrarDiarioApagadoEmOutraAba(repositorio),
    );
    void adotarIdentificadorAtual(repositorio);
    const aoVoltarDaMemoria = (evento: PageTransitionEvent) => {
      if (!evento.persisted) return;
      definirConferindo(true);
      void conferir(repositorio).finally(() => {
        if (ativo.current) definirConferindo(false);
      });
    };
    const aoFicarVisivel = () => {
      if (document.visibilityState === 'visible') void conferir(repositorio);
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('pageshow', aoVoltarDaMemoria);
      document.addEventListener('visibilitychange', aoFicarVisivel);
    }
    return () => {
      ativo.current = false;
      cancelar();
      if (typeof window !== 'undefined') {
        window.removeEventListener('pageshow', aoVoltarDaMemoria);
        document.removeEventListener('visibilitychange', aoFicarVisivel);
      }
    };
  }, [repositorio]);
  return conferindo;
}
