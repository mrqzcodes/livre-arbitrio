import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { areaSegura } from './area-segura';
import { cobreABarra } from './areas';
import { BarraInferior } from './barra-inferior';
import { useCaminhoDaArea } from './caminho-da-area';
import { criarEstilosDoTema } from './estilos-do-tema';
import { Folha, useAtrasDaFolha, type EstadoDaFolha } from './folha';
import { ListaDeAreas } from './lista-de-areas';
import { useLayoutDeCelular, useNoCliente } from './layout';
import { Logo } from './logo';
import { espaco, navegacao, type Cores } from './tokens';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    colunas: { flex: 1, flexDirection: 'row' },
    lateral: {
      width: navegacao.larguraDoMenuLateral,
      minWidth: 0,
      borderRightWidth: 1,
      borderRightColor: paleta.linha,
      backgroundColor: paleta.fundo,
    },
    conteudoDaLateral: {
      flexGrow: 1,
      paddingHorizontal: navegacao.margemDoMenu,
      paddingBottom: navegacao.respiroDepoisDoUltimoItem,
    },
    logoDoMenu: {
      paddingTop: navegacao.respiroAcimaDaLogo,
      paddingBottom: navegacao.respiroAbaixoDaLogo,
      paddingHorizontal: espaco.p12,
    },
    divisoriaDoMenu: {
      height: 1,
      marginBottom: navegacao.respiroAbaixoDaDivisoria,
      marginHorizontal: espaco.p12,
      backgroundColor: paleta.linha,
    },
    principal: { flex: 1, minWidth: 0 },
    raiz: { flex: 1 },
    conteudo: { flex: 1 },
  }),
);

type Props = { folha: EstadoDaFolha; children: ReactNode };

// O Animated.View escreve style no HTML estático, e a CSP o recusa: lá, uma View.
const telaQueEncolhe = (noCliente: boolean) =>
  (noCliente ? Animated.View : View) as typeof Animated.View;

// A folha do registro ocupa a área de conteúdo, e o menu continua ao lado e
// responde (D-04, "Computador").
function MenuLateral({ folha, children }: Props) {
  const estilos = useEstilos();
  const atras = useAtrasDaFolha(folha, false);
  const Tela = telaQueEncolhe(useNoCliente());
  return (
    <View style={[areaSegura, estilos.colunas]}>
      <View style={estilos.lateral}>
        <ScrollView contentContainerStyle={estilos.conteudoDaLateral}>
          <View role="banner" style={estilos.logoDoMenu}>
            <Logo altura={navegacao.alturaDaLogoNoMenu} />
          </View>
          <View aria-hidden style={estilos.divisoriaDoMenu} />
          <ListaDeAreas />
        </ScrollView>
      </View>
      <View style={[estilos.principal, atras.fundo]}>
        <Tela
          // Fixo: na web o papel escolhe a tag, e trocá-la refaria a área inteira.
          role="main"
          aria-hidden={folha.aberta || undefined}
          // O cast: `inert` chega ao DOM, mas não está nos tipos do React Native.
          {...({ inert: folha.aberta } as object)}
          style={[estilos.conteudo, atras.tela]}
        >
          {children}
        </Tela>
        <Folha folha={folha} naJanela={false} />
      </View>
    </View>
  );
}

// Celular (redesenho, N1): sem cabeçalho nem logo; a barra inferior fica embaixo
// do conteúdo. A folha do registro sobe por cima de tudo enquanto a tela encolhe
// e a barra desce (F1). O registro aberto e as confirmações de apagar não têm
// barra: cada uma tem a própria saída.
function Celular({ folha, children }: Props) {
  const estilos = useEstilos();
  const atras = useAtrasDaFolha(folha, true);
  const caminho = useCaminhoDaArea();
  // A barra pinta pelo tema ativo e anima: entra depois da hidratação, como o
  // Botao (nada de atributo style no HTML estático).
  const noCliente = useNoCliente();
  const Tela = telaQueEncolhe(noCliente);
  return (
    <View style={[estilos.raiz, atras.fundo]}>
      <View style={areaSegura}>
        <Tela
          role="main"
          aria-hidden={folha.aberta || undefined}
          {...({ inert: folha.aberta } as object)}
          style={[estilos.conteudo, atras.tela]}
        >
          {children}
        </Tela>
        {noCliente && !cobreABarra(caminho) ? (
          <Animated.View
            testID="barra-inferior"
            aria-hidden={folha.aberta || undefined}
            {...({ inert: folha.aberta } as object)}
            style={atras.barra}
          >
            <BarraInferior />
          </Animated.View>
        ) : null}
      </View>
      <Folha folha={folha} naJanela />
    </View>
  );
}

// Computador: menu lateral de cerca de um quinto da largura. Celular: barra
// inferior. Quem rola é a tela (TrocaDeArea).
export function EstruturaDeNavegacao(props: Props) {
  const celular = useLayoutDeCelular();
  return celular ? <Celular {...props} /> : <MenuLateral {...props} />;
}
