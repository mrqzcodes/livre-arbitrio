import { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useReduzirMovimento } from './movimento-da-bateria';
import { useTema } from './tema';
import {
  espaco,
  familiaDeFonte,
  movimentoDaBateria,
  raio,
  tamanhoDaBateria,
  tamanhoDeTexto,
} from './tokens';

export type TipoDeBateria = 'leve' | 'pesado';
export type TamanhoDaBateria = keyof typeof tamanhoDaBateria;

type Props = {
  tipo: TipoDeBateria;
  // De 0 a 100. A conta (Leve inteiro, Pesado = 100 - Leve) vem do domínio.
  percentual: number;
  tamanho: TamanhoDaBateria;
};

const nomes: Record<TipoDeBateria, string> = {
  leve: 'Leve',
  pesado: 'Pesado',
};

const ciclos: Record<TipoDeBateria, number> = {
  leve: movimentoDaBateria.cicloLeve,
  pesado: movimentoDaBateria.cicloPesado,
};

const ciclosDeTras: Record<TipoDeBateria, number> = {
  leve: ciclos.leve * movimentoDaBateria.razaoDoCicloDaOndaDeTras,
  pesado: ciclos.pesado * movimentoDaBateria.razaoDoCicloDaOndaDeTras,
};

const tamanhoDoRotulo = {
  grande: tamanhoDeTexto.tituloDeSecao.celular,
  medio: tamanhoDeTexto.texto.celular,
  compacto: tamanhoDeTexto.textoAuxiliar.celular,
} as const;

// No web a onda anda por animação CSS, na camada de composição do navegador:
// sem JavaScript por quadro e sem render do React. A camada tem QUATRO ondas
// (4 x a largura do interior) e desliza uma onda inteira, de -25% a -50% da
// própria largura. No começo ela cobre de -1 a 3 interiores e no fim de -2 a 2,
// então as duas bordas dela ficam além das bordas do interior (0 a 1) em
// qualquer fase do ciclo. Com 2 ondas, a borda da camada coincidia com a do
// interior no começo e no fim do ciclo e, em tela de DPR fracionário (Chrome no
// Windows, DPR 2,0000000298), a coluna de pixels da borda ficava sem líquido e
// aparecia branca na virada. Mesma forma do a2fae33 (left 0, porcentagem): o
// único estado em que o Eli viu as baterias pequenas fluidas.
// Na bateria compacta (Eli, 02/12) há uma segunda camada atrás, com a mesma
// forma de 4 ondas, a cor do líquido a 50% de opacidade, sem crista, no mesmo
// sentido, com ciclo de 0,6 x o da frente e fase deslocada de meia onda. Duas
// ondas em velocidades diferentes mudam a forma da superfície o tempo todo.
// `as object`: animationKeyframes e animationPlayState não estão nos tipos do RN.
const ondasNaCamada = 4;

const estilosDaOndaNoWeb = StyleSheet.create({
  onda: {
    animationKeyframes: [
      {
        from: { transform: 'translateX(-25%)' },
        to: { transform: 'translateX(-50%)' },
      },
    ],
    animationTimingFunction: 'linear',
    animationIterationCount: 'infinite',
    willChange: 'transform',
  } as object,
  leve: { animationDuration: `${ciclos.leve}ms` } as object,
  pesado: { animationDuration: `${ciclos.pesado}ms` } as object,
  // Onda de trás: ciclo próprio e fase deslocada de meia onda (atraso negativo
  // de meio ciclo, que começa a animação no meio).
  trasLeve: {
    animationDuration: `${ciclosDeTras.leve}ms`,
    animationDelay: `${-ciclosDeTras.leve / 2}ms`,
  } as object,
  trasPesado: {
    animationDuration: `${ciclosDeTras.pesado}ms`,
    animationDelay: `${-ciclosDeTras.pesado / 2}ms`,
  } as object,
  rodando: { animationPlayState: 'running' } as object,
  pausada: { animationPlayState: 'paused' } as object,
});

// Quatro ondas inteiras (4 x largura): deslizar uma onda não deixa emenda nem
// borda descoberta.
function caminhoDaOnda(largura: number, amplitude: number) {
  const meia = largura / 2;
  const controle = amplitude * 2;
  let d = `M0 0 Q${meia / 2} ${-controle} ${meia} 0`;
  for (let k = 2; k <= ondasNaCamada * 2; k++) d += ` T${meia * k} 0`;
  return d;
}

// Amplitude da onda: 4% da altura do interior, nunca menos de 3 px.
export function amplitudeDaOnda(alturaInterna: number) {
  return Math.max(
    alturaInterna * movimentoDaBateria.amplitude,
    movimentoDaBateria.amplitudeMinima,
  );
}

// Fase 0..1 da onda no nativo, com velocidade constante: ao retomar, completa
// só o que falta do ciclo. No web não faz nada (a animação é CSS).
function useFaseNativa(ativo: boolean, ciclo: number, inicial: number) {
  const fase = useRef(new Animated.Value(inicial)).current;
  const faseAtual = useRef(inicial);
  useEffect(() => {
    if (!ativo) return;
    let rodando = true;
    const rodar = () => {
      Animated.timing(fase, {
        toValue: 1,
        duration: ciclo * (1 - faseAtual.current),
        easing: Easing.linear,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!rodando || !finished) return;
        faseAtual.current = 0;
        fase.setValue(0);
        rodar();
      });
    };
    rodar();
    return () => {
      rodando = false;
      fase.stopAnimation((valor) => {
        faseAtual.current = valor;
      });
    };
  }, [ativo, fase, ciclo]);
  return fase;
}

