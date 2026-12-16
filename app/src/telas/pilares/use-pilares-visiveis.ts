import { CATALOGO } from '@livre-arbitrio/dominio';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { RepositorioDoDiario } from '../../dados/repositorio';
import { repositorioDoApp } from '../../dados/repositorio-do-app';

export type RepositorioDosPilares = Pick<
  RepositorioDoDiario,
  'lerPreferencia' | 'gravarPreferencia'
>;

// Abre ou fecha um pilar sobre a lista dada, na ordem do catálogo.
function alternarNaLista(lista: readonly string[], codigo: string): string[] {
  return CATALOGO.pilares
    .map((pilar) => pilar.codigo)
    .filter((codigoDoCatalogo) =>
      codigoDoCatalogo === codigo
        ? !lista.includes(codigo)
        : lista.includes(codigoDoCatalogo),
    );
}

// Pilares abertos, guardados no aparelho (`pilares_visiveis`). Sem valor, com
// valor inválido ou com falha na leitura, todos ficam fechados; código fora do
// catálogo é ignorado. Toques antes de a leitura terminar valem na tela na
// hora e são aplicados sobre o valor lido; só então a lista é gravada. Falha
// na gravação não desfaz a escolha na tela. Erros não vão para log.
export function usePilaresVisiveis(
  repositorio: RepositorioDosPilares = repositorioDoApp,
) {
  const [visiveis, definirVisiveis] = useState<string[]>([]);
  const atuais = useRef<string[]>([]);
  const leituraTerminou = useRef(false);
  const toquesAntesDaLeitura = useRef<string[]>([]);
  useEffect(() => {
    let ativo = true;
    leituraTerminou.current = false;
    Promise.resolve()
      .then(() => repositorio.lerPreferencia('pilares_visiveis'))
      .then(
        (valor) =>
          Array.isArray(valor)
            ? CATALOGO.pilares
                .map((pilar) => pilar.codigo)
                .filter((codigo) => valor.includes(codigo))
            : [],
        () => [],
      )
      .then((lidos) => {
        if (!ativo) return;
        const toques = toquesAntesDaLeitura.current;
        toquesAntesDaLeitura.current = [];
        leituraTerminou.current = true;
        const resultado = toques.reduce(alternarNaLista, lidos);
        atuais.current = resultado;
        definirVisiveis(resultado);
        if (toques.length > 0)
          Promise.resolve()
            .then(() =>
              repositorio.gravarPreferencia('pilares_visiveis', resultado),
            )
            .catch(() => {});
      });
    return () => {
      ativo = false;
    };
  }, [repositorio]);
  const alternar = useCallback(
    (codigo: string) => {
      const novos = alternarNaLista(atuais.current, codigo);
      atuais.current = novos;
      definirVisiveis(novos);
      if (!leituraTerminou.current) {
        toquesAntesDaLeitura.current.push(codigo);
        return;
      }
      Promise.resolve()
        .then(() => repositorio.gravarPreferencia('pilares_visiveis', novos))
        .catch(() => {});
    },
    [repositorio],
  );
  return { visiveis, alternar };
}
