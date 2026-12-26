import { useRouter, type Href } from 'expo-router';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import {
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
  SEM_VALOR,
  calcularBateriaPrincipal,
  type FonteDeRegistros,
} from '../../dados/bateria-principal';
import { diaLocalDe } from '../../dados/dia-local';
import type { RegistroCompleto } from '../../dados/repositorio';
import { repositorioDoApp } from '../../dados/repositorio-do-app';
import { abasDoDiario, guardarAba, type Aba } from '../../ui/areas';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { useLayoutDeCelular, useTresColunas } from '../../ui/layout';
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
import { useAberturaDoDiario } from './abertura';
import { agruparPorDia, type ItemDaLinha } from './agrupar';
import { limparAvisoDeApagado, useAvisoDeApagado } from './aviso-de-apagado';
import { BateriasDoTopo, vazias } from './baterias-do-topo';
import { CabecalhoDoDiario } from './cabecalho-do-diario';
import { ligacoesDosRetornos } from './ligacoes-dos-retornos';
import { PedidoDoRetorno } from './pedido-do-retorno';
import { posicaoDaLista, useVoltaAPosicao } from './posicao-da-lista';
import { RegistroAoLado } from './registro-ao-lado';
import { RegistroNaLinha, type Chegada } from './registro-na-linha';
import type { DiarioNaTela } from './rotas-do-diario';
import { levarOTab } from './tab-entre-lista-e-registro';
import { useOndaDoDiario } from './use-onda-do-diario';
import {
  usePedidoDoRetorno,
  type FonteDoPedido,
} from './use-pedido-do-retorno';
import {
  useRegistrosDoDiario,
  type EstadoDosRegistros,
} from './use-registros-do-diario';
import {
  descartarAVolta,
  descartarOJaVisto,
  lerVolta,
  marcarComoVistas,
  semVolta,
} from './volta-ao-diario';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    tela: { flex: 1 },
    ladoALado: { flex: 1, flexDirection: 'row' },
    colunaDaLista: {
      width: diario.ladoALado.larguraDaLista,
      borderRightWidth: 1,
      borderRightColor: paleta.linha,
    },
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
const ninguemAChegar: { ids: readonly string[]; posicao: number } = {
  ids: [],
  posicao: 0,
};
const nomesDasCamadas = { atual: 'vista', saindo: 'vista-saindo' };

// O título do dia só chega com o registro quando ele é o primeiro do dia: senão, já
// estava na lista.
function chegadaDe(
  { dados: { registro } }: ItemDaLinha,
  registros: readonly RegistroCompleto[],
  novos: readonly string[],
): Chegada {
  const diaJaEstava = registros.some(
    ({ registro: outro }) =>
      outro.dia_local === registro.dia_local && !novos.includes(outro.id),
  );
  return diaJaEstava ? 'no-dia' : 'com-o-dia';
}

// Atrás da folha, só o que é novo espera a volta: o registro apagado, também em outra
// aba, sai da página na hora (#283).
function semOsApagados(
  guardada: EstadoDosRegistros,
  lida: EstadoDosRegistros,
): EstadoDosRegistros {
  if (lida.estado !== 'pronto') return lida;
  if (guardada.estado !== 'pronto') return guardada;
  const existentes = new Set(lida.registros.map(({ registro }) => registro.id));
  const registros = guardada.registros.filter(({ registro }) =>
    existentes.has(registro.id),
  );
  return registros.length === guardada.registros.length
    ? guardada
    : { estado: 'pronto', registros };
}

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

type Props = DiarioNaTela & {
  // A folha do registro está na frente do diário.
  coberto?: boolean;
  fonte?: FonteDeRegistros;
  fonteDoPedido?: FonteDoPedido;
  hoje?: Date;
};

