import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  FadeIn,
  FadeOut,
  interpolate,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useReducedMotion,
  useScrollOffset,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Botao } from '../botao';
import { estiloDeFoco, useInteracao } from '../interacao';
import { useTema } from '../tema';
import {
  alvoMinimo,
  curva,
  deslocamento,
  duracao,
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from '../tokens';
import { Linha, Secao, semAcao } from './base';

// Prova da Reanimated (RD-01). Todos os textos são de demonstração.
// withTiming segue "reduzir movimento" sozinho: vai direto ao valor final.

// Duração e curva dos tokens no formato do withTiming.
function ritmo(
  duration: number,
  curvaDeBezier: readonly [number, number, number, number],
) {
  return { duration, easing: Easing.bezier(...curvaDeBezier) };
}

const toque = ritmo(duracao.toque, curva.saida);
const vista = ritmo(duracao.vista, curva.folha);
const valor = ritmo(duracao.valor, curva.valor);
const folhaAbre = ritmo(duracao.folhaAbre, curva.folha);
const folhaFecha = ritmo(duracao.folhaFecha, curva.folha);
const sequencia = ritmo(duracao.sequencia, curva.saida);

const alturaDaFolha = 120;
const arrasteQueFecha = 48;
const rolagemAteEncolher = 80;

function Texto({ children }: { children: ReactNode }) {
  const { cores } = useTema();
  return (
    <Text
      style={{
        color: cores.texto,
        fontFamily: familiaDeFonte.semSerifa,
        fontSize: tamanhoDeTexto.texto.celular,
      }}
    >
      {children}
    </Text>
  );
}

function Quadro({
  children,
  altura,
  testID,
}: {
  children: ReactNode;
  altura?: number;
  testID?: string;
}) {
  const { cores } = useTema();
  return (
    <View
      testID={testID}
      style={{
        width: '100%',
        maxWidth: 320,
        height: altura,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: cores.linha,
        borderRadius: raio.media,
      }}
    >
      {children}
    </View>
  );
}

const PressionavelAnimado = Animated.createAnimatedComponent(Pressable);

function Pressao() {
  const { cores } = useTema();
  const { focado, eventos } = useInteracao();
  const escala = useSharedValue(1);
  const estilo = useAnimatedStyle(() => ({
    transform: [{ scale: escala.value }],
  }));
  return (
    <PressionavelAnimado
      testID="movimento-pressao"
      role="button"
      onPress={semAcao}
      onFocus={eventos.onFocus}
      onBlur={eventos.onBlur}
      onPressIn={() => {
        escala.value = withTiming(deslocamento.escalaDoToque, toque);
      }}
      onPressOut={() => {
        escala.value = withTiming(1, toque);
      }}
      style={[
        {
          minHeight: alvoMinimo,
          justifyContent: 'center',
          paddingHorizontal: espaco.p16,
          borderRadius: raio.media,
          backgroundColor: cores.painel,
        },
        estiloDeFoco(cores, focado),
        estilo,
      ]}
    >
      <Texto>Pressionar demonstração</Texto>
    </PressionavelAnimado>
  );
}

const vistas = ['Lista', 'Calendário'] as const;

// A que sai e a que entra ficam montadas juntas. Cada uma tem o próprio valor
// (-1 fora à esquerda, 0 no lugar, 1 fora à direita): trocar de novo no meio
// do caminho só muda o destino, sem salto.
function Vista({
  saindo,
  sentido,
  entraDeFora,
  aoSair,
  children,
}: {
  saindo: boolean;
  sentido: number;
  entraDeFora: boolean;
  aoSair: () => void;
  children: ReactNode;
}) {
  const posicao = useSharedValue(entraDeFora ? sentido : 0);
  useEffect(() => {
    posicao.value = withTiming(saindo ? -sentido : 0, vista, (terminou) => {
      'worklet';
      if (terminou && saindo) scheduleOnRN(aoSair);
    });
  }, [posicao, saindo, sentido, aoSair]);
  const estilo = useAnimatedStyle(() => ({
    opacity: interpolate(
      Math.abs(posicao.value),
      [0, 1],
      [1, deslocamento.opacidadeDaVistaFora],
    ),
    transform: [{ translateX: `${posicao.value * 100}%` }],
  }));
  return (
    <Animated.View
      testID={saindo ? 'movimento-vista-saindo' : 'movimento-vista'}
      // A que sai é só imagem: fora do leitor de tela, do Tab e do toque.
      aria-hidden={saindo}
      {...({ inert: saindo } as object)}
      style={[
        { width: '100%', padding: espaco.p16 },
        saindo && { position: 'absolute', top: 0, left: 0 },
        estilo,
      ]}
    >
      {children}
    </Animated.View>
  );
}

function TrocaDeVista() {
  const reduzido = useReducedMotion();
  const [atual, definirAtual] = useState(0);
  const [saindo, definirSaindo] = useState<number | null>(null);
  const aoSair = useCallback(() => definirSaindo(null), []);
  const sentido = atual === 1 ? 1 : -1;
  return (
    <>
      <Botao
        rotulo="Trocar vista de demonstração"
        variante="secundario"
        aoPressionar={() => {
          // Com "reduzir movimento", a antiga sai na hora: nada se sobrepõe.
          definirSaindo(reduzido ? null : atual);
          definirAtual(1 - atual);
        }}
      />
      <Quadro testID="movimento-quadro-da-vista">
        {vistas.map((nome, indice) =>
          indice === atual || indice === saindo ? (
            <Vista
              key={nome}
              saindo={indice !== atual}
              sentido={sentido}
              entraDeFora={saindo !== null}
              aoSair={aoSair}
            >
              <Texto>{`Vista de demonstração: ${nome}`}</Texto>
              <Botao
                rotulo={`Ação da vista ${nome}`}
                variante="secundario"
                aoPressionar={semAcao}
              />
            </Vista>
          ) : null,
        )}
      </Quadro>
    </>
  );
}

function ItemDaSequencia({ ordem }: { ordem: number }) {
  const reduzido = useReducedMotion();
  // Só os primeiros itens entram em sequência. Os outros, e todos com "reduzir
  // movimento", já nascem no lugar: nem um quadro invisível.
  const parado = reduzido || ordem >= deslocamento.itensDaSequencia;
  const entrada = useSharedValue(parado ? 1 : 0);
  useEffect(() => {
    if (parado) return;
    entrada.value = withDelay(
      ordem * duracao.intervaloDaSequencia,
      withTiming(1, sequencia),
    );
  }, [entrada, ordem, parado]);
  const estilo = useAnimatedStyle(() => ({
    opacity: entrada.value,
    transform: [{ translateY: deslocamento.sequencia * (1 - entrada.value) }],
  }));
  return (
    <Animated.View testID="movimento-item" style={estilo}>
      <Texto>{`Item de demonstração ${ordem + 1}`}</Texto>
    </Animated.View>
  );
}

function Sequencia() {
  const [vez, definirVez] = useState(0);
  return (
    <>
      <Botao
        rotulo="Repetir sequência de demonstração"
        variante="secundario"
        aoPressionar={() => definirVez(vez + 1)}
      />
      <View key={vez}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((ordem) => (
          <ItemDaSequencia key={ordem} ordem={ordem} />
        ))}
      </View>
    </>
  );
}

