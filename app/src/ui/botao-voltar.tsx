import { Text } from 'react-native';
import { Icone } from './icone';
import { estiloDeFoco, useInteracao } from './interacao';
import { PressionavelAnimado, useEncolherAoToque } from './movimento';
import { useTema } from './tema';
import {
  alvoMinimo,
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from './tokens';

type Props = { aoPressionar: () => void };

// "Voltar" do registro aberto (D-03): seta e texto no azul ardósia, alvo de
// 44 px de altura, sem contorno. Leva de volta para onde a pessoa estava.
export function BotaoVoltar({ aoPressionar }: Props) {
  const { cores } = useTema();
  const { focado, pressionado, sobre, eventos } = useInteracao();
  const encolher = useEncolherAoToque(pressionado);
  return (
    <PressionavelAnimado
      role="button"
      accessibilityLabel="Voltar"
      onPress={aoPressionar}
      {...eventos}
      style={[
        {
          alignSelf: 'flex-start',
          minHeight: alvoMinimo,
          minWidth: alvoMinimo,
          flexDirection: 'row',
          alignItems: 'center',
          gap: espaco.p8,
          paddingHorizontal: espaco.p4,
          borderRadius: raio.media,
        },
        sobre && { backgroundColor: cores.painel },
        encolher,
        estiloDeFoco(cores, focado),
      ]}
    >
      <Icone nome="setaParaEsquerda" cor={cores.acaoSecundaria} />
      <Text
        style={{
          color: cores.acaoSecundaria,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.texto.celular,
        }}
      >
        Voltar
      </Text>
    </PressionavelAnimado>
  );
}
