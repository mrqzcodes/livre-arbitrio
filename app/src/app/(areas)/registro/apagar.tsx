import { useLocalSearchParams } from 'expo-router';
import { TelaApagarRegistro } from '../../../telas/registro-aberto/tela-apagar-registro';
import { lerId, lerOrigem } from '../../../telas/registro-aberto/rotas';

// Confirmação de apagar (MD-02). A rota leva só o id; nunca conteúdo de registro.
export default function ApagarRegistro() {
  const parametros = useLocalSearchParams<{
    id?: string;
    origem?: string;
    via?: string;
  }>();
  return (
    <TelaApagarRegistro
      id={lerId(parametros.id)}
      origem={lerOrigem(parametros.origem)}
      via={lerId(parametros.via)}
    />
  );
}
