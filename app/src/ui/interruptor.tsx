import { Pressable, Text, View } from 'react-native';
import { estiloDeFoco, useInteracao, type Demonstracao } from './interacao';
import { useTema } from './tema';
import {
  alvoMinimo,
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from './tokens';

type Props = {
  rotulo: string;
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
  ligado,
  aoAlternar,
  desabilitado = false,
  demonstracao,
}: Props) {
  const { cores } = useTema();
  const { focado, pressionado, eventos } = useInteracao(demonstracao);
  return (
    <Pressable
      role="switch"
      aria-checked={ligado}
      aria-disabled={desabilitado}
      accessibilityLabel={rotulo}
      disabled={desabilitado}
      onPress={() => aoAlternar(!ligado)}
      {...eventos}
      style={[
        {
          minHeight: alvoMinimo,
          flexDirection: 'row',
          alignItems: 'center',
          gap: espaco.p12,
          opacity: desabilitado ? 0.5 : pressionado ? 0.8 : 1,
          borderRadius: raio.media,
        },
        estiloDeFoco(cores, focado),
      ]}
    >
      <Text
        style={{
          flexShrink: 1,
          color: cores.texto,
          fontFamily: familiaDeFonte.serifada,
          fontSize: tamanhoDeTexto.texto.celular,
          fontWeight: '600',
        }}
      >
        {rotulo}
      </Text>
      <View
        style={{
          width: larguraDaTrilha,
          height: alturaDaTrilha,
          borderRadius: raio.pilula,
          borderWidth: 2,
          borderColor: ligado ? cores.selecionada : cores.texto,
          backgroundColor: ligado ? cores.selecionada : 'transparent',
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
            backgroundColor: ligado ? cores.textoSobreSelecionada : cores.texto,
          }}
        />
      </View>
    </Pressable>
  );
}
