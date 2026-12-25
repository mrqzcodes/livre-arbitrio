import { pedidoDeMeuDiario } from '@livre-arbitrio/dominio';
import { useEffect, useState } from 'react';
import type {
  RegistroCompleto,
  RepositorioDoDiario,
} from '../../dados/repositorio';
import { repositorioDoApp } from '../../dados/repositorio-do-app';
import type { EstadoDosRegistros } from './use-registros-do-diario';

export type FonteDoPedido = Pick<RepositorioDoDiario, 'listarMarcas'>;

// A escolha do pedido "Como foi sua escolha de ...?" (ER-01; redesenho, N3).
// Quem a escolhe é o domínio (`pedidoDeMeuDiario`); aqui só se lê e se mostra, a
// cada leitura dos registros. Devolve `undefined` até a primeira resposta e
// `null` quando não há pedido. Erros não vão a console nem log (podem carregar
// conteúdo de registro): na falha, não há pedido.
export function usePedidoDoRetorno(
  leitura: EstadoDosRegistros,
  hoje: string,
  fonte: FonteDoPedido = repositorioDoApp,
): RegistroCompleto | null | undefined {
  const [pedido, definirPedido] = useState<RegistroCompleto | null>();
  useEffect(() => {
    if (leitura.estado === 'carregando') return;
    // Só a leitura mais recente atualiza a tela.
    let atual = true;
    const procurar = async () => {
      if (leitura.estado === 'falha') return null;
      const achado = pedidoDeMeuDiario(
        leitura.registros.map((completo) => completo.registro),
        await fonte.listarMarcas(),
        hoje,
      );
      return leitura.registros.find(
        (completo) => completo.registro.id === achado?.escolha.id,
      );
    };
    void procurar()
      .catch(() => null)
      .then((novo) => {
        if (atual) definirPedido(novo ?? null);
      });
    return () => {
      atual = false;
    };
  }, [leitura, hoje, fonte]);
  // A escolha apagada, também em outra aba, sai na hora, sem esperar as marcas.
  const existe =
    leitura.estado === 'pronto' &&
    leitura.registros.some(
      ({ registro }) => registro.id === pedido?.registro.id,
    );
  return pedido && !existe ? null : pedido;
}
