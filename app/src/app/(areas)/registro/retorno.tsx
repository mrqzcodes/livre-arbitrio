import { useLocalSearchParams } from 'expo-router';
import { repositorioDoApp } from '../../../dados/repositorio-do-app';
import { lerId } from '../../../telas/registro-aberto/rotas';
import { FluxoDoRetorno } from '../../../telas/retorno/fluxo-do-retorno';

// Responder o retorno (ER-02). A rota leva só o id da escolha; nunca conteúdo
// de registro. O rascunho fica só na memória do fluxo.
export default function ResponderRetorno() {
  const parametros = useLocalSearchParams<{ id?: string }>();
  return (
    <FluxoDoRetorno
      key={lerId(parametros.id)}
      id={lerId(parametros.id)}
      repositorio={repositorioDoApp}
    />
  );
}
