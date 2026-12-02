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

const tamanhoDoRotulo = {
  grande: tamanhoDeTexto.tituloDeSecao.celular,
  medio: tamanhoDeTexto.texto.celular,
  compacto: tamanhoDeTexto.textoAuxiliar.celular,
} as const;

// No web a onda anda por animação CSS, na camada de composição do navegador:
// sem JavaScript por quadro e sem render do React. A camada tem QUATRO ondas
// (4 x a largura do interior), começa uma onda à esquerda do interior e desliza
// uma onda inteira, de 0 a -largura em px. Assim as duas bordas da camada
// ficam além das bordas do interior em qualquer fase do ciclo. Com 2 ondas, a
// borda da camada coincidia com a do interior no começo e no fim do ciclo e,
// em tela de DPR fracionário (Chrome no Windows, DPR 2,0000000298), a coluna
// de pixels da borda ficava sem líquido e aparecia branca na virada.
// O recorte do interior é `clip-path` num invólucro, não `overflow: hidden`.
// `as object`: animationKeyframes e animationPlayState não estão nos tipos do RN.
const ondasNaCamada = 4;

const estilosDaOndaNoWeb = StyleSheet.create({
  onda: {
    animationTimingFunction: 'linear',
    animationIterationCount: 'infinite',
  } as object,
  leve: { animationDuration: `${ciclos.leve}ms` } as object,
  pesado: { animationDuration: `${ciclos.pesado}ms` } as object,
  rodando: { animationPlayState: 'running' } as object,
  pausada: { animationPlayState: 'paused' } as object,
});

// Os keyframes dependem da largura do interior (px), um conjunto por tamanho.
const keyframesPorLargura = new Map<number, object>();
function estiloDosKeyframes(larguraInterna: number) {
  let estilo = keyframesPorLargura.get(larguraInterna);
  if (!estilo) {
    estilo = StyleSheet.create({
      k: {
        animationKeyframes: [
          {
            from: { transform: 'translateX(0px)' },
            to: { transform: `translateX(${-larguraInterna}px)` },
          },
        ],
      } as object,
    }).k;
    keyframesPorLargura.set(larguraInterna, estilo);
  }
  return estilo;
}

// No nativo o recorte é o overflow do pai; o invólucro só preenche o interior.
const estiloDoRecorteNativo = StyleSheet.absoluteFill;

function recorteNoWeb(raioInterno: number) {
  return {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    clipPath: `inset(0px round ${raioInterno}px)`,
  } as object;
}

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

  const fase = useRef(new Animated.Value(0)).current;
  const faseAtual = useRef(0);
  // No web a onda anda por animação CSS (sem JS por quadro); no nativo, pelo
  // Animated com o driver nativo. Em ambos o React não renderiza por quadro.
  const noWeb = Platform.OS === 'web';
  useEffect(() => {
    if (!emMovimento || noWeb) return;
    let ativo = true;
    // Velocidade constante: ao retomar, completa só o que falta do ciclo.
    const ciclo = () => {
      Animated.timing(fase, {
        toValue: 1,
        duration: ciclos[tipo] * (1 - faseAtual.current),
        easing: Easing.linear,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!ativo || !finished) return;
        fase.setValue(0);
        ciclo();
      });
    };
    ciclo();
    return () => {
      ativo = false;
      fase.stopAnimation((valor) => {
        faseAtual.current = valor;
      });
    };
  }, [emMovimento, fase, tipo, noWeb]);

  const estiloBase = {
    position: 'absolute',
    left: -larguraInterna,
    top: topo - amplitude - folga,
    width: larguraCamada,
    height: alturaDaOnda + folga,
  } as const;
  // Parar é pausar: a onda fica onde está, sem pulo, e retoma dali.
  const estiloDaOnda = noWeb
    ? [
        estiloBase,
        estilosDaOndaNoWeb.onda,
        estiloDosKeyframes(larguraInterna),
        estilosDaOndaNoWeb[tipo],
        emMovimento ? estilosDaOndaNoWeb.rodando : estilosDaOndaNoWeb.pausada,
      ]
    : {
        ...estiloBase,
        transform: [
          {
            translateX: fase.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -larguraInterna],
            }),
          },
        ],
      };

  const raioExterno = compacto ? raio.media / 2 : raio.media;
  const raioInterno = Math.max(0, raioExterno - contorno);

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
            borderRadius: raioExterno,
            backgroundColor: cores.interiorDaBateria,
            overflow: noWeb ? 'visible' : 'hidden',
          }}
        >
          {nivel > 0 && (
            <View
              testID="recorte"
              pointerEvents="none"
              style={noWeb ? recorteNoWeb(raioInterno) : estiloDoRecorteNativo}
            >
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
            </View>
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
