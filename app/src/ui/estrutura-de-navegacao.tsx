import { usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { areaSegura } from './area-segura';
import { posicaoNaBarra } from './areas';
import { BarraInferior } from './barra-inferior';
import { criarEstilosDoTema } from './estilos-do-tema';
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

function MenuLateral({ children }: { children: ReactNode }) {
  const estilos = useEstilos();
  return (
    <View style={estilos.colunas}>
      <View style={estilos.lateral}>
        <ScrollView contentContainerStyle={estilos.conteudoDaLateral}>
          <View role="banner" style={estilos.logoDoMenu}>
            <Logo altura={navegacao.alturaDaLogoNoMenu} />
          </View>
          <View aria-hidden style={estilos.divisoriaDoMenu} />
          <ListaDeAreas />
        </ScrollView>
      </View>
      <View role="main" style={estilos.principal}>
        {children}
      </View>
    </View>
  );
}

// Celular (redesenho, N1): sem cabeçalho nem logo; a barra inferior fica embaixo
// do conteúdo, fora das telas que não são de área (registro e Novo registro).
function Celular({ children }: { children: ReactNode }) {
  const estilos = useEstilos();
  const caminho = usePathname();
  // A barra pinta pelo tema ativo e anima: entra depois da hidratação, como o
  // Botao (nada de atributo style no HTML estático).
  const noCliente = useNoCliente();
  return (
    <View style={estilos.raiz}>
      <View role="main" style={estilos.conteudo}>
        {children}
      </View>
      {noCliente && posicaoNaBarra(caminho) >= 0 ? <BarraInferior /> : null}
    </View>
  );
}

// Computador: menu lateral de cerca de um quinto da largura. Celular: barra
// inferior. Quem rola é a tela (TrocaDeArea).
export function EstruturaDeNavegacao({ children }: { children: ReactNode }) {
  const celular = useLayoutDeCelular();
  return (
    <View style={areaSegura}>
      {celular ? (
        <Celular>{children}</Celular>
      ) : (
        <MenuLateral>{children}</MenuLateral>
      )}
    </View>
  );
}
