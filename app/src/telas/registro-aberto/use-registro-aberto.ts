import { useEffect, useRef, useState } from 'react';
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
  | { estado: 'ausente'; motivo: 'nao_existe' | 'falha_de_leitura' };

// Lê o registro e o que se liga a ele, uma vez. O erro não vai para console nem
// log (pode carregar conteúdo de registro).
export function useRegistroAberto(
  id: string | undefined,
  fonte: FonteDoRegistroAberto,
  // Quando muda, lê de novo sem esconder a tela (ela não pode mostrar uma
  // situação velha ao voltar do histórico). Quem usa decide quando.
  versao = 0,
): EstadoDoRegistroAberto {
  const [estado, definirEstado] = useState<EstadoDoRegistroAberto>({
    estado: 'carregando',
  });
  const versaoLida = useRef(versao);
  useEffect(() => {
    let ativo = true;
    const recarga = versaoLida.current !== versao;
    versaoLida.current = versao;
    if (!recarga) definirEstado({ estado: 'carregando' });
    if (!id) {
      definirEstado({ estado: 'ausente', motivo: 'nao_existe' });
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
          aberto
            ? { estado: 'pronto', aberto }
            : { estado: 'ausente', motivo: 'nao_existe' },
        );
      })
      .catch(() => {
        if (ativo)
          definirEstado({ estado: 'ausente', motivo: 'falha_de_leitura' });
      });
    return () => {
      ativo = false;
    };
  }, [id, fonte, versao]);
  return estado;
}