function BarraENumero() {
  const { cores } = useTema();
  const [destino, definirDestino] = useState(62);
  const [visivel, definirVisivel] = useState(62);
  // Um valor só move a divisa e o número: os dois andam sempre juntos.
  const leve = useSharedValue(62);
  const estilo = useAnimatedStyle(() => ({
    transform: [{ translateX: `${leve.value - 100}%` }],
  }));
  useAnimatedReaction(
    () => Math.round(leve.value),
    (atual, anterior) => {
      if (atual !== anterior) scheduleOnRN(definirVisivel, atual);
    },
  );
  return (
    <>
      <Botao
        rotulo="Trocar valor de demonstração"
        variante="secundario"
        aoPressionar={() => {
          const novo = destino === 62 ? 25 : 62;
          definirDestino(novo);
          leve.value = withTiming(novo, valor);
        }}
      />
      {/* O leitor de tela lê só o valor final; o que conta é visual. */}
      <View
        testID="movimento-valor"
        accessible
        role="img"
        aria-label={`Leve ${destino}% e Pesado ${100 - destino}%`}
        style={{ width: '100%', maxWidth: 320, gap: espaco.p8 }}
      >
        <View
          aria-hidden
          style={{
            height: espaco.p16,
            borderRadius: raio.media,
            overflow: 'hidden',
            backgroundColor: cores.liquidoPesado,
          }}
        >
          <Animated.View
            testID="movimento-barra"
            style={[
              {
                width: '100%',
                height: '100%',
                backgroundColor: cores.liquidoLeve,
              },
              estilo,
            ]}
          />
        </View>
        <View aria-hidden testID="movimento-numero">
          <Texto>{`Leve ${visivel}% · Pesado ${100 - visivel}%`}</Texto>
        </View>
      </View>
    </>
  );
}

