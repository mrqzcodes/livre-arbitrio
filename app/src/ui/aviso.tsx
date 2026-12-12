import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Icone, type NomeDoIcone } from './icone';
import { useTema } from './tema';
import { aviso, espaco, familiaDeFonte, raio, tamanhoDeTexto } from './tokens';

type Props = {
  // Sem título, o aviso é uma frase única (D-06). Com título, vale a estrutura
  // título, explicação e ação (guia, p. 6; D-09).
  titulo?: string;
  texto: string;
  acao?: ReactNode;
  // Ícone próprio da situação (guia, p. 18); padrão: informação.
  icone?: NomeDoIcone;
  // Texto em seminegrito (aviso "não é terapia", D-07).
  destaque?: boolean;
  testID?: string;
};

export function Aviso({
  titulo,
  texto,
  acao,
  icone = 'informacao',
  destaque = false,
  testID,
}: Props) {
  const { cores } = useTema();
  return (
    <View
      testID={testID}
      style={{
        flexDirection: 'row',
        gap: espaco.p12,
        paddingVertical: aviso.paddingVertical,
        paddingHorizontal: aviso.paddingHorizontal,
        borderRadius: raio.grande,
        backgroundColor: cores.painel,
      }}
    >
      <Icone nome={icone} cor={cores.texto} tamanho={aviso.icone} />
      <View style={{ flex: 1, gap: espaco.p8, alignItems: 'flex-start' }}>
        {titulo ? (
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
        ) : null}
        <Text
          style={{
            color: titulo ? cores.textoDeApoio : cores.texto,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.texto.celular,
            lineHeight: aviso.alturaDeLinha,
            fontWeight: destaque ? '600' : undefined,
          }}
        >
          {texto}
        </Text>
        {acao}
      </View>
    </View>
  );
}
