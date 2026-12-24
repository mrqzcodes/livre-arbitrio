import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Icone } from './icone';
import {
  aoTeclarEspaco,
  estiloDeFoco,
  useInteracao,
  type Demonstracao,
} from './interacao';
import {
  corEntre,
  escalaDoToque,
  PressionavelAnimado,
  ritmo,
  useMovimentoReduzido,
  useProgresso,
  useToque,
} from './movimento';
import { useTema } from './tema';
import {
  alvoMinimo,
  curva,
  deslocamento,
  duracao,
  espaco,
  estadoDeInteracao,
  familiaDeFonte,
  opcaoDeSelecao,
  raio,
  tamanhoDeTexto,
  trilho,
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
  // Quem pinta a marcada é o indicador do trilho, atrás das opções.
  noTrilho?: boolean;
  // Emoção pesada: marcada em terracota, não em verde (V3).
  pesada?: boolean;
  // Pulsa ao ser marcada (emoções).
  pulsa?: boolean;
  aoPressionar: () => void;
  demonstracao?: Demonstracao;
  // Grupo de opções únicas: só a marcada entra na ordem do Tab.
  foco?: 'tab' | 'so-por-codigo';
  aoTeclar?: (tecla: string) => boolean;
  referencia?: (elemento: unknown) => void;
};

// Opção selecionada: preenchida, com texto claro e sinal de marcado; a cor anda
// em 150 ms. A não selecionada tem fundo sólido da página e borda de 3:1. O
// estado também é anunciado (aria-checked ou aria-pressed), não depende só da
// cor. No segmento, as opções dividem a largura por igual (D-02); a pílula tem a
// do conteúdo.
function OpcaoVisual({
  rotulo,
  selecionada,
  desabilitada,
  papel,
  larguraIgual = false,
  noTrilho = false,
  pesada = false,
  pulsa = false,
  aoPressionar,
  demonstracao,
  foco = 'tab',
  aoTeclar,
  referencia,
}: OpcaoVisualProps) {
  const { cores } = useTema();
  const { focado, pressionado, sobre, eventos } = useInteracao(demonstracao);
  const reduzido = useMovimentoReduzido();
  // No trilho, o rótulo clareia junto com o indicador que chega.
  const marcacao = useProgresso(
    selecionada,
    noTrilho ? duracao.vista : duracao.corDaOpcao,
    noTrilho ? curva.folha : curva.cor,
  );
  const toque = useToque(pressionado && !desabilitada);
  const pulso = useSharedValue(1);
  const fundoDaMarcada = noTrilho
    ? 'transparent'
    : pesada
      ? cores.selecionadaPesada
      : cores.selecionada;
  const fundo = noTrilho ? 'transparent' : cores.fundo;
  const { texto, textoSobreSelecionada } = cores;
  const bordaParada = noTrilho ? 'transparent' : cores.bordaDaOpcao;
  const corDaBorda = sobre && !desabilitada ? texto : bordaParada;
  const bordaDaMarcada = sobre && !desabilitada ? texto : fundoDaMarcada;
  const estiloAnimado = useAnimatedStyle(() => ({
    borderColor: corEntre(marcacao.value, corDaBorda, bordaDaMarcada),
    backgroundColor: corEntre(marcacao.value, fundo, fundoDaMarcada),
    transform: [
      { scale: pulso.value === 1 ? escalaDoToque(toque.value) : pulso.value },
    ],
  }));
  const estiloDoRotulo = useAnimatedStyle(() => ({
    color: corEntre(marcacao.value, texto, textoSobreSelecionada),
  }));
  const ativar = () => {
    if (pulsa && !selecionada && !reduzido) {
      const { inicio, pico, momentoDoPico } = deslocamento.pulso;
      const subida = duracao.pulso * momentoDoPico;
      pulso.value = inicio;
      pulso.value = withSequence(
        withTiming(pico, ritmo(subida, curva.folha, false)),
        withTiming(1, ritmo(duracao.pulso - subida, curva.folha, false)),
      );
    }
    aoPressionar();
  };
  return (
    <PressionavelAnimado
      ref={referencia as never}
      {...(foco === 'so-por-codigo' ? ({ tabIndex: -1 } as object) : {})}
      role={papel === 'botao' ? 'button' : papel}
      {...(papel === 'botao'
        ? { 'aria-pressed': selecionada }
        : { 'aria-checked': selecionada })}
      aria-disabled={desabilitada}
      accessibilityLabel={rotulo}
      disabled={desabilitada}
      onPress={ativar}
      {...aoTeclarEspaco(ativar, aoTeclar)}
      {...eventos}
      style={[
        {
          minHeight: alvoMinimo,
          // Num grupo da largura do conteúdo (Evolução), dividir por igual
          // cortaria o rótulo mais longo quando marcado.
          minWidth:
            larguraIgual && papel === 'radio'
              ? opcaoDeSelecao.larguraMinimaDoSegmento
              : alvoMinimo,
          flexDirection: 'row',
          gap: espaco.p8,
          ...(larguraIgual ? { flexGrow: 1, flexShrink: 1, flexBasis: 0 } : {}),
          // No segmento, o conteúdo fica centrado na largura dividida: o respiro
          // menor só abre lugar para sinal e rótulo numa linha a 320 px.
          paddingHorizontal: larguraIgual ? espaco.p4 : espaco.p16,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: raio.pilula,
          borderWidth: opcaoDeSelecao.borda,
          opacity: desabilitada
            ? estadoDeInteracao.opacidadeDesabilitado
            : pressionado
              ? estadoDeInteracao.opacidadePressionado
              : 1,
        },
        estiloAnimado,
        estiloDeFoco(cores, focado, selecionada),
      ]}
    >
      {/* O único lugar do sinal de marcado das opções e das emoções. O protótipo
          não o mostra; a identidade visual o pede. A View não deixa o ícone
          encolher no segmento estreito. */}
      {selecionada ? (
        <View>
          <Icone
            nome="marcado"
            cor={textoSobreSelecionada}
            tamanho={opcaoDeSelecao.iconeDoMarcado}
          />
        </View>
      ) : null}
      <Animated.Text
        style={[
          {
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.texto.celular,
            fontWeight: noTrilho
              ? trilho.pesoDoRotulo
              : opcaoDeSelecao.pesoDoRotulo,
          },
          estiloDoRotulo,
        ]}
      >
        {rotulo}
      </Animated.Text>
    </PressionavelAnimado>
  );
}