function Folha() {
  const { cores } = useTema();
  const [aberta, definirAberta] = useState(false);
  const [montada, definirMontada] = useState(false);
  // 0 fechada, 1 aberta: a folha e a tela de trás leem o mesmo valor.
  const abertura = useSharedValue(0);
  const estiloDaFolha = useAnimatedStyle(() => ({
    transform: [{ translateY: alturaDaFolha * (1 - abertura.value) }],
  }));
  const estiloDaTela = useAnimatedStyle(() => {
    const {
      escala,
      descida,
      raio: raioDaTela,
      opacidade,
    } = deslocamento.telaAtrasDaFolha;
    return {
      opacity: interpolate(abertura.value, [0, 1], [1, opacidade]),
      borderRadius: raioDaTela * abertura.value,
      transform: [
        { translateY: descida * abertura.value },
        { scale: interpolate(abertura.value, [0, 1], [1, escala]) },
      ],
    };
  });
  function abrir() {
    definirAberta(true);
    definirMontada(true);
    abertura.value = withTiming(1, folhaAbre);
  }
  function fechar() {
    definirAberta(false);
    abertura.value = withTiming(0, folhaFecha, (terminou) => {
      'worklet';
      if (terminou) scheduleOnRN(definirMontada, false);
    });
  }
  const arraste = usePanGesture({
    onUpdate: (evento) => {
      'worklet';
      abertura.value = interpolate(
        evento.translationY,
        [0, alturaDaFolha],
        [1, 0],
        Extrapolation.CLAMP,
      );
    },
    onDeactivate: (evento) => {
      'worklet';
      scheduleOnRN(evento.translationY > arrasteQueFecha ? fechar : abrir);
    },
  });
  return (
    <>
      {/* O botão fica fora do quadro: quem usa teclado nunca perde o foco. */}
      <Botao
        rotulo={
          aberta
            ? 'Fechar folha de demonstração'
            : 'Abrir folha de demonstração'
        }
        variante="secundario"
        aoPressionar={aberta ? fechar : abrir}
      />
      <Quadro altura={alturaDaFolha * 2}>
        <Animated.View
          testID="movimento-tela-de-tras"
          aria-hidden={aberta}
          {...({ inert: aberta } as object)}
          style={[
            {
              height: '100%',
              padding: espaco.p16,
              backgroundColor: cores.painel,
            },
            estiloDaTela,
          ]}
        >
          <Texto>Tela de trás</Texto>
        </Animated.View>
        {montada && (
          <GestureDetector gesture={arraste}>
            <Animated.View
              testID="movimento-folha"
              style={[
                {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: alturaDaFolha,
                  padding: espaco.p16,
                  borderTopLeftRadius: raio.grande,
                  borderTopRightRadius: raio.grande,
                  backgroundColor: cores.navegacaoAtual,
                },
                estiloDaFolha,
              ]}
            >
              <Texto>Folha de demonstração</Texto>
            </Animated.View>
          </GestureDetector>
        )}
      </Quadro>
    </>
  );
}

