import {
  usePathname,
  useRootNavigationState,
  useRouter,
  useSegments,
} from 'expo-router';
import { useEffect, useRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { repositorioDoApp } from '../../dados/repositorio-do-app';
import type { RepositorioDoDiario } from '../../dados/repositorio';
import { focarTituloSeFocoPerdido } from '../../ui/foco-ao-voltar';
import { useNoCliente } from '../../ui/layout';
import { definirFase, lerFase, useFase } from './estado';
import { TelaBoasVindas } from './tela-boas-vindas';

export type RepositorioDasBoasVindas = Pick<
  RepositorioDoDiario,
  'lerPreferencia' | 'gravarPreferencia'
>;

type Props = { children: ReactNode; repositorio?: RepositorioDasBoasVindas };

const rotaDoDiario = '/meu-diario';

// Fora da tela e da árvore de acessibilidade, mas montada: o navegador de
// rotas precisa dela para concluir a navegação.
const estilos = StyleSheet.create({
  escondida: { display: 'none' },
  cheia: { flex: 1 },
});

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
  const caminho = usePathname();
  const navegadorPronto = useRootNavigationState()?.key !== undefined;
  const navegou = useRef(false);
  // A página de endereço que não existe (PU-04) aparece sem as boas-vindas e sem
  // esperar a marca. No HTML estático não: ele não aceita o atributo style (CSP).
  const noCliente = useNoCliente();
  const semPortao = useSegments()[0] === '+not-found' && noCliente;

  // "Começar": com o navegador pronto, vai a Meu diário e só mostra a área
  // quando o caminho já é o de Meu diário. A rota pedida fica escondida.
  useEffect(() => {
    if (fase !== 'indo') {
      navegou.current = false;
      return;
    }
    if (!navegadorPronto) return;
    if (caminho === rotaDoDiario) {
      definirFase('passar');
      // "Começar" sumiu com o foco, e a área só aparece agora.
      focarTituloSeFocoPerdido();
    } else if (!navegou.current) {
      navegou.current = true;
      roteador.replace(rotaDoDiario);
    }
  }, [fase, navegadorPronto, caminho, roteador]);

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

  if (fase === 'lendo' && !semPortao) return null;
  if (fase === 'mostrar' && !semPortao)
    return <TelaBoasVindas repositorio={repositorio} />;
  // O mesmo elemento nas duas fases: a área não é remontada ao aparecer.
  return (
    <View
      aria-hidden={fase === 'indo' ? true : undefined}
      style={fase === 'indo' ? estilos.escondida : estilos.cheia}
    >
      {children}
    </View>
  );
}
