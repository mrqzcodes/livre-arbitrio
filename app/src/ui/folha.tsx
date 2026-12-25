import { Navigator } from 'expo-router';
import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { areaSegura } from './area-segura';
import { abreNaFolha, nomesDasFolhas } from './areas';
import { useAvisarQuandoTiverConteudo } from './esperar-conteudo';
import { criarEstilosDoTema } from './estilos-do-tema';
import { devolverFocoAQuemAbriu, guardarQuemAbriu } from './foco-ao-voltar';
import { useNoCliente } from './layout';
import { ritmo, useMovimentoReduzido } from './movimento';
import { curva, deslocamento, duracao, type Cores } from './tokens';

const { telaAtrasDaFolha } = deslocamento;

type Desenho = { chave: string; nome: string; desenhar: () => ReactNode };

export type EstadoDaFolha = {
  // O que desenhar; `null` sem folha na tela. Fechando, é a última.
  desenho: Desenho | null;
  aberta: boolean;
  // 0 embaixo da tela, 1 no lugar.
  abertura: SharedValue<number>;
  // O conteúdo ainda não chegou: a folha espera para subir.
  esperando: boolean;
  aoFicarPronta: () => void;
};

// Folha do registro (redesenho, F1): as rotas de `abreNaFolha` sobem do rodapé
// sobre a área em que a pessoa estava, que continua montada atrás. Ao sair da
// rota (X, Descartar ou o voltar do navegador), a folha desce e só então sai.
// Aberta direto pelo endereço, já nasce no lugar.
export function useFolha(): EstadoDaFolha {
  const { state: estado, descriptors: descritores } = Navigator.useContext();
  const reduzido = useMovimentoReduzido();
  const rota = estado.routes[estado.index];
  const descritor =
    rota && abreNaFolha(`/${rota.name}`) ? descritores[rota.key] : undefined;
  const atual: Desenho | null =
    rota && descritor
      ? {
          chave: rota.key,
          nome: nomesDasFolhas[`/${rota.name}`]!,
          desenhar: () => descritor.render(),
        }
      : null;
  const aberta = atual !== null;

  const desenhada = useRef(atual);
  useLayoutEffect(() => {
    if (atual) desenhada.current = atual;
  });
  const [estavaAberta, definirEstavaAberta] = useState(aberta);
  const [saindo, definirSaindo] = useState<Desenho | null>(null);
  const [esperando, definirEsperando] = useState(false);
  if (aberta !== estavaAberta) {
    definirEstavaAberta(aberta);
    definirSaindo(aberta || reduzido ? null : desenhada.current);
    definirEsperando(aberta);
  }

  const aoFicarPronta = useCallback(() => definirEsperando(false), []);
  const terminar = useCallback(() => definirSaindo(null), []);
  const abertura = useSharedValue(aberta ? 1 : 0);
  useEffect(() => {
    if (esperando) return;
    abertura.value = withTiming(
      aberta ? 1 : 0,
      ritmo(
        aberta ? duracao.folhaAbre : duracao.folhaFecha,
        curva.folha,
        reduzido,
      ),
      (terminou) => {
        'worklet';
        if (terminou && !aberta) scheduleOnRN(terminar);
      },
    );
  }, [abertura, aberta, esperando, reduzido, terminar]);

  // Antes de a área ficar inerte e perder o foco.
  useLayoutEffect(() => {
    if (aberta) guardarQuemAbriu();
  }, [aberta]);
  const jaAbriu = useRef(aberta);
  useEffect(() => {
    if (aberta) jaAbriu.current = true;
    else if (jaAbriu.current) return devolverFocoAQuemAbriu();
  }, [aberta]);

  return {
    desenho: atual ?? saindo,
    aberta,
    abertura,
    esperando,
    aoFicarPronta,
  };
}

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    folha: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      overflow: (Platform.OS === 'web' ? 'clip' : 'hidden') as 'hidden',
      backgroundColor: paleta.fundo,
    },
    cantosDaFolha: {
      borderTopLeftRadius: telaAtrasDaFolha.raio,
      borderTopRightRadius: telaAtrasDaFolha.raio,
    },
    fundo: {
      overflow: (Platform.OS === 'web' ? 'clip' : 'hidden') as 'hidden',
      backgroundColor: paleta.atrasDaFolha,
    },
    telaAtras: {
      overflow: (Platform.OS === 'web' ? 'clip' : 'hidden') as 'hidden',
      backgroundColor: paleta.fundo,
    },
  }),
);

