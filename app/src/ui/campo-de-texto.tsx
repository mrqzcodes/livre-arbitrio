import { Text, TextInput, View } from 'react-native';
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
  // Rótulo persistente: fica visível também com o campo preenchido.
  rotulo: string;
  valor: string;
  aoMudar: (valor: string) => void;
  // Texto auxiliar abaixo do campo (por exemplo, a identificação de opcional).
  ajuda?: string;
  // Com limite, o contador "atual/limite" fica sempre visível.
  limite?: number;
  linhas?: number;
  desabilitado?: boolean;
  demonstracao?: Demonstracao;
};

export function CampoDeTexto({
  rotulo,
  valor,
  aoMudar,
  ajuda,
  limite,
  linhas = 1,
  desabilitado = false,
  demonstracao,
}: Props) {
  const { cores } = useTema();
  const { focado, eventos } = useInteracao(demonstracao);
  const multilinha = linhas > 1;
  return (
    <View style={{ gap: espaco.p4 }}>
      <Text
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.serifada,
          fontSize: tamanhoDeTexto.texto.celular,
          fontWeight: '600',
          opacity: desabilitado ? 0.5 : 1,
        }}
      >
        {rotulo}
      </Text>
      <TextInput
        accessibilityLabel={rotulo}
        value={valor}
        onChangeText={aoMudar}
        editable={!desabilitado}
        aria-disabled={desabilitado}
        maxLength={limite}
        multiline={multilinha}
        numberOfLines={multilinha ? linhas : 1}
        onFocus={eventos.onFocus}
        onBlur={eventos.onBlur}
        style={[
          {
            minHeight: alvoMinimo,
            paddingHorizontal: espaco.p12,
            paddingVertical: espaco.p8,
            borderRadius: raio.media,
            borderWidth: 2,
            borderColor: cores.texto,
            backgroundColor: cores.fundo,
            color: cores.texto,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.texto.celular,
            opacity: desabilitado ? 0.5 : 1,
            textAlignVertical: multilinha ? 'top' : 'center',
          },
          estiloDeFoco(cores, focado),
        ]}
      />
      {ajuda || limite !== undefined ? (
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: espaco.p12,
          }}
        >
          <Text
            style={{
              flex: 1,
              color: cores.textoDeApoio,
              fontFamily: familiaDeFonte.semSerifa,
              fontSize: tamanhoDeTexto.textoAuxiliar.celular,
            }}
          >
            {ajuda}
          </Text>
          {limite !== undefined ? (
            <Text
              style={{
                color: cores.textoDeApoio,
                fontFamily: familiaDeFonte.semSerifa,
                fontSize: tamanhoDeTexto.textoAuxiliar.celular,
              }}
            >
              {`${valor.length}/${limite}`}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
