import { usePathname } from 'expo-router';
import {
  useCallback,
  type ComponentRef,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { areaSegura } from './area-segura';
import { criarEstilosDoTema } from './estilos-do-tema';
import { Icone } from './icone';
import { estiloDeFoco, useInteracao } from './interacao';
import { ListaDeAreas } from './lista-de-areas';
import { useLayoutDeCelular } from './layout';
import { Logo } from './logo';
import { useTema } from './tema';
import { alvoMinimo, espaco, navegacao, raio, type Cores } from './tokens';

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
    cabecalho: {
      height: navegacao.alturaDoCabecalho,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingLeft: espaco.p16,
      paddingRight: navegacao.respiroDoBotaoDoMenu,
      borderBottomWidth: 1,
      borderBottomColor: paleta.linha,
    },
    botao: {
      width: alvoMinimo,
      height: alvoMinimo,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: raio.media,
    },
    conteudo: { flex: 1 },
    menu: {
      position: 'absolute',
      top: navegacao.alturaDoCabecalho,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: paleta.fundo,
    },
    conteudoDoMenu: { padding: navegacao.margemDoMenu },
  }),
);

function elemento(ref: { current: unknown }) {
  return ref.current as HTMLElement | null;
}

const preenche = StyleSheet.create({ tudo: { flex: 1 } });

// Quem tem lista virtualizada rola por conta própria (rolagemPropria): a página
// só reserva a altura, senão a lista perderia a virtualização dentro do
// ScrollView.
function Rolagem({
  propria,
  children,
}: {
  propria: boolean;
  children: ReactNode;
}) {
  return propria ? (
    <View style={preenche.tudo}>{children}</View>
  ) : (
    <ScrollView>{children}</ScrollView>
  );
}

function MenuLateral({
  children,
  conteudoPronto,
  rolagemPropria,
}: {
  children: ReactNode;
  conteudoPronto: boolean;
  rolagemPropria: boolean;
}) {
  const estilos = useEstilos();
  return (
    <View style={estilos.colunas}>
      <View style={estilos.lateral}>
        <ScrollView contentContainerStyle={estilos.conteudoDaLateral}>
          <View role="banner" style={estilos.logoDoMenu}>
            <Logo altura={navegacao.alturaDaLogoNoMenu} />
          </View>
          <View aria-hidden style={estilos.divisoriaDoMenu} />
          <ListaDeAreas ocupaAColuna />
        </ScrollView>
      </View>
      <View role="main" style={estilos.principal}>
        {conteudoPronto ? (
          <Rolagem propria={rolagemPropria}>{children}</Rolagem>
        ) : null}
      </View>
    </View>
  );
}

type PropsDoCelular = {
  faixa?: ReactNode;
  conteudoPronto: boolean;
  children: ReactNode;
  rolagemPropria: boolean;
};

