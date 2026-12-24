import {
  mesDoCalendario,
  type DiaDoCalendario,
  type RegistroDoCalendario,
} from '@livre-arbitrio/dominio';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import type { RegistroCompleto } from '../../dados/repositorio';
import { Bateria } from '../../ui/bateria';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Icone, type NomeDoIcone } from '../../ui/icone';
import { estiloDeFoco, useInteracao } from '../../ui/interacao';
import { useLayoutDeCelular } from '../../ui/layout';
import { ritmo, useMovimentoReduzido } from '../../ui/movimento';
import { useTema } from '../../ui/tema';
import {
  alvoMinimo,
  curva,
  diario,
  duracao,
  espaco,
  estadoDeInteracao,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { rotuloDaEmocao } from '../registro/tela-revisar-registro';
import { rotuloDoDia, diaPorExtenso } from '../diario/agrupar';
import { RegistroNaLinha } from '../diario/registro-na-linha';
import {
  celulasDoMes,
  diasDaSemana,
  mesDoDia,
  mesVizinho,
  rotuloDoMes,
  type MesVisivel,
} from './mes';
import { useSeletorDeData } from './escolher-data';
import { textos } from './textos';

const { diaDoCalendario } = diario;

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    paginaNoComputador: { flexDirection: 'row', alignItems: 'flex-start' },
    colunaNoComputador: { flex: 1, minWidth: 0 },
    // Mais estreita que a dos registros: sobra largura para os sete dias.
    colunaDaGrade: { paddingHorizontal: espaco.p12 },
    colunaDoDetalhe: { paddingTop: espaco.p16 },
    colunaDoDetalheNoComputador: { paddingTop: 0 },
    cabecalhoDoDia: { gap: espaco.p12, paddingHorizontal: espaco.p16 },
    painel: {
      padding: espaco.p8,
      gap: espaco.p8,
      borderRadius: raio.grande,
      backgroundColor: paleta.painel,
    },
    navegacaoDoMes: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    seta: {
      width: alvoMinimo,
      height: alvoMinimo,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: raio.media,
    },
    botaoDoMes: {
      minHeight: alvoMinimo,
      paddingHorizontal: espaco.p8,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: raio.media,
    },
    mes: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.tituloDeSecao.celular,
      fontWeight: '700',
    },
    semana: { flexDirection: 'row' },
    celula: {
      flex: 1,
      minWidth: 0,
      minHeight: alvoMinimo,
      alignItems: 'center',
      justifyContent: 'center',
    },
    letra: {
      flex: 1,
      minWidth: 0,
      paddingVertical: espaco.p8,
      textAlign: 'center',
      color: paleta.textoDeApoio,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.textoAuxiliar.celular,
    },
    dia: {
      alignSelf: 'stretch',
      height: diaDoCalendario.altura,
      alignItems: 'center',
      justifyContent: 'center',
      rowGap: diaDoCalendario.entreNumeroEMarca,
      borderRadius: raio.grande,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    // O fundo é o do protótipo; o contorno (guia, p. 12) dá o 3:1 da seleção.
    diaSelecionado: {
      borderColor: paleta.anelDoDiaSelecionado,
      backgroundColor: paleta.navegacaoAtual,
    },
    numero: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
      lineHeight: tamanhoDeTexto.texto.celular,
      fontVariant: ['tabular-nums'],
    },
    numeroSelecionado: { fontWeight: '600' },
    marca: {
      flexDirection: 'row',
      columnGap: diaDoCalendario.marca.vao,
      width: diaDoCalendario.marca.largura,
      height: diaDoCalendario.marca.altura,
    },
    trechoDaMarca: { flexBasis: 0, borderRadius: diaDoCalendario.marca.raio },
    legenda: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: espaco.p8,
      paddingTop: espaco.p8,
      paddingHorizontal: espaco.p4,
    },
    textoDaLegenda: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.textoAuxiliar.celular,
    },
    tituloDoDia: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.tituloDeSecao.celular,
      fontWeight: '700',
    },
    secao: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.texto.celular,
      fontWeight: '700',
    },
    baterias: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      paddingBottom: espaco.p8,
    },
    emocao: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: espaco.p12,
      paddingVertical: espaco.p8,
      borderBottomWidth: 1,
      borderBottomColor: paleta.linha,
    },
    textoDaEmocao: { flex: 1, minWidth: 0 },
    detalheDaEmocao: {
      color: paleta.textoDeApoio,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.textoAuxiliar.celular,
    },
    vazio: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
  }),
);

