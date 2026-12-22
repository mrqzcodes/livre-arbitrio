import { useRouter } from 'expo-router';
import { repositorioDoApp } from '../../dados/repositorio-do-app';
import { useVoltar } from '../../telas/registro-aberto/rotas';
import { FluxoDoRegistro } from '../../telas/registro/fluxo-do-registro';

// Novo registro (RG-03 a RG-05), numa só rota, que abre na folha que cobre a
// barra (ui/folha.tsx). Fica dentro de (areas) para ter a área atrás dela e o
// menu lateral no computador. A rota nunca leva texto, pilares nem emoções.
export default function NovoRegistro() {
  const roteador = useRouter();
  return (
    <FluxoDoRegistro
      repositorio={repositorioDoApp}
      aoFechar={useVoltar('/meu-diario')}
      aoVoltarAoDiario={() => roteador.replace('/meu-diario')}
    />
  );
}
