import { useLocalSearchParams } from 'expo-router';
import { TelaRegistroAberto } from '../../../telas/registro-aberto/tela-registro-aberto';
import { lerOrigem, lerTexto } from '../../../telas/registro-aberto/rotas';

// Registro aberto (MD-02). A rota leva só o id; nunca conteúdo de registro.
export default function RegistroAberto() {
  const parametros = useLocalSearchParams<{
    id?: string;
    origem?: string;
    via?: string;
  }>();
  return (
    <TelaRegistroAberto
      id={lerTexto(parametros.id)}
      origem={lerOrigem(parametros.origem)}
      via={lerTexto(parametros.via)}
    />
  );
}