function Seta({
  icone,
  rotulo,
  aoPressionar,
  desabilitado,
}: {
  icone: NomeDoIcone;
  rotulo: string;
  aoPressionar: () => void;
  desabilitado?: boolean;
}) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, sobre, eventos } = useInteracao();
  return (
    <Pressable
      role="button"
      aria-label={rotulo}
      aria-disabled={desabilitado}
      disabled={desabilitado}
      onPress={aoPressionar}
      {...eventos}
      style={[
        estilos.seta,
        sobre && !desabilitado && { backgroundColor: cores.fundo },
        estiloDeFoco(cores, focado),
        desabilitado && { opacity: estadoDeInteracao.opacidadeDesabilitado },
      ]}
    >
      <Icone nome={icone} cor={cores.texto} tamanho={24} />
    </Pressable>
  );
}

function BotaoDoMes({
  mes,
  diaAberto,
  diaDeHoje,
  aoEscolher,
}: {
  mes: MesVisivel;
  diaAberto: string | null;
  diaDeHoje: string;
  aoEscolher: (dia: string) => void;
}) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, sobre, eventos } = useInteracao();
  const referencia = useRef<ComponentRef<typeof Pressable>>(null);
  const abrir = useSeletorDeData(
    referencia,
    diaDeHoje,
    rotuloDoMes(mes),
    aoEscolher,
  );
  return (
    <Pressable
      ref={referencia}
      role="button"
      onPress={() => abrir(diaAberto ?? '')}
      {...eventos}
      style={[
        estilos.botaoDoMes,
        sobre && { backgroundColor: cores.fundo },
        estiloDeFoco(cores, focado),
      ]}
    >
      <Text style={estilos.mes}>{rotuloDoMes(mes)}</Text>
    </Pressable>
  );
}

// Leve e Pesado do dia, na proporção do peso. `ordem` é a do dia entre os que têm
// marca: ao trocar para o Calendário elas se abrem em sequência; sem ordem, a
// marca já nasce aberta.
function Marca({
  leve,
  pesado,
  ordem,
}: {
  leve: number;
  pesado: number;
  ordem?: number;
}) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const reduzido = useMovimentoReduzido();
  const [espera] = useState(
    ordem === undefined || reduzido
      ? null
      : duracao.esperaDasMarcas + ordem * duracao.intervaloDasMarcas,
  );
  const abertura = useSharedValue(espera === null ? 1 : 0);
  useEffect(() => {
    if (espera !== null)
      abertura.value = withDelay(
        espera,
        withTiming(1, ritmo(duracao.marcaDoDia, curva.folha, false)),
        ReduceMotion.Never,
      );
  }, [abertura, espera]);
  const estilo = useAnimatedStyle(() => ({
    transform: [{ scaleX: abertura.value }],
  }));
  return (
    <Animated.View
      aria-hidden
      testID="marca-do-dia"
      style={[estilos.marca, estilo]}
    >
      {leve > 0 ? (
        <View
          style={[
            estilos.trechoDaMarca,
            { flexGrow: leve, backgroundColor: cores.liquidoLeve },
          ]}
        />
      ) : null}
      {pesado > 0 ? (
        <View
          style={[
            estilos.trechoDaMarca,
            { flexGrow: pesado, backgroundColor: cores.liquidoPesado },
          ]}
        />
      ) : null}
    </Animated.View>
  );
}

