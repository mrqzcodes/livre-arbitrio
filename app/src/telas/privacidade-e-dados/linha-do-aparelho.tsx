import { Pressable, Text, View } from 'react-native';
import { Icone, type NomeDoIcone } from '../../ui/icone';
import { aoTeclarEnter, estiloDeFoco, useInteracao } from '../../ui/interacao';
import { useTema } from '../../ui/tema';
import {
  espaco,
  estadoDeInteracao,
  familiaDeFonte,
  linhaDeLista,
  tamanhoDeTexto,
} from '../../ui/tokens';

type Props = {
  icone: NomeDoIcone;
  nome: string;
  // Sem `aoPressionar` a linha não abre página: vira informação com o sinal
  // de feito (app instalado, D-06).
  aoPressionar?: () => void;
  feita?: boolean;
};

// Linha de 56 px do grupo "Neste aparelho" (D-06): ícone, nome e seta.
export function LinhaDoAparelho({
  icone,
  nome,
  aoPressionar,
  feita = false,
}: Props) {
  const { cores } = useTema();
  const { focado, pressionado, sobre, eventos } = useInteracao();
  const conteudo = (
    <>
      <Icone nome={icone} cor={cores.texto} tamanho={linhaDeLista.icone} />
      <Text
        style={{
          flex: 1,
          color: cores.texto,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.texto.celular,
        }}
      >
        {nome}
      </Text>
      {feita ? (
        <Icone nome="feito" cor={cores.texto} tamanho={linhaDeLista.icone} />
      ) : (
        <Icone
          nome="setaParaDireita"
          cor={cores.texto}
          tamanho={linhaDeLista.icone}
        />
      )}
    </>
  );
  const base = {
    minHeight: linhaDeLista.altura,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.p12,
    paddingHorizontal: espaco.p16,
    borderTopWidth: linhaDeLista.borda,
    borderTopColor: cores.linha,
  } as const;
  if (!aoPressionar)
    return (
      <View style={base} testID="linha-sem-acao">
        {conteudo}
      </View>
    );
  return (
    <Pressable
      role="link"
      accessibilityLabel={nome}
      onPress={aoPressionar}
      {...aoTeclarEnter(aoPressionar)}
      {...eventos}
      style={[
        base,
        { opacity: pressionado ? estadoDeInteracao.opacidadePressionado : 1 },
        sobre && { backgroundColor: cores.fundo },
        // Anel por dentro da linha: o grupo corta o que sai da borda.
        focado
          ? { ...estiloDeFoco(cores, true), outlineOffset: -2 }
          : undefined,
      ]}
    >
      {conteudo}
    </Pressable>
  );
}
