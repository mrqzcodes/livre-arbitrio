import { Pressable, Text, View } from 'react-native';
import { Icone } from './icone';
import {
  aoTeclarEspaco,
  estiloDeFoco,
  useInteracao,
  type Demonstracao,
} from './interacao';
import { useTema } from './tema';
import {
  alvoMinimo,
  espaco,
  estadoDeInteracao,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from './tokens';

export type Opcao<T extends string> = {
  valor: T;
  rotulo: string;
  desabilitada?: boolean;
  demonstracao?: Demonstracao;
};

type OpcaoVisualProps = {
  rotulo: string;
  selecionada: boolean;
  desabilitada: boolean;
  papel: 'radio' | 'checkbox';
  raioDoCanto: number;
  aoPressionar: () => void;
  demonstracao?: Demonstracao;
};

// Opção selecionada: Verde de seleção, texto claro e sinal de marcado. O
// estado também é anunciado (aria-checked), não depende só da cor.
function OpcaoVisual({
  rotulo,
  selecionada,
  desabilitada,
  papel,
  raioDoCanto,
  aoPressionar,
  demonstracao,
}: OpcaoVisualProps) {
  const { cores } = useTema();
  const { focado, pressionado, eventos } = useInteracao(demonstracao);
  const cor = selecionada ? cores.textoSobreSelecionada : cores.texto;
  return (
    <Pressable
      role={papel}
      aria-checked={selecionada}
      aria-disabled={desabilitada}
      accessibilityLabel={rotulo}
      disabled={desabilitada}
      onPress={aoPressionar}
      {...aoTeclarEspaco(aoPressionar)}
      {...eventos}
      style={[
        {
          minHeight: alvoMinimo,
          minWidth: alvoMinimo,
          paddingHorizontal: espaco.p16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: espaco.p8,
          borderRadius: raioDoCanto,
          borderWidth: 2,
          borderColor: selecionada ? cores.selecionada : cores.texto,
          backgroundColor: selecionada ? cores.selecionada : 'transparent',
          opacity: desabilitada
            ? estadoDeInteracao.opacidadeDesabilitado
            : pressionado
              ? estadoDeInteracao.opacidadePressionado
              : 1,
        },
        estiloDeFoco(cores, focado, selecionada),
      ]}
    >
      {selecionada ? <Icone nome="marcado" cor={cor} tamanho={16} /> : null}
      <Text
        style={{
          color: cor,
          fontFamily: familiaDeFonte.serifada,
          fontSize: tamanhoDeTexto.texto.celular,
          fontWeight: '600',
        }}
      >
        {rotulo}
      </Text>
    </Pressable>
  );
}

type PropsDaSegmentada<T extends string> = {
  // Nome do grupo para leitor de tela (por exemplo, o rótulo da pergunta).
  nome: string;
  opcoes: Opcao<T>[];
  valor: T;
  aoMudar: (valor: T) => void;
};

// Seleção segmentada: uma opção por vez (período ou intensidade, guia p. 6).
export function SelecaoSegmentada<T extends string>({
  nome,
  opcoes,
  valor,
  aoMudar,
}: PropsDaSegmentada<T>) {
  return (
    <View
      role="radiogroup"
      aria-label={nome}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p8 }}
    >
      {opcoes.map((opcao) => (
        <OpcaoVisual
          key={opcao.valor}
          rotulo={opcao.rotulo}
          selecionada={opcao.valor === valor}
          desabilitada={opcao.desabilitada ?? false}
          papel="radio"
          raioDoCanto={raio.media}
          aoPressionar={() => aoMudar(opcao.valor)}
          demonstracao={opcao.demonstracao}
        />
      ))}
    </View>
  );
}

type PropsDaPilula = {
  rotulo: string;
  selecionada: boolean;
  aoAlternar: (selecionada: boolean) => void;
  desabilitada?: boolean;
  demonstracao?: Demonstracao;
};

// Pílula de seleção: cada uma liga e desliga sozinha (vários pilares ou
// emoções ao mesmo tempo).
export function Pilula({
  rotulo,
  selecionada,
  aoAlternar,
  desabilitada = false,
  demonstracao,
}: PropsDaPilula) {
  return (
    <OpcaoVisual
      rotulo={rotulo}
      selecionada={selecionada}
      desabilitada={desabilitada}
      papel="checkbox"
      raioDoCanto={raio.pilula}
      aoPressionar={() => aoAlternar(!selecionada)}
      demonstracao={demonstracao}
    />
  );
}