type PropsDoDia = {
  numero: number;
  dados: DiaDoCalendario;
  ordemDaMarca?: number;
  selecionado: boolean;
  diaDeHoje: string;
  aoSelecionar: (dia: string) => void;
};

function DiaDaGrade({
  numero,
  dados,
  ordemDaMarca,
  selecionado,
  diaDeHoje,
  aoSelecionar,
}: PropsDoDia) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, pressionado, sobre, eventos } = useInteracao();
  const { marcador, nome_acessivel: nome } = dados;
  // Datas futuras não se selecionam (decisão do Eli, 15/12/2026).
  const futuro = dados.dia > diaDeHoje;
  return (
    <Pressable
      role="button"
      aria-label={nome ?? `${diaPorExtenso(dados.dia)}`}
      aria-pressed={selecionado}
      aria-disabled={futuro}
      disabled={futuro}
      aria-current={dados.dia === diaDeHoje ? 'date' : undefined}
      onPress={() => aoSelecionar(dados.dia)}
      {...eventos}
      style={[
        estilos.celula,
        futuro && { opacity: estadoDeInteracao.opacidadeDesabilitado },
      ]}
    >
      <View
        style={[
          estilos.dia,
          sobre && !futuro && { backgroundColor: cores.painel },
          selecionado && estilos.diaSelecionado,
          pressionado && { opacity: estadoDeInteracao.opacidadePressionado },
          estiloDeFoco(cores, focado),
        ]}
      >
        <Text
          style={[estilos.numero, selecionado && estilos.numeroSelecionado]}
        >
          {numero}
        </Text>
        {marcador ? <Marca {...marcador} ordem={ordemDaMarca} /> : null}
      </View>
    </Pressable>
  );
}

function Grade({
  mes,
  dias,
  selecionado,
  diaDeHoje,
  aoMudarDeMes,
  aoEscolherDia,
  abreAsMarcas,
}: {
  abreAsMarcas: boolean;
  mes: MesVisivel;
  dias: DiaDoCalendario[];
  selecionado: string | null;
  diaDeHoje: string;
  aoMudarDeMes: (passo: 1 | -1) => void;
  aoEscolherDia: (dia: string) => void;
}) {
  const estilos = useEstilos();
  const comMarca = dias.filter((dia) => dia.marcador);
  const celulas = celulasDoMes(mes);
  const semanas: (number | null)[][] = [];
  for (let inicio = 0; inicio < celulas.length; inicio += 7) {
    const semana = celulas.slice(inicio, inicio + 7);
    while (semana.length < 7) semana.push(null);
    semanas.push(semana);
  }
  return (
    <View>
      <View style={estilos.navegacaoDoMes}>
        <Seta
          icone="setaParaEsquerda"
          rotulo={textos.mesAnterior}
          aoPressionar={() => aoMudarDeMes(-1)}
        />
        <View role="heading" aria-level={2}>
          <BotaoDoMes
            mes={mes}
            diaAberto={selecionado}
            diaDeHoje={diaDeHoje}
            aoEscolher={aoEscolherDia}
          />
        </View>
        <Seta
          icone="setaParaDireita"
          rotulo={textos.mesSeguinte}
          aoPressionar={() => aoMudarDeMes(1)}
          desabilitado={
            mes.ano * 12 + mes.mes >=
            mesDoDia(diaDeHoje).ano * 12 + mesDoDia(diaDeHoje).mes
          }
        />
      </View>
      <View aria-hidden style={estilos.semana}>
        {diasDaSemana.map((diaDaSemana, posicao) => (
          <Text key={posicao} style={estilos.letra}>
            {diaDaSemana.letra}
          </Text>
        ))}
      </View>
      {semanas.map((semana, indiceDaSemana) => (
        <View key={indiceDaSemana} style={estilos.semana}>
          {semana.map((numero, coluna) =>
            numero === null ? (
              <View key={coluna} style={estilos.celula} />
            ) : (
              <DiaDaGrade
                key={coluna}
                numero={numero}
                dados={dias[numero - 1]!}
                ordemDaMarca={
                  abreAsMarcas ? comMarca.indexOf(dias[numero - 1]!) : undefined
                }
                selecionado={dias[numero - 1]!.dia === selecionado}
                diaDeHoje={diaDeHoje}
                aoSelecionar={aoEscolherDia}
              />
            ),
          )}
        </View>
      ))}
      <View style={estilos.legenda}>
        <Marca leve={1} pesado={1} />
        <Text style={estilos.textoDaLegenda}>{textos.legenda}</Text>
      </View>
    </View>
  );
}

