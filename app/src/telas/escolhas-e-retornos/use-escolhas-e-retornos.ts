import {
  dataDoRetorno,
  listaDaArea,
  type MarcaDaEscolha,
  type SituacaoDaEscolha,
} from '@livre-arbitrio/dominio';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { diaLocalDe } from '../../dados/dia-local';
import type {
  RegistroCompleto,
  RepositorioDoDiario,
} from '../../dados/repositorio';
import { repositorioDoApp } from '../../dados/repositorio-do-app';

export type FonteDaArea = Pick<RepositorioDoDiario, 'listarMarcas'> & {
  observarRegistros(
    ouvinte: (registros: RegistroCompleto[]) => void,
    aoFalhar?: (erro: unknown) => void,
  ): () => void;
};

export type EscolhaDaArea = {
  dados: RegistroCompleto;
  /** AAAA-MM-DD do prazo, calculado pelo domínio (só antes do prazo e aguardando). */
  prazo?: string;
  /** O retorno ligado, só em "com retorno". */
  retorno?: RegistroCompleto;
};

export type SecoesDaArea = Record<SituacaoDaEscolha, EscolhaDaArea[]>;

export type EstadoDaArea =
  | { estado: 'carregando' }
  | { estado: 'pronto'; secoes: SecoesDaArea; hoje: string }
  | { estado: 'falha' };

/** Ordem das seções na tela (D-04). */
export const ordemDasSecoes: SituacaoDaEscolha[] = [
  'aguardando',
  'antes_do_prazo',
  'com_retorno',
  'sem_retorno',
];

// A área Escolhas e retornos (ER-03). Quem separa as escolhas por situação e
// as ordena é o domínio (`listaDaArea`); aqui só se lê e se mostra. Relê quando
// um registro é guardado ou apagado. Erros não vão a console nem log (podem
// carregar conteúdo de registro).
export function useEscolhasERetornos(
  fonte: FonteDaArea = repositorioDoApp,
  hoje: () => string = () => diaLocalDe(new Date()),
): EstadoDaArea {
  const [estado, definirEstado] = useState<EstadoDaArea>({
    estado: 'carregando',
  });
  const leitura = useRef(0);
  // Só o valor do primeiro desenho serve: o efeito não depende dele.
  const hojeRef = useRef(hoje);
  // As marcas do pedido (tabela à parte) não disparam `observarRegistros`:
  // quem lê de novo ao voltar à tela é o foco.
  const relerComOsUltimos = useRef<() => void>(() => {});
  useFocusEffect(
    useCallback(() => {
      relerComOsUltimos.current();
    }, []),
  );
  useEffect(() => {
    let ativo = true;
    const ler = async (todos: RegistroCompleto[]) => {
      const numero = ++leitura.current;
      try {
        const marcas: MarcaDaEscolha[] = await fonte.listarMarcas();
        if (!ativo || numero !== leitura.current) return;
        const dia = hojeRef.current();
        const lista = listaDaArea(
          todos.map((registroCompleto) => registroCompleto.registro),
          marcas,
          dia,
        );
        const porId = new Map(
          todos.map((registroCompleto) => [
            registroCompleto.registro.id,
            registroCompleto,
          ]),
        );
        const secoes = {} as SecoesDaArea;
        for (const situacao of ordemDasSecoes) {
          secoes[situacao] = lista[situacao].flatMap((minimo) => {
            const dados = porId.get(minimo.id);
            if (!dados) return [];
            const item: EscolhaDaArea = { dados };
            if (situacao === 'aguardando' || situacao === 'antes_do_prazo') {
              if (minimo.prazo_retorno)
                item.prazo = dataDoRetorno(
                  minimo.dia_local,
                  minimo.prazo_retorno,
                );
            }
            if (situacao === 'com_retorno')
              item.retorno = todos
                .filter(
                  (registroCompleto) =>
                    registroCompleto.registro.tipo === 'retorno' &&
                    registroCompleto.registro.escolha_id === minimo.id,
                )
                .sort((registroAnterior, registroSeguinte) =>
                  registroAnterior.registro.criado_em.localeCompare(
                    registroSeguinte.registro.criado_em,
                  ),
                )[0];
            return [item];
          });
        }
        definirEstado({ estado: 'pronto', secoes, hoje: dia });
      } catch {
        if (ativo && numero === leitura.current)
          definirEstado({ estado: 'falha' });
      }
    };
    let ultimos: RegistroCompleto[] | null = null;
    relerComOsUltimos.current = () => {
      if (ultimos) void ler(ultimos);
    };
    let cancelar: () => void = () => {};
    try {
      cancelar = fonte.observarRegistros(
        (registros) => {
          ultimos = registros;
          void ler(registros);
        },
        () => definirEstado({ estado: 'falha' }),
      );
    } catch {
      definirEstado({ estado: 'falha' });
    }
    return () => {
      ativo = false;
      relerComOsUltimos.current = () => {};
      cancelar();
    };
  }, [fonte]);
  return estado;
}
