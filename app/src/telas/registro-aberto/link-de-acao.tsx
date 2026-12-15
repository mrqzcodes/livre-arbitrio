import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { estiloDeFoco, useInteracao } from '../../ui/interacao';
import { useTema } from '../../ui/tema';
import {
  alvoMinimo,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    link: {
      minHeight: alvoMinimo,
      justifyContent: 'center',
      alignSelf: 'flex-start',
      borderRadius: raio.media,
    },
    texto: {
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.texto.celular,
      textDecorationLine: 'underline',
    },
    comum: { color: paleta.acaoSecundaria },
    apagar: { color: paleta.erro },
  }),
);

type Props = {
  rotulo: string;
  href: Href;
  // "apagar" usa a terracota; o resto, o azul ardósia (D-04).
  tom?: 'comum' | 'apagar';
};

// Link de texto de 44 px ou mais (D-04: "Responder antes do prazo" e "Apagar
// pedido de retorno").
export function LinkDeAcao({ rotulo, href, tom = 'comum' }: Props) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, eventos } = useInteracao();
  return (
    <Link href={href} asChild>
      <Pressable
        role="link"
        {...eventos}
        style={[estilos.link, estiloDeFoco(cores, focado)]}
      >
        <Text style={[estilos.texto, estilos[tom]]}>{rotulo}</Text>
      </Pressable>
    </Link>
  );
}
