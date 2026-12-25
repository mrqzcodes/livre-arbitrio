import { useEffect } from 'react';
import { observarDiarioApagado } from '../../dados/aviso-entre-abas';
import type { RepositorioDoDiario } from '../../dados/repositorio';
import { repositorioDoApp } from '../../dados/repositorio-do-app';
import { esquecerAVolta } from '../diario/volta-ao-diario';
import { apagarTodosOsRascunhos } from '../registro/rascunhos';
import { definirAvisoDeDiarioApagado, lerFase } from './estado';

export type FonteDoIdentificador = Pick<
  RepositorioDoDiario,
  'lerIdentificadorDoDiario'
>;

// Identificador do diário que esta aba conhece. `undefined`: ainda não lido
// (ou a leitura falhou): a próxima conferência só o adota, sem avisar.
let conhecido: string | null | undefined;
let adocaoEmCurso: Promise<void> = Promise.resolve();
// Cada adoção ganha um número; só a mais recente grava. Uma leitura velha que
// termina depois não sobrescreve a nova.
let versaoDaAdocao = 0;
// Sobe a cada diário apagado em outra aba: o fluxo que começou a gravar antes
// vê que o número mudou e não grava.
let apagamentosVistos = 0;
export const apagamentosDeOutraAbaVistos = () => apagamentosVistos;

/**
 * Passa a conhecer o identificador atual. Também é chamada pela aba que apaga
 * o diário, para o identificador novo dela não parecer apagamento alheio.
 */
export function adotarIdentificadorAtual(
  repositorio: FonteDoIdentificador,
): Promise<void> {
  const minha = ++versaoDaAdocao;
  const adocao = (async () => {
    let lido: string | null | undefined;
    try {
      lido = await repositorio.lerIdentificadorDoDiario();
    } catch {
      lido = undefined;
    }
    if (minha === versaoDaAdocao) conhecido = lido;
  })();
  adocaoEmCurso = adocao;
  return adocao;
}

/** Diário apagado fora desta aba: mesmas boas-vindas e aviso do apagar. */
export function mostrarDiarioApagadoEmOutraAba(
  repositorio: FonteDoIdentificador,
) {
  apagamentosVistos += 1;
  apagarTodosOsRascunhos();
  esquecerAVolta();
  if (lerFase() !== 'mostrar') definirAvisoDeDiarioApagado();
  void adotarIdentificadorAtual(repositorio);
}

async function conferir(repositorio: FonteDoIdentificador) {
  await adocaoEmCurso;
  const versao = versaoDaAdocao;
  let atual: string | null;
  try {
    atual = await repositorio.lerIdentificadorDoDiario();
  } catch {
    // Sem leitura, nada indica apagamento: a aba segue como estava.
    return;
  }
  // Uma adoção começou durante a leitura (a aba apagou o diário, ou chegou o
  // aviso): o valor dela é mais novo que o desta leitura.
  if (versao !== versaoDaAdocao) return;
  if (conhecido === undefined) conhecido = atual;
  else if (atual !== conhecido) mostrarDiarioApagadoEmOutraAba(repositorio);
}

/** Só para os testes. */
export function reiniciarDiarioApagadoEmOutraAba() {
  conhecido = undefined;
  adocaoEmCurso = Promise.resolve();
  versaoDaAdocao += 1;
  apagamentosVistos = 0;
}

// No celular nativo `window` existe, mas sem esses eventos.
const naWeb = () =>
  typeof window !== 'undefined' &&
  typeof window.addEventListener === 'function' &&
  typeof document !== 'undefined';

/** Identificador que esta aba conhece, ou `undefined` se não sabe. */
export const identificadorConhecido = () => conhecido;

// Se a comparação não terminar, a página reaparece como estava; uma resposta
// que chegue depois ainda leva às boas-vindas. Nunca recarrega a página.
export const PRAZO_ESCONDIDA_EM_MS = 1000;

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
      const raiz = document.documentElement;
      const focado = document.activeElement as HTMLElement | null;
      raiz.style.visibility = 'hidden';
      let reapareceu = false;
      // Volta a mostrar uma vez só: ao terminar a comparação ou no prazo.
      const reaparecer = () => {
        if (reapareceu) return;
        reapareceu = true;
        clearTimeout(prazo);
        raiz.style.visibility = '';
        // Se foi para as boas-vindas, a tela delas decide o foco.
        if (
          lerFase() !== 'mostrar' &&
          focado?.isConnected &&
          document.activeElement !== focado
        )
          focado.focus({ preventScroll: true });
      };
      const prazo = setTimeout(reaparecer, PRAZO_ESCONDIDA_EM_MS);
      void conferir(repositorio).finally(reaparecer);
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
