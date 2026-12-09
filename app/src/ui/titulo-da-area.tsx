import { Platform, StyleSheet, Text, View } from 'react-native';
import { useLayoutDeCelular } from './layout';
import { useTema } from './tema';
import { coresPorVariavel } from './tema-inicial';
import { espaco, familiaDeFonte, tamanhoDeTexto } from './tokens';

type Props = { titulo: string };

// Na web, tudo vem de classes (StyleSheet.create), com a cor pela variável CSS
// do tema: o HTML estático não pode levar atributo style (CSP). O tamanho do
// computador é outra classe, escolhida só depois da medição da janela; o HTML
// estático e a hidratação usam a do celular.
const estilos = StyleSheet.create({
  caixa: { padding: espaco.p16 },
  titulo: {
    color: coresPorVariavel.texto,
    fontFamily: familiaDeFonte.serifada,
    fontSize: tamanhoDeTexto.tituloDaPagina.celular,
    fontWeight: '700',
  },
  tituloNoComputador: {
    fontSize: tamanhoDeTexto.tituloDaPagina.computador,
  },
});

export function TituloDaArea({ titulo }: Props) {
  const { cores } = useTema();
  const celular = useLayoutDeCelular();
  const web = Platform.OS === 'web';
  const estilo = celular
    ? estilos.titulo
    : [estilos.titulo, estilos.tituloNoComputador];
  return (
    <View style={estilos.caixa}>
      <Text
        role="heading"
        aria-level={1}
        style={
          web ? estilo : StyleSheet.flatten([estilo, { color: cores.texto }])
        }
      >
        {titulo}
      </Text>
    </View>
  );
}
