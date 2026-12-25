import { usePathname, useRouter, type Href } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useBateriaPrincipal } from '../../dados/use-bateria-principal';
import { cobreAJanela } from '../../ui/areas';
import { Bateria } from '../../ui/bateria';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Icone } from '../../ui/icone';
import {
  estiloDeFoco,
  semAnelDoNavegador,
  useInteracao,
} from '../../ui/interacao';
import { useOndaQueDescansa } from '../../ui/onda-que-descansa';
import { useTema } from '../../ui/tema';
import { coresPorVariavel } from '../../ui/tema-inicial';
import {
  alvoMinimo,
  espaco,
  familiaDeFonte,
  raio,
  type Cores,
} from '../../ui/tokens';
import { areaSegura } from '../../ui/area-segura';
import { desfazerTelaCheia, esperandoASaidaPedida } from '../../ui/tela-cheia';
import { calcularDisposicao, type Medida } from './disposicao';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    painel: { flex: 1, backgroundColor: paleta.painel },
    // A folga extra fica só no topo, onde está o X.
    area: {
      flex: 1,
      alignSelf: 'stretch',
      paddingTop: alvoMinimo + espaco.p16,
      paddingHorizontal: espaco.p16,
      paddingBottom: espaco.p16,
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
    livre: { flex: 1 },
    conteudoDaRolagem: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    natural: {
      position: 'absolute',
      // Sem isto a largura medida é a dos corpos, e "Pesado 50%", mais largo,
      // passa da tela estreita. O tipo do React Native não conhece o valor.
      width: (Platform.OS === 'web' ? 'max-content' : undefined) as undefined,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: espaco.p32 * 2,
    },
    naturalEmColuna: {
      flexDirection: 'column',
      alignItems: 'center',
      gap: espaco.p32,
    },
  }),
);

// As duas baterias no tamanho `grande`, ampliadas na proporção do espaço livre
// (a escala preserva as proporções do token). Em janela estreita ficam uma
// sobre a outra e a página rola na vertical. Sem medida (testes), escala 1. A onda
// anda por cerca de 5 s ao abrir (V5).
function Baterias({
  leve,
  pesado,
}: {
  leve: number | null;
  pesado: number | null;
}) {
  const estilos = useEstilos();
  const [livre, definirLivre] = useState<Medida | null>(null);
  const [emLinha, definirEmLinha] = useState<Medida | null>(null);
  const [emColuna, definirEmColuna] = useState<Medida | null>(null);
  const { empilhado, escala } = calcularDisposicao(livre, emLinha, emColuna);
  const emMovimento = useOndaQueDescansa(1);
  const natural = empilhado ? emColuna : emLinha;
  return (
    <ScrollView
      style={estilos.livre}
      contentContainerStyle={estilos.conteudoDaRolagem}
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
            empilhado && estilos.naturalEmColuna,
            { transformOrigin: 'top left', transform: [{ scale: escala }] },
          ]}
          onLayout={({ nativeEvent: { layout } }) => {
            const medida = { largura: layout.width, altura: layout.height };
            if (empilhado) definirEmColuna(medida);
            else definirEmLinha(medida);
          }}
        >
          <Bateria
            tipo="leve"
            percentual={leve}
            tamanho="grande"
            emMovimento={emMovimento}
          />
          <Bateria
            tipo="pesado"
            percentual={pesado}
            tamanho="grande"
            emMovimento={emMovimento}
          />
        </View>
      </View>
    </ScrollView>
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
  const { focado, sobre, eventos } = useInteracao();
  const titulo = useRef<ComponentRef<typeof Text>>(null);
  // Saindo, a tela continua montada até o fim do movimento, mas já não é a da vez:
  // não ouve mais nada e desfaz a tela cheia na hora.
  const ehATelaDaVez = cobreAJanela(usePathname());

  // Sem histórico (endereço direto), sai para Meu diário.
  // Esc e fullscreenchange podem chegar juntos: sai uma vez só.
  const jaSaiu = useRef(false);
  const sair = () => {
    if (jaSaiu.current) return;
    jaSaiu.current = true;
    if (roteador.canGoBack()) roteador.back();
    else roteador.replace('/meu-diario' as Href);
  };
  const sairAtual = useRef(sair);
  sairAtual.current = sair;

  useEffect(() => {
    if (Platform.OS !== 'web' || !ehATelaDaVez) return;
    // Voltou pelo avançar do navegador no meio da saída: pode sair de novo.
    jaSaiu.current = false;
    (titulo.current as unknown as HTMLElement | null)?.focus();
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape') return;
      evento.preventDefault();
      sairAtual.current();
    };
    // Sair da tela cheia (o navegador pode consumir o primeiro Esc) também sai. O
    // fim da que a própria saída desfez pode chegar com a pessoa já de volta: não conta.
    const aoMudarATelaCheia = () => {
      if (!document.fullscreenElement && !esperandoASaidaPedida())
        sairAtual.current();
    };
    document.addEventListener('keydown', aoTeclar);
    document.addEventListener('fullscreenchange', aoMudarATelaCheia);
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.removeEventListener('fullscreenchange', aoMudarATelaCheia);
      desfazerTelaCheia();
    };
  }, [ehATelaDaVez]);

  return (
    <View role="main" style={estilos.painel}>
      <Text
        ref={titulo}
        {...({ tabIndex: -1 } as object)}
        role="heading"
        aria-level={1}
        style={[estilos.titulo, semAnelDoNavegador]}
      >
        Modo vitrine
      </Text>
      <View style={areaSegura}>
        <View style={estilos.livre}>
          <View style={estilos.area}>
            <ConteudoDasBaterias />
          </View>
          <Pressable
            role="button"
            accessibilityLabel="Sair do modo vitrine"
            onPress={sair}
            {...eventos}
            style={[
              estilos.botao,
              sobre && { backgroundColor: cores.fundo },
              estiloDeFoco(cores, focado),
            ]}
          >
            <Icone nome="fechar" cor={cores.texto} tamanho={24} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