function Rolagem() {
  const { cores } = useTema();
  const reduzido = useReducedMotion();
  const referencia = useAnimatedRef<Animated.ScrollView>();
  const rolado = useScrollOffset(referencia);
  // A rolagem não passa por withTiming: "reduzir movimento" é por nossa conta.
  // Reduzido, o título só troca de tamanho no fim do trecho.
  const estilo = useAnimatedStyle(() => ({
    transform: [
      {
        scale: reduzido
          ? rolado.value < rolagemAteEncolher
            ? 1
            : 0.7
          : interpolate(
              rolado.value,
              [0, rolagemAteEncolher],
              [1, 0.7],
              Extrapolation.CLAMP,
            ),
      },
    ],
  }));
  return (
    <Quadro altura={alturaDaFolha * 1.5}>
      <Animated.View
        testID="movimento-titulo-da-rolagem"
        style={[
          {
            padding: espaco.p8,
            transformOrigin: 'left',
            backgroundColor: cores.fundo,
          },
          estilo,
        ]}
      >
        <Texto>Título que encolhe</Texto>
      </Animated.View>
      <Animated.ScrollView
        ref={referencia}
        testID="movimento-rolagem"
        role="group"
        aria-label="Rolagem de demonstração"
        tabIndex={0}
      >
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((numero) => (
          <View key={numero} style={{ padding: espaco.p8 }}>
            <Texto>{`Linha de demonstração ${numero}`}</Texto>
          </View>
        ))}
      </Animated.ScrollView>
    </Quadro>
  );
}

// Os dois recursos que criam <style> no documento. Ficam aqui para a prova
// conferir, no build de produção, se a CSP os aceita.
function RecursosQueCriamEstilo() {
  // entering e exiting param sozinhos com "reduzir movimento"; a transição e a
  // animação CSS da biblioteca, não: a duração zera por nossa conta.
  const reduzido = useReducedMotion();
  const [visivel, definirVisivel] = useState(false);
  return (
    <>
      <Botao
        rotulo="Alternar recursos de demonstração"
        variante="secundario"
        aoPressionar={() => definirVisivel(!visivel)}
      />
      {visivel && (
        <Animated.View
          testID="movimento-entering"
          entering={FadeIn.duration(duracao.entrada)}
          exiting={FadeOut.duration(duracao.saida)}
        >
          <Texto>entering e exiting</Texto>
        </Animated.View>
      )}
      <Animated.View
        testID="movimento-transicao-css"
        style={{
          opacity: visivel ? 1 : 0.5,
          transitionProperty: 'opacity',
          transitionDuration: reduzido ? 0 : duracao.valor,
        }}
      >
        <Texto>transição CSS</Texto>
      </Animated.View>
      {visivel && (
        <Animated.View
          testID="movimento-animacao-css"
          style={{
            animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
            animationDuration: reduzido ? 0 : duracao.valor,
          }}
        >
          <Texto>animação CSS</Texto>
        </Animated.View>
      )}
    </>
  );
}

export function SecaoDeMovimento() {
  return (
    <GestureHandlerRootView testID="movimento">
      <Secao titulo="Movimento">
        <Linha legenda="pressão a 0,94">
          <Pressao />
        </Linha>
        <Linha legenda="a vista antiga sai enquanto a nova entra">
          <TrocaDeVista />
        </Linha>
        <Linha legenda="entrada em sequência, até 7 itens">
          <Sequencia />
        </Linha>
        <Linha legenda="barra que anda e número que conta">
          <BarraENumero />
        </Linha>
        <Linha legenda="folha que sobe e a tela de trás encolhe (arrastar para baixo fecha)">
          <Folha />
        </Linha>
        <Linha legenda="valor ligado à rolagem">
          <Rolagem />
        </Linha>
        <Linha legenda="entering, exiting, transição e animação CSS da biblioteca">
          <RecursosQueCriamEstilo />
        </Linha>
      </Secao>
    </GestureHandlerRootView>
  );
}
