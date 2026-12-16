import { useId } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  aoTeclarEspaco,
  estiloDeFoco,
  useInteracao,
  type Demonstracao,
} from './interacao';
import { useTema } from './tema';
import {
  alvoMinimo,
  espaco,
  estadoDeInteracao,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from './tokens';

type Props = {
  rotulo: string;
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

export function Interruptor({
  rotulo,
  descricao,
  ligado,
  aoAlternar,
  desabilitado = false,
  demonstracao,
}: Props) {
  const { cores } = useTema();
  const { focado, pressionado, eventos } = useInteracao(demonstracao);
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
      <View style={{ flexShrink: 1 }}>
        <Text
          style={{
            color: cores.texto,
            fontFamily: familiaDeFonte.serifada,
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
              fontFamily: familiaDeFonte.serifada,
              fontSize: tamanhoDeTexto.textoAuxiliar.celular,
            }}
          >
            {descricao}
          </Text>
        ) : null}
      </View>
      <View
        style={{
          width: larguraDaTrilha,
          height: alturaDaTrilha,
          borderRadius: raio.pilula,
          // Guia, p. 6: trilha Sálvia clara com botão verde; o estado vem da
          // posição do botão e é anunciado por aria-checked.
          backgroundColor: cores.painel,
          justifyContent: 'center',
          paddingHorizontal: 4,
          alignItems: ligado ? 'flex-end' : 'flex-start',
        }}
      >
        <View
          style={{
            width: botao,
            height: botao,
            borderRadius: raio.pilula,
            backgroundColor: cores.liquidoLeve,
          }}
        />
      </View>
    </Pressable>
  );
}
