import { useRouter, type Href } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useBateriaPrincipal } from '../../dados/use-bateria-principal';
import { Bateria } from '../../ui/bateria';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Icone } from '../../ui/icone';
import { estiloDeFoco, useInteracao } from '../../ui/interacao';
import { useTema } from '../../ui/tema';
import { coresPorVariavel } from '../../ui/tema-inicial';
import {
  alvoMinimo,
  espaco,
  familiaDeFonte,
  raio,
  type Cores,
} from '../../ui/tokens';
import { desfazerTelaCheia } from '../../ui/tela-cheia';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    painel: { flex: 1, backgroundColor: paleta.painel },
    // Reserva o canto do X dos dois lados, para o conteúdo ficar centrado.
    area: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: alvoMinimo + espaco.p16,
      alignSelf: 'stretch',
    },
    botao: {
      position: 'absolute',
      top: espaco.p8,
      right: espaco.p8,
      width: alvoMinimo,
      height: alvoMinimo,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: raio.media,
    },
    // Título só para o leitor de tela.
    titulo: {
      position: 'absolute',
      width: 1,
      height: 1,
      overflow: 'hidden',
      color: coresPorVariavel.texto,
      fontFamily: familiaDeFonte.serifada,
    },
    livre: {
      flex: 1,
      alignSelf: 'stretch',
      alignItems: 'center',
      justifyContent: 'center',
    },
    natural: {
      position: 'absolute',
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: espaco.p32 * 2,
    },
  }),
);

type Medida = { largura: number; altura: number };

// As duas baterias no tamanho `grande`, ampliadas na proporção do espaço livre
// (a escala preserva as proporções do token). Sem medida (testes), escala 1.
function Baterias({
  leve,
  pesado,
}: {
  leve: number | null;
  pesado: number | null;
}) {
  const estilos = useEstilos();
  const [livre, definirLivre] = useState<Medida | null>(null);
  const [natural, definirNatural] = useState<Medida | null>(null);
  const escala =
    livre && natural && natural.largura > 0 && natural.altura > 0
      ? Math.min(livre.largura / natural.largura, livre.altura / natural.altura)
      : 1;
  return (
    <View
      style={estilos.livre}
      onLayout={({ nativeEvent: { layout } }) =>
        definirLivre({ largura: layout.width, altura: layout.height })
      }
    >
      <View
        style={{
          width: natural ? natural.largura * escala : undefined,
          height: natural ? natural.altura * escala : undefined,
        }}
      >
        <View
          testID="baterias-da-vitrine"
          style={[
            estilos.natural,
            { transformOrigin: 'top left', transform: [{ scale: escala }] },
          ]}
          onLayout={({ nativeEvent: { layout } }) =>
            definirNatural({ largura: layout.width, altura: layout.height })
          }
        >
          <Bateria tipo="leve" percentual={leve} tamanho="grande" />
          <Bateria tipo="pesado" percentual={pesado} tamanho="grande" />
        </View>
      </View>
    </View>
  );
}

function ConteudoDasBaterias() {
  const leitura = useBateriaPrincipal();
  if (leitura.estado !== 'valor') return null;
  const { valor } = leitura;
  return valor === 'sem-valor' ? (
    <Baterias leve={null} pesado={null} />
  ) : (
    <Baterias leve={valor.leve} pesado={valor.pesado} />
  );
}

// Modo vitrine (PV-02, guia p. 14): só Leve e Pesado, com nome e percentual,
// sem menu nem cabeçalho. Sai por Esc, pelo X e ao sair da tela cheia.
export function TelaDoModoVitrine() {
  const estilos = useEstilos();
  const { cores } = useTema();
  const roteador = useRouter();
  const { focado, eventos } = useInteracao();
  const titulo = useRef<ComponentRef<typeof Text>>(null);
  const web = Platform.OS === 'web';

  // Sem histórico (endereço direto), sai para Meu diário.
  const sair = () =>
    roteador.canGoBack()
      ? roteador.back()
      : roteador.replace('/meu-diario' as Href);
  const sairAtual = useRef(sair);
  sairAtual.current = sair;

  useEffect(() => {
    if (!web) return;
    (titulo.current as unknown as HTMLElement | null)?.focus();
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape') return;
      evento.preventDefault();
      sairAtual.current();
    };
    // Sair da tela cheia (o navegador pode consumir o primeiro Esc) também sai.
    const aoMudarATelaCheia = () => {
      if (!document.fullscreenElement) sairAtual.current();
    };
    document.addEventListener('keydown', aoTeclar);
    document.addEventListener('fullscreenchange', aoMudarATelaCheia);
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.removeEventListener('fullscreenchange', aoMudarATelaCheia);
      desfazerTelaCheia();
    };
  }, [web]);

  return (
    <View role="main" style={estilos.painel}>
      <Text
        ref={titulo}
        {...({ tabIndex: -1 } as object)}
        role="heading"
        aria-level={1}
        style={[estilos.titulo, { outlineWidth: 0 }]}
      >
        Modo vitrine
      </Text>
      <View style={estilos.area}>
        <ConteudoDasBaterias />
      </View>
      <Pressable
        role="button"
        accessibilityLabel="Sair do modo vitrine"
        onPress={sair}
        {...eventos}
        style={[estilos.botao, estiloDeFoco(cores, focado)]}
      >
        <Icone nome="fechar" cor={cores.texto} tamanho={24} />
      </Pressable>
    </View>
  );
}
