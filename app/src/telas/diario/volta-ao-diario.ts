import type { BateriaPrincipal } from '../../dados/bateria-principal';
import type { RegistroCompleto } from '../../dados/repositorio';
import { duracao } from '../../ui/tokens';

// Volta ao diário (redesenho, tabela de movimento): o que a pessoa guardou ou apagou
// longe dele, para a tela mostrar o efeito uma vez, quando ela voltar. Só nesta
// memória, e só percentuais e ids, nunca conteúdo de registro.

// O que as baterias mostravam da última vez. Sem isso não há valor antigo.
let vistas: BateriaPrincipal | undefined;
let guardados: string[] = [];
let mudou = false;

export function avisarRegistroGuardado(id: string) {
  guardados.push(id);
  mudou = true;
}

export function avisarRegistroApagado(ids: readonly string[]) {
  guardados = guardados.filter((id) => !ids.includes(id));
  mudou = true;
}

/** Diário apagado, nesta aba ou em outra. */
export function esquecerAVolta() {
  vistas = undefined;
  guardados = [];
  mudou = false;
}

const estaEm = (registros: readonly RegistroCompleto[], id: string) =>
  registros.some(({ registro }) => registro.id === id);

/**
 * O que mudou com esses registros na tela a pessoa já viu. Um registro guardado que a
 * leitura ainda não trouxe continua novo.
 */
export function descartarOJaVisto(registros: readonly RegistroCompleto[]) {
  guardados = guardados.filter((id) => !estaEm(registros, id));
  mudou = guardados.length > 0;
}

/** O diário está na tela, com esse valor nas baterias. */
export function marcarComoVistas(valor: BateriaPrincipal) {
  vistas = valor;
}

export type Volta = {
  // De onde as baterias saem; sem ela, já nascem no valor da leitura.
  partida?: BateriaPrincipal;
  // Registros que abrem espaço na lista e ficam marcados.
  novos: readonly string[];
  // As baterias esperam a folha descer e o registro novo abrir o espaço dele.
  espera: number;
};

export const semVolta: Volta = { novos: [], espera: 0 };

/** O que mudou desde que o diário saiu da vista, numa leitura nova dos registros. */
export function lerVolta(registros: readonly RegistroCompleto[]): Volta {
  if (!mudou) return semVolta;
  const novos = guardados.filter((id) => estaEm(registros, id));
  return {
    ...(vistas ? { partida: vistas } : {}),
    novos,
    espera:
      vistas && novos.length > 0
        ? duracao.folhaFecha + duracao.espacoDoRegistro
        : 0,
  };
}
