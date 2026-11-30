import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Icone } from './icone';
import { useTema } from './tema';
import { espaco, familiaDeFonte, raio, tamanhoDeTexto } from './tokens';

type Props = {
  // Título curto, explicação e, se houver próxima etapa, uma ação (guia, p. 6).
  titulo: string;
  texto: string;
  acao?: ReactNode;
};

export function Aviso({ titulo, texto, acao }: Props) {
  const { cores } = useTema();
  return (
    <View
      role="group"
      aria-label={titulo}
      style={{
        flexDirection: 'row',
        gap: espaco.p12,
        padding: espaco.p16,
        borderRadius: raio.grande,
        borderWidth: 2,
        borderColor: cores.texto,
        backgroundColor: cores.fundo,
      }}
    >
      <Icone nome="informacao" cor={cores.texto} tamanho={24} />
      <View style={{ flex: 1, gap: espaco.p8, alignItems: 'flex-start' }}>
        <Text
          role="heading"
          aria-level={3}
          style={{
            color: cores.texto,
            fontFamily: familiaDeFonte.serifada,
            fontSize: tamanhoDeTexto.texto.celular,
            fontWeight: '600',
          }}
        >
          {titulo}
        </Text>
        <Text
          style={{
            color: cores.textoDeApoio,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.texto.celular,
          }}
        >
          {texto}
        </Text>
        {acao}
      </View>
    </View>
  );
}
