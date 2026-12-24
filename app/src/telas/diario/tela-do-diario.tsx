import { useRouter, type Href } from 'expo-router';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Dimensions,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
} from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import {
  calcularBateriaPrincipal,
  type FonteDeRegistros,
} from '../../dados/bateria-principal';
import { diaLocalDe } from '../../dados/dia-local';
import { useAbertura } from '../../ui/abertura';
import { abasDoDiario, guardarAba, type Aba } from '../../ui/areas';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { useLayoutDeCelular } from '../../ui/layout';
import { ritmo, useMovimentoReduzido } from '../../ui/movimento';
import { Palco } from '../../ui/palco';
import { GrupoDeOpcoesUnicas } from '../../ui/selecao';
import {
  curva,
  deslocamento,
  diario,
  duracao,
  espaco,
  familiaDeFonte,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { CalendarioDoDiario } from '../calendario/calendario-do-diario';
import { agruparPorDia, type ItemDaLinha } from './agrupar';
import {
  AvisoDeApagado,
  limparAvisoDeApagado,
  useAvisoDeApagado,
} from './aviso-de-apagado';
import { BateriasDoTopo } from './baterias-do-topo';
import { CabecalhoDoDiario } from './cabecalho-do-diario';
import { ligacoesDosRetornos } from './ligacoes-dos-retornos';
import { PedidoDoRetorno } from './pedido-do-retorno';
import { guardarPosicaoDaLista, posicaoDaLista } from './posicao-da-lista';
import { RegistroNaLinha } from './registro-na-linha';
import { useOndaDoDiario } from './use-onda-do-diario';
import {
  usePedidoDoRetorno,
  type FonteDoPedido,
} from './use-pedido-do-retorno';
import { useRegistrosDoDiario } from './use-registros-do-diario';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    tela: { flex: 1 },
    conteudo: { flexGrow: 1, paddingBottom: espaco.p16 },
    troca: {
      paddingTop: espaco.p16,
      paddingHorizontal: espaco.p16,
    },
    vazia: {
      paddingHorizontal: espaco.p16,
      paddingTop: espaco.p16,
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    vaziaNoComputador: { fontSize: tamanhoDeTexto.texto.computador },
  }),
);

// Texto aprovado do D-08 (C-04).
const listaVazia =
  'Os registros aparecem aqui, do mais recente para o mais antigo.';
// Nome da troca de vista no protótipo do redesenho.
const nomeDaTroca = 'Ver registros por';

const LINHAS_DE_INICIO = 12;
const { registro: medidas } = diario;
// Nenhuma linha é mais baixa: uma de texto, uma de apoio e os respiros.
const alturaMinimaDaLinha =
  medidas.respiroDeCima +
  medidas.semAnotacao +
  espaco.p4 +
  medidas.apoio +
  medidas.respiroDeBaixo;

type Vista = Aba['chave'];
const opcoes = abasDoDiario.map(({ chave, nome }) => ({
  valor: chave,
  rotulo: nome,
}));
const nomesDasCamadas = { atual: 'vista', saindo: 'vista-saindo' };

// Um registro que sobe ao abrir o diário (redesenho, tabela de movimento). Só os
// primeiros, uma vez: quem nasce com a rolagem já nasce no lugar.
function Sobe({
  ordem,
  abrindo,
  children,
}: {
  ordem: number;
  abrindo: boolean;
  children: ReactNode;
}) {
  const reduzido = useMovimentoReduzido();
  const [sobe] = useState(abrindo && !reduzido);
  const entrada = useSharedValue(sobe ? 0 : 1);
  useEffect(() => {
    if (sobe)
      entrada.value = withDelay(
        ordem * duracao.intervaloDaSequencia,
        withTiming(1, ritmo(duracao.sequencia, curva.saida, false)),
        ReduceMotion.Never,
      );
  }, [entrada, ordem, sobe]);
  const estilo = useAnimatedStyle(() => ({
    opacity: entrada.value,
    transform:
      entrada.value === 1
        ? []
        : [{ translateY: deslocamento.sequencia * (1 - entrada.value) }],
  }));
  return (
    <Animated.View testID="registro-que-sobe" style={estilo}>
      {children}
    </Animated.View>
  );
}

// O rolador da tela é o da lista virtualizada, que entrega as linhas em
// `children`. As baterias, o pedido e a troca de vista vão antes delas, e o
// Calendário entra no lugar delas: o topo é o mesmo nas duas vistas.
function Rolador({
  topo,
  vista,
  calendario,
  children,
  ...rolagem
}: ScrollViewProps & {
  topo: ReactNode;
  vista: Vista | null;
  calendario: ReactNode;
}) {
  return (
    <ScrollView {...rolagem}>
      {topo}
      <Palco
        cena={
          vista && {
            chave: vista,
            posicao: vista === 'lista' ? 0 : 1,
            desenhar: () => (vista === 'lista' ? children : calendario),
          }
        }
        nomes={nomesDasCamadas}
        esmaece="as-duas"
        noFluxo
      />
    </ScrollView>
  );
}