// Os registros do dia escolhido entram só com opacidade.
function Aparece({ children }: { children: ReactNode }) {
  const reduzido = useMovimentoReduzido();
  const presenca = useSharedValue(reduzido ? 1 : 0);
  useEffect(() => {
    presenca.value = withTiming(
      1,
      ritmo(duracao.registrosDoDia, curva.cor, reduzido),
    );
  }, [presenca, reduzido]);
  const estilo = useAnimatedStyle(() => ({ opacity: presenca.value }));
  return (
    <Animated.View testID="registros-do-dia" style={estilo}>
      {children}
    </Animated.View>
  );
}

function Detalhe({
  dados,
  registros,
  ligacoes,
  rotulo,
  origem,
}: {
  dados: DiaDoCalendario;
  registros: RegistroCompleto[];
  ligacoes: ReadonlyMap<string, string>;
  rotulo: string;
  origem: string;
}) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { marcador, emocao_predominante: predominante } = dados;
  return (
    <>
      <View style={estilos.cabecalhoDoDia}>
        <Text role="heading" aria-level={2} style={estilos.tituloDoDia}>
          {rotulo}
        </Text>
        {registros.length === 0 ? (
          <Text style={estilos.vazio}>{textos.diaSemRegistros}</Text>
        ) : null}
        {marcador ? (
          <View style={estilos.painel}>
            <Text role="heading" aria-level={3} style={estilos.secao}>
              {textos.pesoDoDia}
            </Text>
            {/* Paradas: a V5 só move a onda das baterias do topo. */}
            <View style={estilos.baterias}>
              <Bateria
                tipo="leve"
                percentual={marcador.leve}
                tamanho="medio"
                emMovimento={false}
              />
              <Bateria
                tipo="pesado"
                percentual={marcador.pesado}
                tamanho="medio"
                emMovimento={false}
              />
            </View>
          </View>
        ) : null}
        {predominante ? (
          <View style={estilos.emocao}>
            <Icone nome="lotus" cor={cores.texto} tamanho={24} />
            <View style={estilos.textoDaEmocao}>
              <Text role="heading" aria-level={3} style={estilos.secao}>
                {textos.emocaoPredominante}
              </Text>
              <Text style={estilos.detalheDaEmocao}>
                {rotuloDaEmocao(
                  predominante.emocao,
                  predominante.intensidade ?? undefined,
                )}
              </Text>
            </View>
          </View>
        ) : null}
      </View>
      {registros.map((registroCompleto) => (
        <RegistroNaLinha
          key={registroCompleto.registro.id}
          dados={registroCompleto}
          ligacao={ligacoes.get(registroCompleto.registro.id)}
          origem={origem}
        />
      ))}
    </>
  );
}

// Só o que o calendário precisa; registro sem peso final fica de fora, como
// nas baterias do diário.
function paraOCalendario(
  registros: readonly RegistroCompleto[],
): RegistroDoCalendario[] {
  return registros.flatMap(({ registro, pilares, emocoes }) =>
    typeof registro.peso_final === 'number'
      ? [
          {
            dia_local: registro.dia_local,
            peso_final: registro.peso_final,
            criado_em: registro.criado_em,
            pilares,
            emocoes: emocoes.map((emocao) => ({
              emocao: emocao.emocao,
              intensidade: emocao.intensidade ?? undefined,
            })),
          },
        ]
      : [],
  );
}

