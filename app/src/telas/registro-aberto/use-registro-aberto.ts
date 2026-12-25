import type { MarcaDaEscolha } from '@livre-arbitrio/dominio';
import { useEffect, useMemo, useState } from 'react';
import type { FonteDeRegistros } from '../../dados/bateria-principal';
import { diaLocalDe } from '../../dados/dia-local';
import type { RepositorioDoDiario } from '../../dados/repositorio';
import type { EstadoDosRegistros } from '../diario/use-registros-do-diario';
import {
  montarRegistroAberto,
  type RegistroAberto,
} from './montar-registro-aberto';

export type FonteDoRegistroAberto = Pick<
  RepositorioDoDiario,
  'listarRegistros' | 'listarMarcas'
>;

export type EstadoDoRegistroAberto =
  | { estado: 'carregando' }
  | { estado: 'pronto'; aberto: RegistroAberto }
  // Registro que não existe mais (apagado, ou id solto) ou leitura que falhou.
  | { estado: 'ausente'; motivo: 'nao_existe' | 'falha_de_leitura' };

export type FonteDasMarcas = Pick<RepositorioDoDiario, 'listarMarcas'>;
export type FonteDoRegistroNaTela = FonteDeRegistros & FonteDasMarcas;

const CARREGANDO = { estado: 'carregando' } as const;
const NAO_EXISTE = { estado: 'ausente', motivo: 'nao_existe' } as const;
const FALHA = { estado: 'ausente', motivo: 'falha_de_leitura' } as const;

/**
 * O registro na leitura que a tela já observa: trocar de registro não lê o diário de
 * novo, e o que foi apagado em outra aba sai na hora. As marcas são lidas a cada
 * leitura nova e a cada `versao`; enquanto chegam, valem as anteriores.
 */
export function useRegistroNaLeitura(
  id: string | undefined,
  leitura: EstadoDosRegistros,
  fonte: FonteDasMarcas,
  versao = 0,
): EstadoDoRegistroAberto {
  // `null`: a leitura das marcas falhou.
  const [marcas, definirMarcas] = useState<readonly MarcaDaEscolha[] | null>();
  useEffect(() => {
    if (leitura.estado !== 'pronto') return;
    let ativo = true;
    const guardar = (lidas: readonly MarcaDaEscolha[] | null) => {
      if (ativo) definirMarcas(lidas);
    };
    fonte.listarMarcas().then(guardar, () => guardar(null));
    return () => {
      ativo = false;
    };
  }, [leitura, fonte, versao]);
  const hoje = diaLocalDe(new Date());
  return useMemo(() => {
    if (leitura.estado === 'falha' || marcas === null) return FALHA;
    if (leitura.estado === 'carregando' || !marcas) return CARREGANDO;
    try {
      const aberto = id
        ? montarRegistroAberto(id, leitura.registros, marcas, hoje)
        : undefined;
      return aberto ? { estado: 'pronto', aberto } : NAO_EXISTE;
    } catch {
      return FALHA;
    }
  }, [id, leitura, marcas, hoje]);
}

// Lê o registro e o que se liga a ele, uma vez. O erro não vai para console nem
// log (pode carregar conteúdo de registro).
export function useRegistroAberto(
  id: string | undefined,
  fonte: FonteDoRegistroAberto,
): EstadoDoRegistroAberto {
  const [estado, definirEstado] = useState<EstadoDoRegistroAberto>(CARREGANDO);
  useEffect(() => {
    let ativo = true;
    definirEstado(CARREGANDO);
    if (!id) {
      definirEstado(NAO_EXISTE);
      return;
    }
    Promise.all([fonte.listarRegistros(), fonte.listarMarcas()])
      .then(([todos, marcas]) => {
        if (!ativo) return;
        const aberto = montarRegistroAberto(
          id,
          todos,
          marcas,
          diaLocalDe(new Date()),
        );
        definirEstado(aberto ? { estado: 'pronto', aberto } : NAO_EXISTE);
      })
      .catch(() => {
        if (ativo) definirEstado(FALHA);
      });
    return () => {
      ativo = false;
    };
  }, [id, fonte]);
  return estado;
}
