import { Text, View } from 'react-native';
import { Icone, type NomeDoIcone } from './icone';
import { useTema } from './tema';
import {
  espaco,
  etiqueta,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from './tokens';

type Props = { rotulo: string; icone?: NomeDoIcone; testID?: string };

// Etiqueta: identifica contexto (guia, p. 6). Não é controle.
export function Etiqueta({ rotulo, icone, testID }: Props) {
  const { cores } = useTema();
  return (
    <View
      testID={testID}
      style={{
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: espaco.p4,
        paddingHorizontal: etiqueta.paddingHorizontal,
        paddingVertical: etiqueta.paddingVertical,
        borderRadius: raio.pilula,
        borderWidth: etiqueta.borda,
        borderColor: cores.etiquetaBorda,
        backgroundColor: cores.etiqueta,
      }}
    >
      {icone ? <Icone nome={icone} cor={cores.texto} tamanho={14} /> : null}
      <Text
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.texto.celular,
          lineHeight: etiqueta.alturaDeLinha,
        }}
      >
        {rotulo}
      </Text>
    </View>
  );
}
