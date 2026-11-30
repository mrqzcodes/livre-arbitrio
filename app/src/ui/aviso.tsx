import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Icone, type NomeDoIcone } from './icone';
import { useTema } from './tema';
import { espaco, familiaDeFonte, raio, tamanhoDeTexto } from './tokens';

type Props = {
  // Título curto, explicação e, se houver próxima etapa, uma ação (guia, p. 6).
  titulo: string;
  texto: string;
  acao?: ReactNode;
  // Ícone próprio da situação (guia, p. 18); padrão: informação.
  icone?: NomeDoIcone;
};

export function Aviso({ titulo, texto, acao, icone = 'informacao' }: Props) {
  const { cores } = useTema();
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: espaco.p12,
        padding: espaco.p16,
        borderRadius: raio.grande,
        backgroundColor: cores.painel,
      }}
    >
      <Icone nome={icone} cor={cores.texto} tamanho={24} />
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
