import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, type PressableProps } from 'react-native';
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
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
      textDecorationLine: 'underline',
    },
    comum: { color: paleta.acaoSecundaria },
    apagar: { color: paleta.apagar },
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
// O Link com asChild repassa o `style` do filho direto ao DOM, e o navegador
// recusa uma lista: os estilos em lista ficam neste componente filho.
function CorpoDoLinkDeAcao({
  rotulo,
  tom = 'comum',
  ...resto
}: PressableProps & Omit<Props, 'href'>) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, sobre, eventos } = useInteracao();
  return (
    <Pressable
      role="link"
      {...resto}
      {...eventos}
      style={[estilos.link, estiloDeFoco(cores, focado)]}
    >
      <Text
        style={[estilos.texto, estilos[tom], sobre && { color: cores.texto }]}
      >
        {rotulo}
      </Text>
    </Pressable>
  );
}

export function LinkDeAcao({ rotulo, href, tom = 'comum' }: Props) {
  return (
    <Link href={href} asChild>
      <CorpoDoLinkDeAcao rotulo={rotulo} tom={tom} />
    </Link>
  );
}
