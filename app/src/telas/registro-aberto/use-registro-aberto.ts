import { useEffect, useState } from 'react';
import { diaLocalDe } from '../../dados/dia-local';
import type { RepositorioDoDiario } from '../../dados/repositorio';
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
  | { estado: 'ausente' };

// Lê o registro e o que se liga a ele, uma vez. O erro não vai para console nem
// log (pode carregar conteúdo de registro).
export function useRegistroAberto(
  id: string | undefined,
  fonte: FonteDoRegistroAberto,
): EstadoDoRegistroAberto {
  const [estado, definirEstado] = useState<EstadoDoRegistroAberto>({
    estado: 'carregando',
  });
  useEffect(() => {
    let ativo = true;
    definirEstado({ estado: 'carregando' });
    if (!id) {
      definirEstado({ estado: 'ausente' });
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
        definirEstado(
          aberto ? { estado: 'pronto', aberto } : { estado: 'ausente' },
        );
      })
      .catch(() => {
        if (ativo) definirEstado({ estado: 'ausente' });
      });
    return () => {
      ativo = false;
    };
  }, [id, fonte]);
  return estado;
}
