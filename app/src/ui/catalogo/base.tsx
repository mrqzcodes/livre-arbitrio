import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useTema } from '../tema';
import { espaco, familiaDeFonte, tamanhoDeTexto } from '../tokens';

export function Secao({
  titulo,
  children,
}: {
  titulo: string;
  children: ReactNode;
}) {
  const { cores } = useTema();
  return (
    <View style={{ gap: espaco.p12 }}>
      <Text
        role="heading"
        aria-level={2}
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.serifada,
          fontSize: tamanhoDeTexto.tituloDeSecao.celular,
        }}
      >
        {titulo}
      </Text>
      {children}
    </View>
  );
}

export function Linha({
  legenda,
  children,
}: {
  legenda: string;
  children: ReactNode;
}) {
  const { cores } = useTema();
  return (
    <View style={{ gap: espaco.p4, alignItems: 'flex-start' }}>
      <Text
        style={{
          color: cores.textoDeApoio,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.textoAuxiliar.celular,
        }}
      >
        {legenda}
      </Text>
      {children}
    </View>
  );
}

export const semAcao = () => {};
