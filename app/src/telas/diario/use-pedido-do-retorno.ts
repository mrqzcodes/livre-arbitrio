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
  // Contador de leituras: só a mais recente atualiza o estado, mesmo que uma
  // leitura antiga termine depois.
  const leitura = useRef(0);
  const travado = useRef(false);
  const ler = useCallback(
    async (
      registros?: RegistroCompleto[],
    ): Promise<Pedido | null | undefined> => {
      const numero = ++leitura.current;
      const maisRecente = () => ativo.current && numero === leitura.current;
      try {
        const [todos, marcas]: [RegistroCompleto[], MarcaDaEscolha[]] =
          await Promise.all([
            registros ?? fonte.listarRegistros(),
            fonte.listarMarcas(),
          ]);
        const dia = hoje();
        const achado = pedidoDeMeuDiario(
          todos.map((registroCompleto) => registroCompleto.registro),
          marcas,
          dia,
        );
        const dados = achado
          ? todos.find(
              (registroCompleto) =>
                registroCompleto.registro.id === achado.escolha.id,
            )
          : undefined;
        const codigo = dados?.registro.prazo_retorno;
        const novo: Pedido | null =
          achado && dados && codigo
            ? {
                dados,
                prazo: dataDoRetorno(dados.registro.dia_local, codigo),
                outras: achado.outras,
                hoje: dia,
              }
            : null;
        if (!maisRecente()) return undefined;
        definirPedido(novo);
        return novo;
      } catch {
        if (!maisRecente()) return undefined;
        definirPedido(null);
        return null;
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
  // Devolve o pedido que ficou no cartão (ou null, se o cartão sumiu). Sem
  // retorno quando a gravação falha, é descartada pela trava ou a leitura foi
  // superada por outra.
  const agoraNao = useCallback(
    async (id: string): Promise<Pedido | null | undefined> => {
      if (travado.current) return undefined;
      travado.current = true;
      try {
        await fonte.marcarAgoraNao(id);
        return await ler();
      } catch {
        // Sem registro de erro: o cartão continua onde está.
        return undefined;
      } finally {
        travado.current = false;
      }
    },
    [fonte, ler],
  );
  return { pedido, agoraNao };
}