export function Bateria({ tipo, percentual, tamanho }: Props) {
  const { cores } = useTema();
  const medidas = tamanhoDaBateria[tamanho];
  const compacto = tamanho === 'compacto';
  const reduzir = useReduzirMovimento();
  const emMovimento = !reduzir;

  const { largura, altura, contorno } = medidas;
  const larguraInterna = largura - contorno * 2;
  const alturaInterna = altura - contorno * 2;
  const larguraCamada = larguraInterna * ondasNaCamada;
  const nivel = Math.min(100, Math.max(0, Math.round(percentual)));
  const amplitude = amplitudeDaOnda(alturaInterna);
  const espessuraDaCrista = compacto ? 1.5 : 2.5;
  // Folga no topo do desenho para a crista não ser cortada pela borda do SVG.
  const folga = espessuraDaCrista / 2;
  const topo = alturaInterna * (1 - nivel / 100);
  // A crista fica em y = 0 do desenho; a onda sobe e desce `amplitude`.
  const alturaDaOnda = alturaInterna - topo + amplitude * 2;
  const caminho = useMemo(
    () => caminhoDaOnda(larguraInterna, amplitude),
    [larguraInterna, amplitude],
  );

  // No web a onda anda por animação CSS (sem JS por quadro); no nativo, pelo
  // Animated com o driver nativo. Em ambos o React não renderiza por quadro.
  const noWeb = Platform.OS === 'web';
  const comOndaDeTras = compacto;
  const fase = useFaseNativa(emMovimento && !noWeb, ciclos[tipo], 0);
  const faseDeTras = useFaseNativa(
    emMovimento && !noWeb && comOndaDeTras,
    ciclosDeTras[tipo],
    0.5,
  );

  const estiloBase = {
    position: 'absolute',
    left: 0,
    top: topo - amplitude - folga,
    width: larguraCamada,
    height: alturaDaOnda + folga,
  } as const;
  // Parar é pausar: a onda fica onde está, sem pulo, e retoma dali.
  const estiloDaCamada = (valor: Animated.Value, estilosWeb: object[]) =>
    noWeb
      ? [
          estiloBase,
          estilosDaOndaNoWeb.onda,
          ...estilosWeb,
          emMovimento ? estilosDaOndaNoWeb.rodando : estilosDaOndaNoWeb.pausada,
        ]
      : {
          ...estiloBase,
          transform: [
            {
              translateX: valor.interpolate({
                inputRange: [0, 1],
                outputRange: [-larguraInterna, -larguraInterna * 2],
              }),
            },
          ],
        };
  const estiloDaOnda = estiloDaCamada(fase, [estilosDaOndaNoWeb[tipo]]);
  const estiloDaOndaDeTras = estiloDaCamada(faseDeTras, [
    estilosDaOndaNoWeb[tipo === 'leve' ? 'trasLeve' : 'trasPesado'],
  ]);

  const cor = tipo === 'leve' ? cores.liquidoLeve : cores.liquidoPesado;
  const crista = tipo === 'leve' ? cores.cristaLeve : cores.cristaPesado;
  const rotulo = `${nomes[tipo]} ${nivel}%`;

  return (
    <View
      accessible
      role="img"
      aria-label={rotulo}
      style={{
        flexDirection: compacto ? 'row' : 'column',
        alignItems: 'center',
        gap: compacto ? espaco.p8 : espaco.p12,
      }}
    >
      <View style={{ alignItems: 'center' }} aria-hidden>
        <View
          style={{
            width: medidas.terminal,
            height: contorno * 2 + 2,
            borderWidth: contorno,
            borderBottomWidth: 0,
            borderColor: cores.contornoDaBateria,
            borderTopLeftRadius: raio.media / 2,
            borderTopRightRadius: raio.media / 2,
            backgroundColor: cores.interiorDaBateria,
          }}
        />
        <View
          style={{
            width: largura,
            height: altura,
            borderWidth: contorno,
            borderColor: cores.contornoDaBateria,
            borderRadius: compacto ? raio.media / 2 : raio.media,
            backgroundColor: cores.interiorDaBateria,
            overflow: 'hidden',
          }}
        >
          {nivel > 0 && (
            <>
              {comOndaDeTras && (
                <Animated.View testID="onda-tras" style={estiloDaOndaDeTras}>
                  <Svg
                    width={larguraCamada}
                    height={alturaDaOnda + folga}
                    viewBox={`0 ${-amplitude - folga} ${larguraCamada} ${alturaDaOnda + folga}`}
                  >
                    <Path
                      d={`${caminho} L${larguraCamada} ${alturaDaOnda - amplitude} L0 ${alturaDaOnda - amplitude} Z`}
                      fill={cor}
                      fillOpacity={movimentoDaBateria.opacidadeDaOndaDeTras}
                    />
                  </Svg>
                </Animated.View>
              )}
              <Animated.View testID="onda" style={estiloDaOnda}>
                <Svg
                  width={larguraCamada}
                  height={alturaDaOnda + folga}
                  viewBox={`0 ${-amplitude - folga} ${larguraCamada} ${alturaDaOnda + folga}`}
                >
                  <Path
                    d={`${caminho} L${larguraCamada} ${alturaDaOnda - amplitude} L0 ${alturaDaOnda - amplitude} Z`}
                    fill={cor}
                  />
                  <Path
                    d={caminho}
                    fill="none"
                    stroke={crista}
                    strokeWidth={espessuraDaCrista}
                  />
                </Svg>
              </Animated.View>
            </>
          )}
        </View>
      </View>
      <Text
        aria-hidden
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.serifada,
          fontSize: tamanhoDoRotulo[tamanho],
          fontWeight: '600',
        }}
      >
        {rotulo}
      </Text>
    </View>
  );
}
