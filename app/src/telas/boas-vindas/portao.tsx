import { useRouter } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { repositorioDoApp } from '../../dados/repositorio-do-app';
import type { RepositorioDoDiario } from '../../dados/repositorio';
import { consumirIdaAoDiario, definirFase, lerFase, useFase } from './estado';
import { TelaBoasVindas } from './tela-boas-vindas';

type Repositorio = Pick<
  RepositorioDoDiario,
  'lerPreferencia' | 'gravarPreferencia'
>;

type Props = { children: ReactNode; repositorio?: Repositorio };

// Portão único das boas-vindas (D-07, decisão do Eli de 28/11 na #44): vale
// para qualquer rota aberta. Enquanto a marca é lida não desenha nada (nem
// Meu diário nem outra área), para não piscar; o fundo é o do tema. Se a
// leitura falhar, segue para a área pedida.
export function PortaoDasBoasVindas({
  children,
  repositorio = repositorioDoApp,
}: Props) {
  const fase = useFase();
  const roteador = useRouter();
  // "Começar" leva a Meu diário. O `replace` roda depois que a área apareceu
  // (o navegador de rotas já está montado), nunca antes.
  useEffect(() => {
    if (fase === 'passar' && consumirIdaAoDiario())
      roteador.replace('/meu-diario');
  }, [fase, roteador]);
  useEffect(() => {
    if (lerFase() !== 'lendo') return;
    let ativo = true;
    Promise.resolve()
      .then(() => repositorio.lerPreferencia('boas_vindas_vista'))
      .then((vista) => vista === true)
      .catch(() => true)
      .then((vista) => {
        // Se algo (o aviso depois de apagar) já decidiu, não sobrescreve.
        if (ativo && lerFase() === 'lendo')
          definirFase(vista ? 'passar' : 'mostrar');
      });
    return () => {
      ativo = false;
    };
  }, [repositorio]);
  if (fase === 'lendo') return null;
  if (fase === 'mostrar') return <TelaBoasVindas repositorio={repositorio} />;
  return <>{children}</>;
}
