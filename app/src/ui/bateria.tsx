import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Platform, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  useOndaEmMovimento,
  type ModoDeMovimento,
} from './movimento-da-bateria';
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
  // Padrão: parado no compacto e por até 5 s nas telas do diário nos demais.
  movimento?: ModoDeMovimento;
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

// Duas ondas inteiras (2 x largura), para deslizar uma onda sem emenda.
function caminhoDaOnda(largura: number, amplitude: number) {
  const meia = largura / 2;
  const controle = amplitude * 2;
  return `M0 0 Q${meia / 2} ${-controle} ${meia} 0 T${largura} 0 T${
    largura * 1.5
  } 0 T${largura * 2} 0`;
}

export function Bateria({ tipo, percentual, tamanho, movimento }: Props) {
  const { cores } = useTema();
  const medidas = tamanhoDaBateria[tamanho];
  const modo: ModoDeMovimento =
    movimento ?? (tamanho === 'compacto' ? 'parado' : 'diario');
  const emMovimento = useOndaEmMovimento(modo, percentual);

  const { largura, altura, contorno } = medidas;
  const larguraInterna = largura - contorno * 2;
  const alturaInterna = altura - contorno * 2;
  const nivel = Math.min(100, Math.max(0, Math.round(percentual)));
  const amplitude = alturaInterna * movimentoDaBateria.amplitude;
  const topo = alturaInterna * (1 - nivel / 100);
  // A crista fica em y = 0 do desenho; a onda sobe e desce `amplitude`.
  const alturaDaOnda = alturaInterna - topo + amplitude * 2;
  const caminho = useMemo(
    () => caminhoDaOnda(larguraInterna, amplitude),
    [larguraInterna, amplitude],
  );

  const fase = useRef(new Animated.Value(0)).current;
  const faseAtual = useRef(0);
  useEffect(() => {
    const ouvinte = fase.addListener(({ value }) => {
      faseAtual.current = value;
    });
    return () => fase.removeListener(ouvinte);
  }, [fase]);
  useEffect(() => {
    if (!emMovimento) return;
    let ativo = true;
    // Velocidade constante: ao retomar, completa só o que falta do ciclo.
    const ciclo = () => {
      Animated.timing(fase, {
        toValue: 1,
        duration: ciclos[tipo] * (1 - faseAtual.current),
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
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
  }, [emMovimento, fase, tipo]);

  const cor = tipo === 'leve' ? cores.liquidoLeve : cores.liquidoPesado;
  const crista = tipo === 'leve' ? cores.cristaLeve : cores.cristaPesado;
  const rotulo = `${nomes[tipo]} ${nivel}%`;
  const compacto = tamanho === 'compacto';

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
            <Animated.View
              testID="onda"
              style={{
                position: 'absolute',
                left: 0,
                top: topo - amplitude,
                width: larguraInterna * 2,
                height: alturaDaOnda,
                transform: [
                  {
                    translateX: fase.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -larguraInterna],
                    }),
                  },
                ],
              }}
            >
              <Svg
                width={larguraInterna * 2}
                height={alturaDaOnda}
                viewBox={`0 ${-amplitude} ${larguraInterna * 2} ${alturaDaOnda}`}
              >
                <Path
                  d={`${caminho} L${larguraInterna * 2} ${alturaDaOnda - amplitude} L0 ${alturaDaOnda - amplitude} Z`}
                  fill={cor}
                />
                <Path
                  d={caminho}
                  fill="none"
                  stroke={crista}
                  strokeWidth={compacto ? 1.5 : 2.5}
                />
              </Svg>
            </Animated.View>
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
