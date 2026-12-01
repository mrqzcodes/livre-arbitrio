import { Text, View } from 'react-native';
import { Icone, type NomeDoIcone } from './icone';
import { useTema } from './tema';
import { espaco, familiaDeFonte, raio, tamanhoDeTexto } from './tokens';

type Props = { rotulo: string; icone?: NomeDoIcone };

// Etiqueta: identifica contexto (guia, p. 6). Não é controle.
export function Etiqueta({ rotulo, icone }: Props) {
  const { cores } = useTema();
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: espaco.p4,
        paddingHorizontal: espaco.p12,
        paddingVertical: espaco.p4,
        borderRadius: raio.pilula,
        borderWidth: 1,
        borderColor: cores.etiquetaBorda,
        backgroundColor: cores.etiqueta,
      }}
    >
      {icone ? <Icone nome={icone} cor={cores.texto} tamanho={14} /> : null}
      <Text
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.textoAuxiliar.celular,
        }}
      >
        {rotulo}
      </Text>
    </View>
  );
}
