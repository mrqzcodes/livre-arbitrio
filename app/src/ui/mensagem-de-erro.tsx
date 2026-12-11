import { Text, View } from 'react-native';
import { Icone } from './icone';
import { useTema } from './tema';
import { campoDeTexto, familiaDeFonte, tamanhoDeTexto } from './tokens';

// Mensagem de erro (D-02): ícone e texto na cor do erro, sobre o fundo da tela,
// nunca sobre o painel. Ligada ao campo por aria-describedby.
export function MensagemDeErro({
  id,
  texto,
  alerta,
}: {
  id: string;
  texto: string;
  // Erro que não é de um campo: o leitor de tela anuncia na hora.
  alerta?: boolean;
}) {
  const { cores } = useTema();
  return (
    <View
      id={id}
      role={alerta ? 'alert' : undefined}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: campoDeTexto.entreIconeETexto,
      }}
    >
      <Icone
        nome="alerta"
        cor={cores.erro}
        tamanho={campoDeTexto.iconeDoErro}
      />
      <Text
        style={{
          flex: 1,
          color: cores.erro,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.texto.celular,
        }}
      >
        {texto}
      </Text>
    </View>
  );
}
