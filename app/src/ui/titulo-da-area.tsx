import { Text, View } from 'react-native';
import { useTema } from './tema';
import { espaco, familiaDeFonte, tamanhoDeTexto } from './tokens';

type Props = { titulo: string };

export function TituloDaArea({ titulo }: Props) {
  const { cores } = useTema();
  return (
    <View style={{ padding: espaco.p16 }}>
      <Text
        role="heading"
        aria-level={1}
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.serifada,
          fontSize: tamanhoDeTexto.tituloDaPagina.celular,
        }}
      >
        {titulo}
      </Text>
    </View>
  );
}
