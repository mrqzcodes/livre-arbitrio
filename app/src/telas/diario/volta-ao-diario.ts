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
  descartarAVolta();
}

/**
 * O diário está na tela: o que a leitura trouxe a pessoa já viu. O guardado que falta
 * nela continua à espera: a leitura pode chegar depois da volta (BUG-03).
 */
export function descartarOJaVisto(registros: readonly RegistroCompleto[]) {
  const lidos = new Set(registros.map(({ registro }) => registro.id));
  guardados = guardados.filter((id) => !lidos.has(id));
  mudou = false;
}

/**
 * O diário saiu da tela ou recebeu outra leitura: o guardado que ainda faltava foi
 * apagado em outra aba, e não chega como novo se voltar por importação.
 */
export function descartarAVolta() {
  guardados = [];
  mudou = false;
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
  // As baterias esperam a folha descer e, na Lista, o registro novo abrir o espaço dele.
  espera: number;
};

export const semVolta: Volta = { novos: [], espera: 0 };

/** O que mudou desde que o diário saiu da vista, numa leitura nova dos registros. */
export function lerVolta(
  registros: readonly RegistroCompleto[],
  naLista = true,
): Volta {
  const novos = guardados.filter((id) =>
    registros.some(({ registro }) => registro.id === id),
  );
  if (!mudou && novos.length === 0) return semVolta;
  return {
    ...(vistas ? { partida: vistas } : {}),
    novos,
    espera:
      vistas && novos.length > 0
        ? duracao.folhaFecha + (naLista ? duracao.espacoDoRegistro : 0)
        : 0,
  };
}
