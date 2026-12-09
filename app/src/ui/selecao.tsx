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
  opcaoDeSelecao,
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
  papel: 'radio' | 'checkbox' | 'botao';
  larguraIgual?: boolean;
  aoPressionar: () => void;
  demonstracao?: Demonstracao;
};

// Opção selecionada: Verde de seleção, texto claro e sinal de marcado. A não
// selecionada tem fundo sólido da página e borda de 3:1. O estado também é
// anunciado (aria-checked), não depende só da cor. No segmento, as opções
// dividem a largura por igual (D-02); a pílula tem a largura do conteúdo.
function OpcaoVisual({
  rotulo,
  selecionada,
  desabilitada,
  papel,
  larguraIgual = false,
  aoPressionar,
  demonstracao,
}: OpcaoVisualProps) {
  const { cores } = useTema();
  const { focado, pressionado, eventos } = useInteracao(demonstracao);
  const cor = selecionada ? cores.textoSobreSelecionada : cores.texto;
  return (
    <Pressable
      role={papel === 'botao' ? 'button' : papel}
      {...(papel === 'botao'
        ? { 'aria-pressed': selecionada }
        : { 'aria-checked': selecionada })}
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
          ...(larguraIgual ? { flexGrow: 1, flexShrink: 1, flexBasis: 0 } : {}),
          paddingHorizontal: espaco.p16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: espaco.p8,
          borderRadius: raio.pilula,
          borderWidth: opcaoDeSelecao.borda,
          borderColor: selecionada ? cores.selecionada : cores.bordaDaOpcao,
          backgroundColor: selecionada ? cores.selecionada : cores.fundo,
          opacity: desabilitada
            ? estadoDeInteracao.opacidadeDesabilitado
            : pressionado
              ? estadoDeInteracao.opacidadePressionado
              : 1,
        },
        estiloDeFoco(cores, focado, selecionada),
      ]}
    >
      {selecionada ? (
        <Icone
          nome="marcado"
          cor={cor}
          tamanho={opcaoDeSelecao.iconeDoMarcado}
        />
      ) : null}
      <Text
        style={{
          color: cor,
          fontFamily: familiaDeFonte.serifada,
          fontSize: tamanhoDeTexto.texto.celular,
          fontWeight: opcaoDeSelecao.pesoDoRotulo,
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
          larguraIgual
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
  // 'botao': botão com aria-pressed, como D-02 pede nas emoções. Padrão:
  // caixa de seleção.
  papel?: 'checkbox' | 'botao';
  demonstracao?: Demonstracao;
};

// Pílula de seleção: cada uma liga e desliga sozinha (vários pilares ou
// emoções ao mesmo tempo).
export function Pilula({
  rotulo,
  selecionada,
  aoAlternar,
  desabilitada = false,
  papel = 'checkbox',
  demonstracao,
}: PropsDaPilula) {
  return (
    <OpcaoVisual
      rotulo={rotulo}
      selecionada={selecionada}
      desabilitada={desabilitada}
      papel={papel}
      aoPressionar={() => aoAlternar(!selecionada)}
      demonstracao={demonstracao}
    />
  );
}

type PropsDoGrupoOpcional<T extends string> = {
  // Nome do grupo para leitor de tela (por exemplo, "Intensidade de calma").
  nome: string;
  opcoes: Opcao<T>[];
  valor: T | undefined;
  // Tocar na opção marcada chama aoMudar(undefined): volta a ficar em branco.
  aoMudar: (valor: T | undefined) => void;
};

// Segmentos opcionais (D-02, intensidade): botões com aria-pressed; tocar de
// novo na marcada deixa em branco.
export function SegmentosOpcionais<T extends string>({
  nome,
  opcoes,
  valor,
  aoMudar,
}: PropsDoGrupoOpcional<T>) {
  return (
    <View
      role="group"
      aria-label={nome}
      style={{ flexDirection: 'row', gap: espaco.p8 }}
    >
      {opcoes.map((opcao) => (
        <OpcaoVisual
          key={opcao.valor}
          rotulo={opcao.rotulo}
          selecionada={opcao.valor === valor}
          desabilitada={opcao.desabilitada ?? false}
          papel="botao"
          larguraIgual
          aoPressionar={() =>
            aoMudar(opcao.valor === valor ? undefined : opcao.valor)
          }
          demonstracao={opcao.demonstracao}
        />
      ))}
    </View>
  );
}