// O indicador do trilho corre até a opção marcada (redesenho, Lista e
// Calendário). Alto contraste: o navegador apaga este fundo, e a marcada recebe
// o par de seleção do sistema (tema-inicial.ts).
function IndicadorDoTrilho({
  indice,
  quantas,
}: {
  indice: number;
  quantas: number;
}) {
  const { cores } = useTema();
  const reduzido = useMovimentoReduzido();
  const posicao = useSharedValue(indice);
  useEffect(() => {
    posicao.value = withTiming(
      indice,
      ritmo(duracao.vista, curva.folha, reduzido),
    );
  }, [posicao, indice, reduzido]);
  const estilo = useAnimatedStyle(() => ({
    transform: [{ translateX: `${posicao.value * 100}%` }],
  }));
  return (
    <View
      aria-hidden
      style={{
        position: 'absolute',
        top: trilho.respiro,
        right: trilho.respiro,
        bottom: trilho.respiro,
        left: trilho.respiro,
      }}
    >
      <Animated.View
        testID="indicador-do-trilho"
        style={[
          {
            width: `${100 / quantas}%`,
            height: '100%',
            borderRadius: raio.pilula,
            backgroundColor: cores.selecionada,
          },
          estilo,
        ]}
      />
    </View>
  );
}

type PropsDoGrupoUnico<T extends string> = {
  // Nome do grupo para leitor de tela (por exemplo, o rótulo da pergunta).
  nome: string;
  opcoes: Opcao<T>[];
  valor: T;
  aoMudar: (valor: T) => void;
  // Id do texto de ajuda do grupo (aria-describedby).
  descritoPor?: string;
  // As opções dividem a largura por igual (D-02).
  larguraIgual?: boolean;
  // Troca de vista (redesenho): as opções ficam num trilho, e a marca da
  // escolhida corre de uma à outra.
  noTrilho?: boolean;
};

