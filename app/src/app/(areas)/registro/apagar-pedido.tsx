import { useLocalSearchParams } from 'expo-router';
import { TelaApagarPedido } from '../../../telas/registro-aberto/tela-apagar-pedido';
import { lerId, lerOrigem } from '../../../telas/registro-aberto/rotas';

// Confirmação de apagar o pedido de retorno (ER-03). A rota leva só o id;
// nunca conteúdo de registro.
export default function ApagarPedidoDeRetorno() {
  const parametros = useLocalSearchParams<{
    id?: string;
    origem?: string;
    via?: string;
  }>();
  return (
    <TelaApagarPedido
      id={lerId(parametros.id)}
      origem={lerOrigem(parametros.origem)}
      via={lerId(parametros.via)}
    />
  );
}
