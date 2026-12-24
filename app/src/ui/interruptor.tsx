import { useId } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import {
  aoTeclarEspaco,
  estiloDeFoco,
  useInteracao,
  type Demonstracao,
} from './interacao';
import { corEntre, useProgresso } from './movimento';
import { useTema } from './tema';
import {
  alvoMinimo,
  curva,
  duracao,
  espaco,
  estadoDeInteracao,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from './tokens';

type Props = {
  rotulo: string;
  // false: o rótulo é só o nome acessível; o que o interruptor liga está escrito ao
  // lado dele (Pilares).
  rotuloVisivel?: boolean;
  // Texto menor sob o rótulo; vira a descrição do interruptor (guia, p. 13).
  descricao?: string;
  ligado: boolean;
  aoAlternar: (ligado: boolean) => void;
  desabilitado?: boolean;
  demonstracao?: Demonstracao;
};

const larguraDaTrilha = 52;
const alturaDaTrilha = 32;
const botao = 20;
const bordaDaTrilha = 2;
const folgaDoBotao = 2;
const percurso = larguraDaTrilha - botao - 2 * (bordaDaTrilha + folgaDoBotao);

export function Interruptor({
  rotulo,
  rotuloVisivel = true,
  descricao,
  ligado,
  aoAlternar,
  desabilitado = false,
  demonstracao,
}: Props) {
  const { cores } = useTema();
  const { focado, pressionado, sobre, eventos } = useInteracao(demonstracao);
  const cor = useProgresso(ligado, duracao.corDoInterruptor, curva.cor);
  const posicao = useProgresso(ligado, duracao.botaoDoInterruptor, curva.saida);
  const { trilhaDoInterruptorDesligado, selecionada } = cores;
  const estiloDaTrilha = useAnimatedStyle(() => ({
    backgroundColor: corEntre(
      cor.value,
      trilhaDoInterruptorDesligado,
      selecionada,
    ),
  }));
  const estiloDoBotao = useAnimatedStyle(() => ({
    transform: [{ translateX: percurso * posicao.value }],
  }));
  const idDaDescricao = useId();
  return (
    <Pressable
      role="switch"
      aria-checked={ligado}
      aria-disabled={desabilitado}
      accessibilityLabel={rotulo}
      {...(descricao
        ? {
            'aria-describedby': idDaDescricao,
            accessibilityHint: descricao,
          }
        : {})}
      disabled={desabilitado}
      onPress={() => aoAlternar(!ligado)}
      {...aoTeclarEspaco(() => aoAlternar(!ligado))}
      {...eventos}
      style={[
        {
          minHeight: alvoMinimo,
          flexDirection: 'row',
          alignItems: 'center',
          gap: espaco.p12,
          opacity: desabilitado
            ? estadoDeInteracao.opacidadeDesabilitado
            : pressionado
              ? estadoDeInteracao.opacidadePressionado
              : 1,
          borderRadius: raio.media,
        },
        estiloDeFoco(cores, focado),
      ]}
    >
      <Animated.View
        style={[
          {
            width: larguraDaTrilha,
            height: alturaDaTrilha,
            borderRadius: raio.pilula,
            borderWidth: bordaDaTrilha,
            borderColor:
              sobre && !desabilitado ? cores.texto : cores.bordaDoInterruptor,
            justifyContent: 'center',
            paddingHorizontal: folgaDoBotao,
            alignItems: 'flex-start',
          },
          // Guia, p. 15 e 17: ligado em Verde de seleção, desligado na trilha
          // neutra, botão branco. A borda de 2 px dá o 3:1 contra a tela nos
          // dois estados (VF-06); o estado também é anunciado por aria-checked.
          estiloDaTrilha,
        ]}
      >
        <Animated.View
          style={[
            {
              width: botao,
              height: botao,
              borderRadius: raio.pilula,
              backgroundColor: cores.botaoDoInterruptor,
            },
            estiloDoBotao,
          ]}
        />
      </Animated.View>
      {rotuloVisivel ? (
        <View style={{ flexShrink: 1 }}>
          <Text
            style={{
              color: cores.texto,
              fontFamily: familiaDeFonte.semSerifa,
              fontSize: tamanhoDeTexto.texto.celular,
              fontWeight: '600',
            }}
          >
            {rotulo}
          </Text>
          {descricao ? (
            <Text
              nativeID={idDaDescricao}
              style={{
                color: cores.textoDeApoio,
                fontFamily: familiaDeFonte.semSerifa,
                fontSize: tamanhoDeTexto.textoAuxiliar.celular,
              }}
            >
              {descricao}
            </Text>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}
