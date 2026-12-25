import type { Aba } from '../../ui/areas';
import { lerId, lerOrigem } from '../registro-aberto/rotas';

type RotaDaPilha = { name: string; params?: object };

/** O registro que o endereço pede, ao lado da lista. Sem `id`, não é um registro. */
export type RegistroAoLado = {
  id: string | undefined;
  via: string | undefined;
};

export type DiarioNaTela = {
  vista: Aba['chave'];
  // Rota da vista: vai na rota do registro aberto, para "voltar" e "apagar"
  // reencontrarem a lista (e a posição) de onde a pessoa saiu.
  origem: string;
  aoLado?: RegistroAoLado;
};

const vistas: Record<string, DiarioNaTela> = {
  'meu-diario/index': { vista: 'lista', origem: '/meu-diario' },
  'meu-diario/linha-do-tempo': {
    vista: 'lista',
    origem: '/meu-diario/linha-do-tempo',
  },
  'meu-diario/calendario': {
    vista: 'calendario',
    origem: '/meu-diario/calendario',
  },
};

const rotaDoRegistro = 'registro/index';

/**
 * O que Meu diário mostra nesta rota. Com três colunas, a rota do registro aberto
 * pela Lista também é dele: o registro fica ao lado. `undefined`: a tela é de outra
 * rota.
 */
export function diarioDaRota(
  rota: RotaDaPilha,
  tresColunas: boolean,
): DiarioNaTela | undefined {
  const daVista = vistas[rota.name];
  if (daVista) return daVista;
  if (rota.name !== rotaDoRegistro || !tresColunas) return undefined;
  const { id, origem, via } = (rota.params ?? {}) as Record<string, string>;
  const lista = Object.values(vistas).find(
    ({ vista, origem: daLista }) =>
      vista === 'lista' && daLista === lerOrigem(origem),
  );
  return lista && { ...lista, aoLado: { id: lerId(id), via: lerId(via) } };
}

/**
 * De onde o registro em tela própria foi aberto, e quantos estão na pilha: ele entra
 * por cima da lista, ou do registro que levou a ele.
 */
export function registroDaRota(
  rotas: readonly RotaDaPilha[],
): { origem: string; altura: number } | undefined {
  const rota = rotas.at(-1);
  if (rota?.name !== rotaDoRegistro) return undefined;
  const { origem } = (rota.params ?? {}) as Record<string, string>;
  return {
    origem: lerOrigem(origem),
    altura: rotas.filter(({ name: nome }) => nome === rotaDoRegistro).length,
  };
}