type Props = {
  registros: readonly RegistroCompleto[];
  // A ligação de cada retorno com a escolha, pelo id do retorno.
  ligacoes: ReadonlyMap<string, string>;
  diaDeHoje: string;
  origem: string;
  // As marcas dos dias se abrem em sequência (o Calendário entrou pela troca).
  abreAsMarcas: boolean;
};

// O Calendário de Meu diário (MD-03; guia, p. 12 e 20; dia do redesenho): grade
// do mês de domingo a sábado, setas, marca proporcional e detalhe do dia. No
// celular o detalhe vem depois da grade; no computador ficam lado a lado.
export function CalendarioDoDiario({
  registros,
  ligacoes,
  diaDeHoje,
  origem,
  abreAsMarcas,
}: Props) {
  const estilos = useEstilos();
  const celular = useLayoutDeCelular();
  const [mes, definirMes] = useState<MesVisivel>(() => mesDoDia(diaDeHoje));
  const [selecionado, definirSelecionado] = useState<string | null>(diaDeHoje);
  // A pessoa já mexeu no Calendário: outro mês mostra as marcas abertas, e o dia
  // escolhido entra com opacidade.
  const [mexeu, definirMexeu] = useState(false);
  const dias = useMemo(
    () => mesDoCalendario(paraOCalendario(registros), mes.ano, mes.mes),
    [registros, mes],
  );
  // Registros do dia, do mais recente para o mais antigo (como a Lista). O peso e
  // a emoção do dia vêm do domínio; aqui só se escolhem as linhas a mostrar.
  const registrosDoDia = useMemo(
    () =>
      registros
        .filter((item) => item.registro.dia_local === selecionado)
        .sort(
          (anterior, posterior) =>
            posterior.registro.criado_em.localeCompare(
              anterior.registro.criado_em,
            ) || posterior.registro.id.localeCompare(anterior.registro.id),
        ),
    [registros, selecionado],
  );
  // Ao trocar de mês nenhum dia fica selecionado (decisão do Eli): o app espera
  // a pessoa escolher o dia.
  const mudarDeMes = (passo: 1 | -1) => {
    definirMexeu(true);
    definirMes(mesVizinho(mes, passo));
    definirSelecionado(null);
  };
  const escolherDia = (dia: string) => {
    definirMexeu(true);
    const novo = mesDoDia(dia);
    if (novo.ano !== mes.ano || novo.mes !== mes.mes) definirMes(novo);
    definirSelecionado(dia);
  };
  const diaAberto =
    dias.find((diaDoMesAtual) => diaDoMesAtual.dia === selecionado) ?? null;
  const detalhe = diaAberto ? (
    <Detalhe
      dados={diaAberto}
      registros={registrosDoDia}
      ligacoes={ligacoes}
      rotulo={rotuloDoDia(diaAberto.dia, diaDeHoje)}
      origem={origem}
    />
  ) : null;
  return (
    <View
      testID="pagina-do-calendario"
      style={!celular && estilos.paginaNoComputador}
    >
      <View
        style={[estilos.colunaDaGrade, !celular && estilos.colunaNoComputador]}
      >
        <Grade
          mes={mes}
          dias={dias}
          selecionado={diaAberto?.dia ?? null}
          diaDeHoje={diaDeHoje}
          aoMudarDeMes={mudarDeMes}
          aoEscolherDia={escolherDia}
          abreAsMarcas={abreAsMarcas && !mexeu}
        />
      </View>
      <View
        style={[
          estilos.colunaDoDetalhe,
          !celular && [
            estilos.colunaNoComputador,
            estilos.colunaDoDetalheNoComputador,
          ],
        ]}
      >
        {mexeu ? <Aparece key={selecionado}>{detalhe}</Aparece> : detalhe}
      </View>
    </View>
  );
}