function Celular({
  faixa,
  conteudoPronto,
  children,
  rolagemPropria,
}: PropsDoCelular) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const caminho = usePathname();
  const [aberto, definirAberto] = useState(false);
  const { focado, sobre, eventos } = useInteracao();
  const botao = useRef<ComponentRef<typeof View>>(null);
  const menu = useRef<ComponentRef<typeof View>>(null);
  const logo = useRef<ComponentRef<typeof View>>(null);
  const conteudo = useRef<ComponentRef<typeof View>>(null);
  const jaAbriu = useRef(false);
  const web = Platform.OS === 'web';

  const alternar = useCallback(
    () => definirAberto((estavaAberto) => !estavaAberto),
    [],
  );

  // Mudou de área: o menu fecha.
  useEffect(() => definirAberto(false), [caminho]);

  // Aberto: o resto da tela fica inerte, o foco vai ao primeiro item e Tab
  // circula só entre o botão e os itens. Esc fecha. Fechado depois de aberto:
  // o foco volta ao botão.
  useEffect(() => {
    if (!web) return;
    const inertes = [elemento(logo), elemento(conteudo)];
    for (const no of inertes) {
      if (!no) continue;
      if (aberto) no.setAttribute('inert', '');
      else no.removeAttribute('inert');
    }
    if (!aberto) {
      if (jaAbriu.current) elemento(botao)?.focus();
      return;
    }
    jaAbriu.current = true;
    const itens = () =>
      Array.from(
        elemento(menu)?.querySelectorAll<HTMLElement>('a[href]') ?? [],
      );
    itens()[0]?.focus();
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        definirAberto(false);
        return;
      }
      if (evento.key !== 'Tab') return;
      const ordem = [elemento(botao), ...itens()].filter(
        (no): no is HTMLElement => no !== null,
      );
      const primeiro = ordem[0];
      const ultimo = ordem[ordem.length - 1];
      if (!primeiro || !ultimo) return;
      const ativo = document.activeElement;
      if (
        evento.shiftKey &&
        (ativo === primeiro || !ordem.includes(ativo as HTMLElement))
      ) {
        evento.preventDefault();
        ultimo.focus();
      } else if (
        !evento.shiftKey &&
        (ativo === ultimo || !ordem.includes(ativo as HTMLElement))
      ) {
        evento.preventDefault();
        primeiro.focus();
      }
    };
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, [aberto, web]);

  const escondido = aberto ? 'no-hide-descendants' : 'auto';
  return (
    <View style={estilos.raiz}>
      <View role="banner" style={estilos.cabecalho}>
        <View ref={logo} importantForAccessibility={escondido}>
          <Logo altura={navegacao.alturaDaLogoNoCabecalho} />
        </View>
        <Pressable
          ref={botao}
          role="button"
          accessibilityLabel={aberto ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={aberto}
          onPress={alternar}
          {...eventos}
          style={[
            estilos.botao,
            sobre && { backgroundColor: cores.painel },
            estiloDeFoco(cores, focado),
          ]}
        >
          <Icone
            nome={aberto ? 'fechar' : 'menu'}
            cor={cores.texto}
            tamanho={navegacao.tamanhoDoIcone}
          />
        </Pressable>
      </View>
      <View
        ref={conteudo}
        importantForAccessibility={escondido}
        style={estilos.conteudo}
      >
        <View role="main" style={estilos.conteudo}>
          {faixa}
          {conteudoPronto ? (
            <Rolagem propria={rolagemPropria}>{children}</Rolagem>
          ) : null}
        </View>
      </View>
      {aberto && (
        <View ref={menu} style={estilos.menu}>
          <ScrollView contentContainerStyle={estilos.conteudoDoMenu}>
            <ListaDeAreas aoEscolher={() => definirAberto(false)} />
          </ScrollView>
        </View>
      )}
    </View>
  );
}

type Props = {
  // Faixa compacta das baterias (só no celular), abaixo do cabeçalho.
  faixa?: ReactNode;
  // Falso enquanto a faixa espera a primeira leitura do diário: a área não
  // aparece antes dela, para a tela não se deslocar quando a faixa entra
  // (VF-20). O layout das áreas só o deixa falso no celular; no computador a
  // faixa é da tela e ela mesma espera a leitura.
  conteudoPronto?: boolean;
  // A página tem uma lista virtualizada que é o seu rolador (Linha do tempo).
  rolagemPropria?: boolean;
  children: ReactNode;
};

// Computador: menu lateral de cerca de um quinto da largura. Celular: cabeçalho
// com a logo e o botão do menu, que abre por cima da tela.
export function EstruturaDeNavegacao({
  faixa,
  conteudoPronto = true,
  rolagemPropria = false,
  children,
}: Props) {
  const celular = useLayoutDeCelular();
  return (
    <View style={areaSegura}>
      {celular ? (
        <Celular
          faixa={faixa}
          conteudoPronto={conteudoPronto}
          rolagemPropria={rolagemPropria}
        >
          {children}
        </Celular>
      ) : (
        <MenuLateral
          conteudoPronto={conteudoPronto}
          rolagemPropria={rolagemPropria}
        >
          {children}
        </MenuLateral>
      )}
    </View>
  );
}
