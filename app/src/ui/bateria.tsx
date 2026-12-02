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
// `as object`: animationKeyframes e animationPlayState não estão nos tipos do RN.
const ondasNaCamada = 4;

const estilosDaOndaNoWeb = StyleSheet.create({
  onda: {
    animationTimingFunction: 'linear',
    animationIterationCount: 'infinite',
    willChange: 'transform',
  } as object,
  leve: { animationDuration: `${ciclos.leve}ms` } as object,
  pesado: { animationDuration: `${ciclos.pesado}ms` } as object,
  // Só na compacta: camada que envolve a onda e escala na vertical em volta da
  // linha média do líquido (o centro dela). Ida e volta por `alternate`.
  oscilacao: {
    animationKeyframes: [
      {
        from: {
          transform: `scaleY(${movimentoDaBateria.oscilacaoDaCompacta.escalaMinima})`,
        },
        to: {
          transform: `scaleY(${movimentoDaBateria.oscilacaoDaCompacta.escalaMaxima})`,
        },
      },
    ],
    animationDuration: `${movimentoDaBateria.oscilacaoDaCompacta.trecho}ms`,
    animationDirection: 'alternate',
    animationTimingFunction: 'ease-in-out',
    animationIterationCount: 'infinite',
    willChange: 'transform',
  } as object,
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

// Oscilação da compacta no nativo: fase linear de 0 a 1 que vai e volta, cada
// trecho em `trecho` ms. Como a fase é linear, retomar completa só o que falta
// (trecho x distância até o alvo). O ease-in-out sai da escala, que a
// interpola por uma curva de seno (`curvaDaOscilacao`). Só cria o valor na
// compacta.
const passosDaCurva = 16;
const curvaDaOscilacao = Array.from({ length: passosDaCurva + 1 }, (_, k) => {
  const t = k / passosDaCurva;
  const suave = (1 - Math.cos(Math.PI * t)) / 2;
  const { escalaMinima, escalaMaxima } = movimentoDaBateria.oscilacaoDaCompacta;
  return {
    entrada: t,
    saida: escalaMinima + (escalaMaxima - escalaMinima) * suave,
  };
});

function useOscilacaoNativa(existe: boolean, ativo: boolean) {
  const valor = useMemo(
    () => (existe ? new Animated.Value(0) : null),
    [existe],
  );
  const atual = useRef(0);
  const subindo = useRef(true);
  useEffect(() => {
    if (!ativo || !valor) return;
    let rodando = true;
    const trecho = () => {
      const alvo = subindo.current ? 1 : 0;
      Animated.timing(valor, {
        toValue: alvo,
        duration:
          movimentoDaBateria.oscilacaoDaCompacta.trecho *
          Math.abs(alvo - atual.current),
        easing: Easing.linear,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!rodando || !finished) return;
        atual.current = alvo;
        subindo.current = !subindo.current;
        trecho();
      });
    };
    trecho();
    return () => {
      rodando = false;
      valor.stopAnimation((v) => {
        atual.current = v;
      });
    };
  }, [ativo, valor]);
  return valor;
}

// Espessura da linha da crista, em px: 1,5 na compacta e 2,5 nos outros.
export function espessuraDaCristaDe(tamanho: TamanhoDaBateria) {
  return tamanho === 'compacto' ? 1.5 : 2.5;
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
  const espessuraDaCrista = espessuraDaCristaDe(tamanho);
  // Folga no topo do desenho para a crista não ser cortada pela borda do SVG.
  const folga = espessuraDaCrista / 2;
  const topo = alturaInterna * (1 - nivel / 100);
  // A crista fica em y = 0 do desenho; a onda sobe e desce `amplitude`.
  const alturaDaOnda = alturaInterna - topo + amplitude * 2;
  const caminho = useMemo(
    () => caminhoDaOnda(larguraInterna, amplitude),
    [larguraInterna, amplitude],
  );

  // Compacta: a onda oscila na vertical (escalaMinima a escalaMaxima) em volta
  // da linha média, que fica em `topo`. O desenho ganha espaço no topo para a
  // crista maior, e o preenchimento desce fundo o bastante para cobrir, na
  // escala mínima, até o retângulo fixo que preenche o resto do líquido.
  const oscila = compacto;
  const { escalaMinima, escalaMaxima } = movimentoDaBateria.oscilacaoDaCompacta;
  const espacoNoTopo = amplitude * escalaMaxima + folga;
  const fundoDoDesenho = (amplitude * escalaMaxima + 1) / escalaMinima;
  const topoDoRetangulo = topo + amplitude * escalaMaxima;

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

  const oscilacao = useOscilacaoNativa(oscila && !noWeb, emMovimento);

  const estiloBase = {
    position: 'absolute',
    left: -larguraInterna,
    top: oscila ? 0 : topo - amplitude - folga,
    width: larguraCamada,
    height: oscila ? espacoNoTopo + fundoDoDesenho : alturaDaOnda + folga,
  } as const;
  const alturaDoDesenho = oscila
    ? espacoNoTopo + fundoDoDesenho
    : alturaDaOnda + folga;
  const comecoDoDesenho = oscila ? -espacoNoTopo : -amplitude - folga;
  const fundoDoPreenchimento = oscila
    ? fundoDoDesenho
    : alturaDaOnda - amplitude;
  // O centro da camada fica na linha média do líquido: escalar em volta do
  // centro não move o nível, só a altura da crista.
  const estiloDaOscilacao = noWeb
    ? [
        {
          position: 'absolute',
          left: 0,
          top: topo - espacoNoTopo,
          width: larguraInterna,
          height: espacoNoTopo * 2,
        } as const,
        estilosDaOndaNoWeb.oscilacao,
        emMovimento ? estilosDaOndaNoWeb.rodando : estilosDaOndaNoWeb.pausada,
      ]
    : {
        position: 'absolute' as const,
        left: 0,
        top: topo - espacoNoTopo,
        width: larguraInterna,
        height: espacoNoTopo * 2,
        transform: [
          {
            scaleY: oscilacao
              ? oscilacao.interpolate({
                  inputRange: curvaDaOscilacao.map((p) => p.entrada),
                  outputRange: curvaDaOscilacao.map((p) => p.saida),
                })
              : 1,
          },
        ],
      };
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

  const cor = tipo === 'leve' ? cores.liquidoLeve : cores.liquidoPesado;
  const crista = tipo === 'leve' ? cores.cristaLeve : cores.cristaPesado;
  const rotulo = `${nomes[tipo]} ${nivel}%`;
  const onda = (
    <Animated.View testID="onda" style={estiloDaOnda}>
      <Svg
        width={larguraCamada}
        height={alturaDoDesenho}
        viewBox={`0 ${comecoDoDesenho} ${larguraCamada} ${alturaDoDesenho}`}
      >
        <Path
          d={`${caminho} L${larguraCamada} ${fundoDoPreenchimento} L0 ${fundoDoPreenchimento} Z`}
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
  );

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
          {nivel > 0 && oscila && (
            <>
              <View
                testID="preenchimento"
                style={{
                  position: 'absolute',
                  left: 0,
                  top: topoDoRetangulo,
                  width: larguraInterna,
                  height: Math.max(0, alturaInterna - topoDoRetangulo),
                  backgroundColor: cor,
                }}
              />
              <Animated.View testID="oscilacao" style={estiloDaOscilacao}>
                {onda}
              </Animated.View>
            </>
          )}
          {nivel > 0 && !oscila && onda}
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