// Estilos de quem fica atrás, só depois da hidratação: nada de atributo style no
// HTML estático (CSP). O fundo existe só enquanto há folha na tela. Os animados
// ficam sempre, e no 0 não mudam nada: se saíssem junto com a folha, que com
// "reduzir movimento" sai na hora, a tela continuaria encolhida, e a barra, fora da
// janela. No computador (sem `naJanela`), nem a folha nem a tela de trás arredondam:
// as pontas mostrariam o fundo escuro (decisão do Eli, 23/12/2026).
export function useAtrasDaFolha(
  { desenho, abertura }: EstadoDaFolha,
  naJanela: boolean,
) {
  const estilos = useEstilos();
  const noCliente = useNoCliente();
  const presente = noCliente && desenho !== null;
  const raio = naJanela ? telaAtrasDaFolha.raio : 0;
  // A tela encolhe, arredonda e escurece contra o fundo quase preto. No 0, nenhum
  // transform: o último valor fica no elemento depois que a folha sai.
  const encolhida = useAnimatedStyle(() => ({
    transform:
      abertura.value === 0
        ? []
        : [
            {
              scale: interpolate(
                abertura.value,
                [0, 1],
                [1, telaAtrasDaFolha.escala],
              ),
            },
            { translateY: telaAtrasDaFolha.descida * abertura.value },
          ],
    borderRadius: raio * abertura.value,
    opacity: interpolate(
      abertura.value,
      [0, 1],
      [1, telaAtrasDaFolha.opacidade],
    ),
  }));
  const descida = useAnimatedStyle(() => ({
    transform:
      abertura.value === 0
        ? []
        : [{ translateY: `${abertura.value * 100}%` as const }],
  }));
  return {
    fundo: presente && estilos.fundo,
    tela: noCliente && [presente && estilos.telaAtras, encolhida],
    barra: noCliente && descida,
  };
}

export function Folha({
  folha: { desenho, aberta, abertura, esperando, aoFicarPronta },
  // No celular a folha cobre a janela inteira, recua o conteúdo das bordas e é um
  // diálogo: nada atrás dela responde. No computador o menu continua ao lado, e os
  // cantos são retos.
  naJanela,
}: {
  folha: EstadoDaFolha;
  naJanela: boolean;
}) {
  const estilos = useEstilos();
  const referencia = useAvisarQuandoTiverConteudo(esperando, aoFicarPronta);
  const estilo = useAnimatedStyle(() => ({
    transform:
      abertura.value === 1
        ? []
        : [{ translateY: `${(1 - abertura.value) * 100}%` }],
  }));
  if (!desenho) return null;
  return (
    <Animated.View
      ref={referencia}
      // Para o e2e do movimento (folha-do-registro.spec.mjs).
      testID="folha"
      // Descendo, é só imagem: fora do leitor de tela, do Tab e do toque.
      aria-hidden={aberta ? undefined : true}
      {...(naJanela && aberta
        ? { role: 'dialog', 'aria-modal': true, 'aria-label': desenho.nome }
        : {})}
      {...({ inert: !aberta } as object)}
      style={[estilos.folha, naJanela && estilos.cantosDaFolha, estilo]}
    >
      <View
        // Fixo: na web o papel escolhe a tag, e trocá-la refaria a tela que desce.
        role="main"
        style={naJanela ? areaSegura : preenche}
      >
        <Fragment key={desenho.chave}>{desenho.desenhar()}</Fragment>
      </View>
    </Animated.View>
  );
}

const { preenche } = StyleSheet.create({ preenche: { flex: 1 } });
