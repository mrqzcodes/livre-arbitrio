import { useRouter } from 'expo-router';
import { repositorioDoApp } from '../../dados/repositorio-do-app';
import { FluxoDoRegistro } from '../../telas/registro/fluxo-do-registro';

// Novo registro, Revisar registro e Registro guardado (RG-03 a RG-05), numa só
// rota. Fica dentro de (areas) para ter o menu lateral no computador, mas não
// é uma área: no celular a barra inferior some durante o registro (N1). A rota nunca
// leva texto, pilares nem emoções: o rascunho fica só na memória do fluxo
// (nada de registro em URL).
export default function NovoRegistro() {
  const roteador = useRouter();
  return (
    <FluxoDoRegistro
      repositorio={repositorioDoApp}
      aoVoltarAoDiario={() => roteador.replace('/meu-diario')}
    />
  );
}
