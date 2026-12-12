import { useRef } from 'react';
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
  // Grupo de opções únicas: só a marcada entra na ordem do Tab.
  foco?: 'tab' | 'so-por-codigo';
  aoTeclar?: (tecla: string) => boolean;
  referencia?: (elemento: unknown) => void;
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
  foco = 'tab',
  aoTeclar,
  referencia,
}: OpcaoVisualProps) {
  const { cores } = useTema();
  const { focado, pressionado, eventos } = useInteracao(demonstracao);
  const cor = selecionada ? cores.textoSobreSelecionada : cores.texto;
  return (
    <Pressable
      ref={referencia as never}
      {...(foco === 'so-por-codigo' ? ({ tabIndex: -1 } as object) : {})}
      role={papel === 'botao' ? 'button' : papel}
      {...(papel === 'botao'
        ? { 'aria-pressed': selecionada }
        : { 'aria-checked': selecionada })}
      aria-disabled={desabilitada}
      accessibilityLabel={rotulo}
      disabled={desabilitada}
      onPress={aoPressionar}
      {...aoTeclarEspaco(aoPressionar)}
      {...(aoTeclar
        ? ({
            onKeyDown: (evento: {
              key?: string;
              preventDefault?: () => void;
            }) => {
              if (evento.key && aoTeclar(evento.key)) evento.preventDefault?.();
            },
          } as object)
        : {})}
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

type PropsDoGrupoUnico<T extends string> = {
  nome: string;
  opcoes: Opcao<T>[];
  valor: T;
  aoMudar: (valor: T) => void;
  // Id do texto de ajuda do grupo (aria-describedby).
  descritoPor?: string;
};

// Grupo de opções únicas (D-06, Aparência): pílulas de 44 px que quebram de
// linha em tela estreita. Só a marcada entra no Tab; as setas trocam a opção e
// levam o foco a ela (padrão radiogroup do WAI-ARIA).
export function GrupoDeOpcoesUnicas<T extends string>({
  nome,
  opcoes,
  valor,
  aoMudar,
  descritoPor,
}: PropsDoGrupoUnico<T>) {
  const elementos = useRef<Record<string, { focus?: () => void } | null>>({});
  function mover(indice: number, tecla: string): boolean {
    const passo =
      tecla === 'ArrowRight' || tecla === 'ArrowDown'
        ? 1
        : tecla === 'ArrowLeft' || tecla === 'ArrowUp'
          ? -1
          : 0;
    const proxima = opcoes[(indice + passo + opcoes.length) % opcoes.length];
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
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p8 }}
    >
      {opcoes.map((opcao, indice) => (
        <OpcaoVisual
          key={opcao.valor}
          rotulo={opcao.rotulo}
          selecionada={opcao.valor === valor}
          desabilitada={opcao.desabilitada ?? false}
          papel="radio"
          foco={opcao.valor === valor ? 'tab' : 'so-por-codigo'}
          aoPressionar={() => aoMudar(opcao.valor)}
          aoTeclar={(tecla) => mover(indice, tecla)}
          referencia={(el) => {
            elementos.current[opcao.valor] = el as {
              focus?: () => void;
            } | null;
          }}
          demonstracao={opcao.demonstracao}
        />
      ))}
    </View>
  );
}
