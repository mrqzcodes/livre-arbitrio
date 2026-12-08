import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useTema } from './tema';
import { espaco, familiaDeFonte, painel, raio, tamanhoDeTexto } from './tokens';

type Props = { titulo?: string; children: ReactNode };

// Painel: agrupa conteúdo sobre a Sálvia clara (modo claro).
export function Painel({ titulo, children }: Props) {
  const { cores } = useTema();
  return (
    <View
      style={{
        gap: espaco.p12,
        padding: painel.padding,
        borderRadius: raio.grande,
        backgroundColor: cores.painel,
      }}
    >
      {titulo ? (
        <Text
          role="heading"
          aria-level={2}
          style={{
            color: cores.texto,
            fontFamily: familiaDeFonte.serifada,
            fontSize: tamanhoDeTexto.tituloDeSecao.celular,
            fontWeight: painel.pesoDoTitulo,
          }}
        >
          {titulo}
        </Text>
      ) : null}
      {children}
    </View>
  );
}
