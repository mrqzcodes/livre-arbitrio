import { useEffect, useState } from 'react';
import type { FonteDeRegistros } from '../../dados/bateria-principal';
import type { RegistroCompleto } from '../../dados/repositorio';
import { repositorioDoApp } from '../../dados/repositorio-do-app';

export type EstadoDosRegistros =
  | { estado: 'carregando' }
  | { estado: 'pronto'; registros: RegistroCompleto[] }
  | { estado: 'falha' };

const CARREGANDO: EstadoDosRegistros = { estado: 'carregando' };

// Os registros do aparelho, atualizados quando um é guardado ou apagado. O erro
// não vai para console nem log (pode carregar conteúdo de registro).
export function useRegistrosDoDiario(
  fonte: FonteDeRegistros = repositorioDoApp,
): EstadoDosRegistros {
  const [estado, setEstado] = useState<EstadoDosRegistros>(CARREGANDO);
  useEffect(
    () =>
      fonte.observarRegistros(
        (registros) => setEstado({ estado: 'pronto', registros }),
        () => setEstado({ estado: 'falha' }),
      ),
    [fonte],
  );
  return estado;
}
