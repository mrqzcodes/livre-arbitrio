import { CATALOGO } from '@livre-arbitrio/dominio';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { RepositorioDoDiario } from '../../dados/repositorio';
import { repositorioDoApp } from '../../dados/repositorio-do-app';

export type RepositorioDosPilares = Pick<
  RepositorioDoDiario,
  'lerPreferencia' | 'gravarPreferencia'
>;

// Pilares abertos, guardados no aparelho (`pilares_visiveis`). Sem valor ou
// com falha na leitura, todos ficam fechados. Falha na gravação não desfaz a
// escolha na tela. Erros não vão para log.
export function usePilaresVisiveis(
  repositorio: RepositorioDosPilares = repositorioDoApp,
) {
  const [visiveis, definirVisiveis] = useState<string[]>([]);
  const mexeu = useRef(false);
  const atuais = useRef<string[]>([]);
  useEffect(() => {
    let ativo = true;
    Promise.resolve()
      .then(() => repositorio.lerPreferencia('pilares_visiveis'))
      .then((valor) => {
        // Se a pessoa já abriu ou fechou algum, a leitura não sobrescreve.
        if (ativo && !mexeu.current && Array.isArray(valor)) {
          atuais.current = valor as string[];
          definirVisiveis(valor as string[]);
        }
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [repositorio]);
  const alternar = useCallback(
    (codigo: string) => {
      mexeu.current = true;
      const novos = CATALOGO.pilares
        .map((pilar) => pilar.codigo)
        .filter((codigoDoCatalogo) =>
          codigoDoCatalogo === codigo
            ? !atuais.current.includes(codigo)
            : atuais.current.includes(codigoDoCatalogo),
        );
      atuais.current = novos;
      definirVisiveis(novos);
      Promise.resolve()
        .then(() => repositorio.gravarPreferencia('pilares_visiveis', novos))
        .catch(() => {});
    },
    [repositorio],
  );
  return { visiveis, alternar };
}
