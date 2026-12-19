import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import {
  Modal,
  Platform,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { areaSegura } from './area-segura';
import { ritmo, useMovimentoReduzido } from './movimento';
import { useTema } from './tema';
import { curva, deslocamento, dialogo, duracao } from './tokens';

type PropsDoConteudo = {
  // Nome do diálogo para o leitor de tela.
  titulo: string;
  // Id do texto que o leitor de tela lê ao abrir, depois do nome.
  idDoTexto?: string;
  // Esc (Android: botão voltar).
  aoFechar: () => void;
  papel: 'dialog' | 'alertdialog';
  // Cobre a tela e não anima (lista do Novo registro no celular, D-02).
  telaInteira?: boolean;
  estiloDaCaixa: StyleProp<ViewStyle>;
  children: ReactNode;
};

type Props = PropsDoConteudo & {
  visivel: boolean;
  // Chamado quando a saída termina e o diálogo já não está na tela.
  aoSair?: () => void;
};

// A caixa não tem borda. No alto contraste do sistema o fundo dela e o da tela
// ficam iguais, e este contorno transparente ganha cor e mostra o limite.
const limiteDaCaixa = {
  outlineWidth: 2,
  outlineStyle: 'solid',
  outlineColor: 'transparent',
} as const;

// Moldura dos diálogos: véu que aparece, caixa que cresce e saída rápida. O
// Modal prende o foco enquanto montado e fecha com Esc (onRequestClose).
export function JanelaDeDialogo({ visivel, aoSair, ...conteudo }: Props) {
  const [montada, definirMontada] = useState(visivel);
  if (visivel && !montada) definirMontada(true);
  const estavaMontada = useRef(false);
  // Só depois de desmontar: com o Modal na tela, ele puxaria o foco de volta.
  useEffect(() => {
    if (estavaMontada.current && !montada) aoSair?.();
    estavaMontada.current = montada;
  }, [montada]);
  const terminar = useCallback(() => definirMontada(false), []);
  return montada ? (
    <Conteudo {...conteudo} aberta={visivel} aoTerminar={terminar} />
  ) : null;
}

function Conteudo({
  aberta,
  aoTerminar,
  titulo,
  idDoTexto,
  aoFechar,
  papel,
  telaInteira = false,
  estiloDaCaixa,
  children,
}: PropsDoConteudo & { aberta: boolean; aoTerminar: () => void }) {
  const { cores } = useTema();
  const web = Platform.OS === 'web';
  const parado = useMovimentoReduzido() || telaInteira;
  const veu = useSharedValue(parado ? 1 : 0);
  const caixa = useSharedValue(parado ? 1 : 0);
  useEffect(() => {
    const destino = aberta ? 1 : 0;
    caixa.value = withTiming(
      destino,
      ritmo(duracao.dialogo, curva.saida, parado),
    );
    veu.value = withTiming(
      destino,
      ritmo(aberta ? duracao.veuAbre : duracao.veuFecha, curva.cor, parado),
      (terminou) => {
        'worklet';
        if (terminou && !aberta) scheduleOnRN(aoTerminar);
      },
    );
  }, [aberta, aoTerminar, caixa, veu, parado]);
  const estiloDoVeu = useAnimatedStyle(() => ({ opacity: veu.value }));
  const estiloDoCrescimento = useAnimatedStyle(() => ({
    transform: [
      {
        scale: interpolate(
          caixa.value,
          [0, 1],
          [deslocamento.dialogo.escala, 1],
        ),
      },
      { translateY: deslocamento.dialogo.descida * (1 - caixa.value) },
    ],
  }));
  // O Modal da web só conhece o papel `dialog` e o escreve quando se mostra; a
  // confirmação é `alertdialog`, e o leitor de tela lê o texto ao abrir.
  const [mostrada, definirMostrada] = useState(false);
  const referencia = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!web || !mostrada) return;
    (referencia.current as unknown as HTMLElement | null)
      ?.closest('[aria-modal="true"]')
      ?.setAttribute('role', papel);
  }, [web, mostrada, papel]);
  return (
    <Modal
      visible
      onShow={() => definirMostrada(true)}
      transparent={!telaInteira}
      animationType="none"
      onRequestClose={aberta ? aoFechar : undefined}
      // Na web, o Modal já é o diálogo (role dialog) e leva o nome aqui.
      {...({
        'aria-label': titulo,
        'aria-describedby': idDoTexto,
      } as object)}
    >
      <Animated.View
        testID="veu-do-dialogo"
        // Saindo, nada mais responde: um segundo toque não repete a ação.
        {...({ inert: !aberta } as object)}
        style={[
          {
            flex: 1,
            // Véu translúcido: a tela continua visível por baixo.
            backgroundColor: telaInteira ? cores.fundo : cores.veuDoDialogo,
          },
          estiloDoVeu,
        ]}
      >
        <View ref={referencia} style={areaSegura}>
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              padding: telaInteira ? 0 : dialogo.respiro,
            }}
          >
            <Animated.View
              testID="caixa-do-dialogo"
              role={web ? undefined : papel}
              aria-modal={web ? undefined : true}
              aria-label={web ? undefined : titulo}
              style={[limiteDaCaixa, estiloDaCaixa, estiloDoCrescimento]}
            >
              {children}
            </Animated.View>
          </View>
        </View>
      </Animated.View>
    </Modal>
  );
}