type Props = {
  vista: Vista;
  // Rota desta vista: vai na rota do registro aberto, para "voltar" e "apagar"
  // reencontrarem a lista (e a posição) de onde a pessoa saiu.
  origem: string;
  // A folha do registro está na frente do diário.
  coberto?: boolean;
  fonte?: FonteDeRegistros;
  fonteDoPedido?: FonteDoPedido;
  hoje?: Date;
};

// Meu diário (MD-01 e MD-03; redesenho, N3, V1, V2 e V5): baterias, pedido de
// retorno e, embaixo, a Lista ou o Calendário. A lista é virtualizada: só as
// linhas perto da janela existem, então 5.000 registros rolam como 50.
export function TelaDoDiario({
  vista,
  origem,
  coberto = false,
  fonte,
  fonteDoPedido,
  hoje = new Date(),
}: Props) {
  const estilos = useEstilos();
  const celular = useLayoutDeCelular();
  const roteador = useRouter();
  const reduzido = useMovimentoReduzido();
  const diaDeHoje = diaLocalDe(hoje);
  const leitura = useRegistrosDoDiario(fonte);
  const pedido = usePedidoDoRetorno(leitura, diaDeHoje, fonteDoPedido);
  // O topo e os registros entram juntos: um pedido que chegasse depois
  // empurraria a lista.
  const pronto = leitura.estado !== 'carregando' && pedido !== undefined;
  const abrindo = useAbertura('diario', pronto);
  const comAviso = useAvisoDeApagado() !== null;
  useEffect(() => guardarAba(origem), [origem]);

  // Carregando ou falha: as baterias não aparecem (decisões de 03 e 04/12).
  const valor = useMemo(() => {
    if (leitura.estado !== 'pronto') return undefined;
    try {
      return calcularBateriaPrincipal(leitura.registros, diaDeHoje);
    } catch {
      // Dado inválido no cálculo vira falha, sem baterias.
      return undefined;
    }
  }, [leitura, diaDeHoje]);
  const registros = leitura.estado === 'pronto' ? leitura.registros : undefined;
  const emMovimento = useOndaDoDiario(
    valor && registros ? registros.length : null,
    { coberto, voltouDeApagar: comAviso },
  );
  const itens = useMemo(
    () => agruparPorDia(registros ?? [], diaDeHoje),
    [registros, diaDeHoje],
  );
  const ligacoes = useMemo(
    () => ligacoesDosRetornos(registros ?? [], diaDeHoje),
    [registros, diaDeHoje],
  );

  // As marcas dos dias se abrem quando o Calendário entra pela troca, e não
  // quando a pessoa chega direto nele.
  const [primeiraVista] = useState(vista);
  const [trocou, definirTrocou] = useState(false);
  if (vista !== primeiraVista && !trocou) definirTrocou(true);

  const trocarDeVista = useCallback(
    (escolhida: Vista) => {
      limparAvisoDeApagado();
      const aba = abasDoDiario.find(({ chave }) => chave === escolhida)!;
      roteador.navigate(aba.href as Href);
    },
    [roteador],
  );

  const topo = useMemo(
    () => (
      <>
        {leitura.estado === 'falha' ? null : (
          <BateriasDoTopo
            valor={pronto ? valor : undefined}
            semRegistros={pronto && registros?.length === 0}
            enche={abrindo}
            emMovimento={emMovimento}
          />
        )}
        {pronto ? (
          <>
            {pedido ? (
              <PedidoDoRetorno escolha={pedido} hoje={diaDeHoje} />
            ) : null}
            <View style={estilos.troca}>
              <GrupoDeOpcoesUnicas
                nome={nomeDaTroca}
                opcoes={opcoes}
                valor={vista}
                aoMudar={trocarDeVista}
                noTrilho
              />
            </View>
            <AvisoDeApagado />
          </>
        ) : null}
      </>
    ),
    [
      leitura.estado,
      pronto,
      valor,
      registros,
      abrindo,
      emMovimento,
      pedido,
      diaDeHoje,
      estilos,
      vista,
      trocarDeVista,
    ],
  );

  const desenhar = useCallback(
    ({ item, index: ordem }: { item: ItemDaLinha; index: number }) => {
      const linha = (
        <RegistroNaLinha
          dados={item.dados}
          rotuloDoDia={item.rotuloDoDia}
          ligacao={ligacoes.get(item.dados.registro.id)}
          origem={origem}
        />
      );
      return ordem < deslocamento.itensDaSequencia ? (
        <Sobe ordem={ordem} abrindo={abrindo}>
          {linha}
        </Sobe>
      ) : (
        linha
      );
    },
    [origem, abrindo, ligacoes],
  );

  const rolar = useCallback(
    (rolagem: ScrollViewProps) => (
      <Rolador
        {...rolagem}
        topo={topo}
        vista={pronto ? vista : null}
        calendario={
          registros ? (
            <CalendarioDoDiario
              registros={registros}
              ligacoes={ligacoes}
              diaDeHoje={diaDeHoje}
              origem={origem}
              abreAsMarcas={trocou}
            />
          ) : null
        }
      />
    ),
    [topo, pronto, vista, registros, ligacoes, diaDeHoje, origem, trocou],
  );

  const lista = useRef<FlatList<ItemDaLinha>>(null);
  // Posição a reencontrar, se a pessoa volta de um registro. A lista só tem a
  // altura das linhas já desenhadas: por isso nasce com as que levam até lá.
  const [alvo] = useState(() =>
    vista === 'lista' ? posicaoDaLista(origem) : 0,
  );
  const [alturaDaJanela] = useState(() => Dimensions.get('window').height);
  const [linhas, definirLinhas] = useState(() =>
    alvo === 0
      ? LINHAS_DE_INICIO
      : Math.ceil((alvo + alturaDaJanela) / alturaMinimaDaLinha),
  );
  const restaurada = useRef(alvo === 0);
  const ultimaPosicao = useRef(0);
  const recolhimento = useSharedValue(0);
  const recolhido = useRef(0);
  const aoRolar = useCallback(
    (evento: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { y: posicao } = evento.nativeEvent.contentOffset;
      // Ao reencontrar a posição, a lista só desce. Se subiu, foi a pessoa: o app
      // para de insistir.
      if (posicao < ultimaPosicao.current) restaurada.current = true;
      if (restaurada.current) {
        // Só guarda depois de reencontrar a posição: antes disso, apagaria a que
        // estava guardada.
        if (vista === 'lista') guardarPosicaoDaLista(origem, posicao);
        // A pessoa rolou, e as alturas já são conhecidas: volta a ter só as
        // linhas perto da janela.
        if (posicao !== ultimaPosicao.current) definirLinhas(LINHAS_DE_INICIO);
      }
      ultimaPosicao.current = posicao;
      const { comeca, percurso } = diario.bateriasNoTitulo;
      const novo = Math.min(1, Math.max(0, (posicao - comeca) / percurso));
      if (novo === recolhido.current) return;
      recolhido.current = novo;
      recolhimento.value = withTiming(
        novo,
        ritmo(duracao.toque, curva.saida, reduzido),
      );
    },
    [origem, vista, recolhimento, reduzido],
  );
  const irAoAlvo = useCallback(() => {
    if (pronto && !restaurada.current)
      lista.current?.scrollToOffset({ offset: alvo, animated: false });
  }, [pronto, alvo]);
  // Antes de pintar: a pessoa não vê o alto da lista e depois um salto.
  useLayoutEffect(irAoAlvo, [irAoAlvo]);
  // A lista cresce conforme desenha: tenta a cada tamanho até caber a posição. Se
  // já desenhou tudo (apagou perto do fim), a lista acabou antes: fica no fim.
  const aoMudarOTamanho = useCallback(
    (_largura: number, altura: number) => {
      irAoAlvo();
      if (pronto && (altura >= alvo + alturaDaJanela || linhas >= itens.length))
        restaurada.current = true;
    },
    [irAoAlvo, pronto, alvo, alturaDaJanela, linhas, itens.length],
  );

  return (
    <View style={estilos.tela}>
      <CabecalhoDoDiario
        hoje={hoje}
        valor={valor}
        recolhimento={recolhimento}
        focarTitulo={comAviso}
      />
      <FlatList
        ref={lista}
        testID="lista-do-diario"
        style={estilos.tela}
        onScroll={aoRolar}
        scrollEventThrottle={100}
        onContentSizeChange={aoMudarOTamanho}
        contentContainerStyle={estilos.conteudo}
        renderScrollComponent={rolar}
        data={itens}
        renderItem={desenhar}
        keyExtractor={(item) => item.chave}
        ListEmptyComponent={
          registros ? (
            <Text
              style={[estilos.vazia, !celular && estilos.vaziaNoComputador]}
            >
              {listaVazia}
            </Text>
          ) : undefined
        }
        initialNumToRender={linhas}
        maxToRenderPerBatch={LINHAS_DE_INICIO}
        windowSize={7}
      />
    </View>
  );
}