// Meu diário (MD-01 e MD-03; redesenho, N3, V1, V2 e V5): baterias, pedido de
// retorno e, embaixo, a Lista ou o Calendário. A lista é virtualizada: só as
// linhas perto da janela existem, então 5.000 registros rolam como 50. A partir de
// três colunas, a Lista tem ao lado o registro escolhido ou, sem escolha, o
// primeiro dela (redesenho, C1).
export function TelaDoDiario({
  vista,
  origem,
  aoLado,
  coberto = false,
  fonte,
  fonteDoPedido = repositorioDoApp,
  hoje = new Date(),
}: Props) {
  const estilos = useEstilos();
  const celular = useLayoutDeCelular();
  const roteador = useRouter();
  const reduzido = useMovimentoReduzido();
  const diaDeHoje = diaLocalDe(hoje);
  const lida = useRegistrosDoDiario(fonte);
  const pedido = usePedidoDoRetorno(lida, diaDeHoje, fonteDoPedido);
  // Com a folha na frente, o diário fica como a pessoa o deixou: ninguém o vê, e o
  // registro novo e o efeito dele esperam a volta.
  const [leitura, definirLeitura] = useState(lida);
  const [volta, definirVolta] = useState(semVolta);
  // Os registros novos cuja linha ainda não nasceu, porque a lista monta as linhas em
  // lotes, e onde a lista estava quando a leitura os trouxe. Quem nasce com a chegada sai daqui: ela
  // acontece uma vez só (BUG-03).
  const [aChegar, definirAChegar] = useState(ninguemAChegar);
  const aMostrar = coberto ? semOsApagados(leitura, lida) : lida;
  if (leitura !== aMostrar) {
    definirLeitura(aMostrar);
    if (!coberto) {
      const voltaNova =
        lida.estado === 'pronto'
          ? lerVolta(lida.registros, vista === 'lista')
          : semVolta;
      definirVolta(voltaNova);
      if (voltaNova.novos.length > 0)
        definirAChegar({
          ids: voltaNova.novos,
          posicao: posicaoDaLista(origem),
        });
    }
  }
  // Fora da Lista, ou com "reduzir movimento", quem não chegou já não chega: aparece no
  // lugar, sem marca.
  if (aChegar.ids.length > 0 && (coberto || vista !== 'lista' || reduzido))
    definirAChegar(ninguemAChegar);
  const { ids: novos } = aChegar;
  const aoChegar = useCallback(
    (id: string) =>
      definirAChegar(({ ids, posicao }) => ({
        ids: ids.filter((novo) => novo !== id),
        posicao,
      })),
    [],
  );
  // O topo e os registros entram juntos: um pedido que chegasse depois
  // empurraria a lista.
  const pronto = leitura.estado !== 'carregando' && pedido !== undefined;
  const abrindo = useAberturaDoDiario(pronto);
  const comAviso = useAvisoDeApagado() !== null;
  useEffect(() => guardarAba(origem), [origem]);

  // Carregando ou falha: as baterias não aparecem (decisões de 03 e 04/12).
  const valor = useMemo(() => {
    if (!pronto || leitura.estado !== 'pronto') return undefined;
    try {
      return calcularBateriaPrincipal(leitura.registros, diaDeHoje);
    } catch {
      // Dado inválido no cálculo vira falha, sem baterias.
      return undefined;
    }
  }, [pronto, leitura, diaDeHoje]);
  const registros = leitura.estado === 'pronto' ? leitura.registros : undefined;
  const emMovimento = useOndaDoDiario(
    valor && registros ? registros.length : null,
    { voltouDeApagar: comAviso },
  );
  const { partida: antes, espera } = volta;
  const partida = abrindo && valor !== SEM_VALOR ? vazias : antes;
  const baterias = useMemo(
    () => valor && { valor, partida, espera },
    [valor, partida, espera],
  );
  useEffect(() => {
    if (coberto || !valor || !registros) return;
    marcarComoVistas(valor);
    descartarOJaVisto(registros);
    // Também ao sair: uma gravação pode terminar com o diário já à vista.
    return descartarAVolta;
  }, [coberto, valor, registros]);
  // Só o primeiro desenho mostra a volta: quem se move guarda a resposta ao nascer.
  useEffect(() => {
    if (pronto) definirVolta(semVolta);
  }, [pronto, volta]);
  const itens = useMemo(
    () => agruparPorDia(registros ?? [], diaDeHoje),
    [registros, diaDeHoje],
  );

  const ladoALado = useTresColunas() && vista === 'lista';
  const pedidoNoEndereco = aoLado?.id;
  const escolhido = registros?.find(
    ({ registro }) => registro.id === pedidoNoEndereco,
  );
  // Um registro que não existe, ou que foi apagado, também em outra aba: o primeiro
  // entra no lugar na hora, e o endereço vira o da lista. Atrás da folha, o endereço
  // é o dela: espera.
  const enderecoVazio = !!aoLado && !!registros && !escolhido;
  useEffect(() => {
    if (enderecoVazio && !coberto) roteador.replace(origem as Href);
  }, [enderecoVazio, coberto, roteador, origem]);
  const idAoLado = !ladoALado
    ? undefined
    : (escolhido ?? itens[0]?.dados)?.registro.id;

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
            baterias={baterias}
            semRegistros={pronto && registros?.length === 0}
            emMovimento={emMovimento}
            reto={ladoALado}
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
          </>
        ) : null}
      </>
    ),
    [
      leitura.estado,
      pronto,
      baterias,
      registros,
      emMovimento,
      ladoALado,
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
          chegada={
            novos.includes(item.dados.registro.id)
              ? chegadaDe(item, registros ?? [], novos)
              : undefined
          }
          aoChegar={aoChegar}
          atual={item.dados.registro.id === idAoLado}
          noEndereco={item.dados.registro.id === pedidoNoEndereco}
          letrasDoTrecho={
            ladoALado ? diario.ladoALado.letrasDoTrecho : undefined
          }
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
    [
      origem,
      abrindo,
      ligacoes,
      novos,
      aoChegar,
      registros,
      idAoLado,
      pedidoNoEndereco,
      ladoALado,
    ],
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

  const { aoRolar: guardarPosicao, daLista } = useVoltaAPosicao({
    rota: vista === 'lista' ? origem : null,
    pronto,
    quantosItens: itens.length,
    alturaMinimaDaLinha,
  });
  const recolhimento = useSharedValue(0);
  const recolhido = useRef(0);
  const aoRolar = useCallback(
    (evento: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, layoutMeasurement } = evento.nativeEvent;
      const { y: posicao } = contentOffset;
      guardarPosicao(posicao);
      // Registros não se movem durante a rolagem: a mais de uma janela de onde a lista
      // estava, a pessoa rolou, e quem não chegou aparece no lugar. Menos que isso pode
      // ser o ajuste do navegador quando uma linha muda de altura.
      definirAChegar((atual) =>
        atual.ids.length > 0 &&
        Math.abs(posicao - atual.posicao) > layoutMeasurement.height
          ? ninguemAChegar
          : atual,
      );
      const { comeca, percurso } = diario.bateriasNoTitulo;
      const novo = Math.min(1, Math.max(0, (posicao - comeca) / percurso));
      if (novo === recolhido.current) return;
      recolhido.current = novo;
      recolhimento.value = withTiming(
        novo,
        ritmo(duracao.toque, curva.saida, reduzido),
      );
    },
    [guardarPosicao, recolhimento, reduzido],
  );

  const colunaDaLista = useRef<ComponentRef<typeof View>>(null);
  const colunaDoRegistro = useRef<ComponentRef<typeof View>>(null);
  const aoTeclar = (evento: Parameters<typeof levarOTab>[0]) =>
    levarOTab(
      evento,
      colunaDaLista.current as unknown as HTMLElement | null,
      colunaDoRegistro.current as unknown as HTMLElement | null,
    );

  return (
    <View style={estilos.tela}>
      <CabecalhoDoDiario
        hoje={hoje}
        baterias={baterias}
        recolhimento={recolhimento}
        focarTitulo={comAviso}
      />
      <View
        style={ladoALado ? estilos.ladoALado : estilos.tela}
        // O cast: o onKeyDown chega ao DOM, mas não está nos tipos do React Native.
        {...((idAoLado ? { onKeyDown: aoTeclar } : {}) as object)}
      >
        <View
          ref={colunaDaLista}
          style={ladoALado ? estilos.colunaDaLista : estilos.tela}
        >
          <FlatList
            {...daLista}
            testID="lista-do-diario"
            style={estilos.tela}
            onScroll={aoRolar}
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
          />
        </View>
        {idAoLado && pronto ? (
          <View ref={colunaDoRegistro} style={estilos.tela}>
            <RegistroAoLado
              id={idAoLado}
              leitura={leitura}
              fonteDasMarcas={fonteDoPedido}
              origem={origem}
              via={escolhido && aoLado?.via}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}
