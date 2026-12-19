import { Text, View } from 'react-native';
import { Interruptor } from '../../ui/interruptor';
import { SelecaoSegmentada } from '../../ui/selecao';
import { useTema } from '../../ui/tema';
import { espaco, familiaDeFonte, tamanhoDeTexto } from '../../ui/tokens';

// "É uma escolha" com o prazo de retorno, que só aparece quando é escolha.
export function SecaoDeEscolha({
  escolha,
  aoMudarEscolha,
  prazos,
  prazo,
  aoMudarPrazo,
}: {
  escolha: boolean;
  aoMudarEscolha: (valor: boolean) => void;
  prazos: { valor: string; rotulo: string }[];
  prazo: string;
  aoMudarPrazo: (valor: string) => void;
}) {
  const { cores } = useTema();
  return (
    <View
      style={{
        gap: espaco.p8,
        paddingTop: espaco.p8,
        borderTopWidth: 1,
        borderTopColor: cores.linha,
      }}
    >
      <Interruptor
        rotulo="É uma escolha"
        ligado={escolha}
        aoAlternar={aoMudarEscolha}
      />
      {escolha ? (
        <View style={{ gap: espaco.p8 }}>
          <Text
            style={{
              color: cores.texto,
              fontFamily: familiaDeFonte.semSerifa,
              fontSize: tamanhoDeTexto.texto.celular,
            }}
          >
            Prazo de retorno
          </Text>
          <SelecaoSegmentada
            nome="Prazo de retorno"
            opcoes={prazos}
            valor={prazo}
            aoMudar={aoMudarPrazo}
          />
        </View>
      ) : null}
    </View>
  );
}
