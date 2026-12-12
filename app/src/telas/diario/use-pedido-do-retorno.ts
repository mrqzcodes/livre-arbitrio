import {
  dataDoRetorno,
  pedidoDeMeuDiario,
  type MarcaDaEscolha,
} from '@livre-arbitrio/dominio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { diaLocalDe } from '../../dados/dia-local';
import type {
  RegistroCompleto,
  RepositorioDoDiario,
} from '../../dados/repositorio';
import { repositorioDoApp } from '../../dados/repositorio-do-app';

export type FonteDoPedido = Pick<
  RepositorioDoDiario,
  'listarRegistros' | 'listarMarcas' | 'marcarAgoraNao'
> & {
  observarRegistros(
    ouvinte: (registros: RegistroCompleto[]) => void,
    aoFalhar?: (erro: unknown) => void,
  ): () => void;
};

export type Pedido = {
  dados: RegistroCompleto;
  /** AAAA-MM-DD do prazo, calculado pelo domínio. */
  prazo: string;
  outras: number;
  hoje: string;
};

// O cartão "Como foram suas escolhas?" (ER-01). Quem escolhe a escolha e conta
// as outras é o domínio (`pedidoDeMeuDiario`); aqui só se lê e se mostra. Relê
// quando um registro é guardado ou apagado. Erros não vão a console nem log
// (podem carregar conteúdo de registro): na falha, o cartão não aparece.
export function usePedidoDoRetorno(
  fonte: FonteDoPedido = repositorioDoApp,
  hoje: () => string = () => diaLocalDe(new Date()),
) {
  const [pedido, definirPedido] = useState<Pedido | null>(null);
  const ativo = useRef(true);
  const ler = useCallback(
    async (registros?: RegistroCompleto[]) => {
      try {
        const [todos, marcas]: [RegistroCompleto[], MarcaDaEscolha[]] =
          await Promise.all([
            registros ?? fonte.listarRegistros(),
            fonte.listarMarcas(),
          ]);
        const dia = hoje();
        const achado = pedidoDeMeuDiario(
          todos.map((r) => r.registro),
          marcas,
          dia,
        );
        const dados = achado
          ? todos.find((r) => r.registro.id === achado.escolha.id)
          : undefined;
        if (!ativo.current) return;
        definirPedido(
          achado && dados
            ? {
                dados,
                prazo: dataDoRetorno(
                  dados.registro.dia_local,
                  dados.registro.prazo_retorno as string,
                ),
                outras: achado.outras,
                hoje: dia,
              }
            : null,
        );
      } catch {
        if (ativo.current) definirPedido(null);
      }
    },
    [fonte],
  );
  useEffect(() => {
    ativo.current = true;
    let cancelar: () => void = () => {};
    try {
      cancelar = fonte.observarRegistros(
        (registros) => void ler(registros),
        () => definirPedido(null),
      );
    } catch {
      definirPedido(null);
    }
    return () => {
      ativo.current = false;
      cancelar();
    };
  }, [fonte, ler]);
  const agoraNao = useCallback(
    async (id: string) => {
      try {
        await fonte.marcarAgoraNao(id);
        await ler();
      } catch {
        // Sem registro de erro: o cartão continua onde está.
      }
    },
    [fonte, ler],
  );
  return { pedido, agoraNao };
}