// Grupo de opções únicas, no padrão radiogroup do WAI-ARIA: uma parada de Tab
// (a marcada; sem marcada, a primeira), e as setas trocam a opção e levam o foco
// a ela, pulando as desabilitadas. As opções quebram de linha em tela estreita.
export function GrupoDeOpcoesUnicas<T extends string>({
  nome,
  opcoes,
  valor,
  aoMudar,
  descritoPor,
  larguraIgual,
  noTrilho = false,
}: PropsDoGrupoUnico<T>) {
  const { cores } = useTema();
  const elementos = useRef<Record<string, { focus?: () => void } | null>>({});
  const habilitadas = opcoes.filter((opcao) => !opcao.desabilitada);
  const paradaDoTab =
    habilitadas.find((opcao) => opcao.valor === valor) ?? habilitadas[0];
  function mover(atual: Opcao<T>, tecla: string): boolean {
    const passo =
      tecla === 'ArrowRight' || tecla === 'ArrowDown'
        ? 1
        : tecla === 'ArrowLeft' || tecla === 'ArrowUp'
          ? -1
          : 0;
    const proxima =
      habilitadas[
        (habilitadas.indexOf(atual) + passo + habilitadas.length) %
          habilitadas.length
      ];
    if (!passo || !proxima) return false;
    aoMudar(proxima.valor);
    elementos.current[proxima.valor]?.focus?.();
    return true;
  }
  return (
    <View
      role="radiogroup"
      aria-label={nome}
      {...(descritoPor ? { 'aria-describedby': descritoPor } : {})}
      style={
        noTrilho
          ? {
              flexDirection: 'row',
              padding: trilho.respiro,
              borderRadius: raio.pilula,
              backgroundColor: cores.painel,
            }
          : { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p8 }
      }
    >
      {noTrilho ? (
        <IndicadorDoTrilho
          indice={opcoes.findIndex((opcao) => opcao.valor === valor)}
          quantas={opcoes.length}
        />
      ) : null}
      {opcoes.map((opcao) => (
        <OpcaoVisual
          key={opcao.valor}
          rotulo={opcao.rotulo}
          selecionada={opcao.valor === valor}
          desabilitada={opcao.desabilitada ?? false}
          papel="radio"
          larguraIgual={larguraIgual || noTrilho}
          noTrilho={noTrilho}
          foco={opcao === paradaDoTab ? 'tab' : 'so-por-codigo'}
          aoPressionar={() => aoMudar(opcao.valor)}
          aoTeclar={(tecla) => mover(opcao, tecla)}
          referencia={(elemento) => {
            elementos.current[opcao.valor] = elemento as {
              focus?: () => void;
            } | null;
          }}
          demonstracao={opcao.demonstracao}
        />
      ))}
    </View>
  );
}

// Seleção segmentada: uma opção por vez (período ou prazo, guia p. 6).
export function SelecaoSegmentada<T extends string>(
  props: Omit<PropsDoGrupoUnico<T>, 'larguraIgual'>,
) {
  return <GrupoDeOpcoesUnicas {...props} larguraIgual />;
}

type PropsDaPilula = {
  rotulo: string;
  selecionada: boolean;
  aoAlternar: (selecionada: boolean) => void;
  desabilitada?: boolean;
  // 'botao': botão com aria-pressed, como D-02 pede nas emoções. Padrão:
  // caixa de seleção.
  papel?: 'checkbox' | 'botao';
  // Emoção pesada: marcada em terracota, não em verde (V3).
  pesada?: boolean;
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
  pesada,
  demonstracao,
}: PropsDaPilula) {
  return (
    <OpcaoVisual
      rotulo={rotulo}
      selecionada={selecionada}
      desabilitada={desabilitada}
      papel={papel}
      pesada={pesada}
      pulsa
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

// Opções opcionais (D-02, intensidade): botões com aria-pressed e a largura do
// conteúdo (redesenho); tocar de novo na marcada deixa em branco.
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
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p8 }}
    >
      {opcoes.map((opcao) => (
        <OpcaoVisual
          key={opcao.valor}
          rotulo={opcao.rotulo}
          selecionada={opcao.valor === valor}
          desabilitada={opcao.desabilitada ?? false}
          papel="botao"
          aoPressionar={() =>
            aoMudar(opcao.valor === valor ? undefined : opcao.valor)
          }
          demonstracao={opcao.demonstracao}
        />
      ))}
    </View>
  );
}
