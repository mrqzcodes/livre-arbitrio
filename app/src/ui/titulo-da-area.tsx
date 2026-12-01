import { Platform, StyleSheet, Text, View } from 'react-native';
import { useTema } from './tema';
import { coresPorVariavel } from './tema-inicial';
import { espaco, familiaDeFonte, tamanhoDeTexto } from './tokens';

type Props = { titulo: string };

// Na web, tudo vem de classes (StyleSheet.create), com a cor pela variável CSS
// do tema: o HTML estático não pode levar atributo style (CSP).
const estilos = StyleSheet.create({
  caixa: { padding: espaco.p16 },
  titulo: {
    color: coresPorVariavel.texto,
    fontFamily: familiaDeFonte.serifada,
    fontSize: tamanhoDeTexto.tituloDaPagina.celular,
  },
});

export function TituloDaArea({ titulo }: Props) {
  const { cores } = useTema();
  const web = Platform.OS === 'web';
  return (
    <View style={estilos.caixa}>
      <Text
        role="heading"
        aria-level={1}
        style={web ? estilos.titulo : { ...estilos.titulo, color: cores.texto }}
      >
        {titulo}
      </Text>
    </View>
  );
}
