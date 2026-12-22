import {
  mesDoCalendario,
  type DiaDoCalendario,
  type RegistroDoCalendario,
} from '@livre-arbitrio/dominio';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { FonteDeRegistros } from '../../dados/bateria-principal';
import { diaLocalDe } from '../../dados/dia-local';
import type { RegistroCompleto } from '../../dados/repositorio';
import { Bateria } from '../../ui/bateria';
import { useCaminhoDaArea } from '../../ui/caminho-da-area';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Icone, type NomeDoIcone } from '../../ui/icone';
import { estiloDeFoco, useInteracao } from '../../ui/interacao';
import { useLayoutDeCelular } from '../../ui/layout';
import { useTema } from '../../ui/tema';
import {
  alvoMinimo,
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
  estadoDeInteracao,
  type Cores,
} from '../../ui/tokens';
import { rotuloDaEmocao } from '../registro/tela-revisar-registro';
import { rotuloDoDia, diaPorExtenso } from '../diario/agrupar';
import { AvisoDeApagado, useAvisoDeApagado } from '../diario/aviso-de-apagado';
import { CabecalhoDoDiario } from '../diario/cabecalho-do-diario';
import { useMovimentoTemporario } from '../diario/cartao-do-diario';
import { RegistroNaLinha } from '../diario/registro-na-linha';
import { useRegistrosDoDiario } from '../diario/use-registros-do-diario';
import { lerOrigem } from '../registro-aberto/rotas';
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

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    pagina: { paddingHorizontal: espaco.p16, paddingBottom: espaco.p24 },
    paginaNoComputador: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: espaco.p24,
    },
    colunaDaGrade: { gap: espaco.p8 },
    colunaDaGradeNoComputador: { flex: 1, minWidth: 0 },
    detalhe: { gap: espaco.p12 },
    marcadorDaLegenda: {
      flexDirection: 'row',
      width: espaco.p24,
      height: espaco.p4,
      borderRadius: raio.pilula,
      overflow: 'hidden',
    },
    colunaDoDetalhe: { gap: espaco.p12, paddingTop: espaco.p16 },
    colunaDoDetalheNoComputador: { flex: 1, minWidth: 0, paddingTop: 0 },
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
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.textoAuxiliar.celular,
      fontWeight: '700',
    },
    dia: {
      width: alvoMinimo - espaco.p8,
      height: alvoMinimo - espaco.p8,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: raio.pilula,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    diaSelecionado: { borderColor: paleta.anelDoDiaSelecionado },
    numero: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    marcador: {
      position: 'absolute',
      bottom: espaco.p4,
      flexDirection: 'row',
      width: espaco.p24,
      height: espaco.p4,
      borderRadius: raio.pilula,
      overflow: 'hidden',
    },
    legenda: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: espaco.p8,
      paddingTop: espaco.p8,
      borderTopWidth: 1,
      borderTopColor: paleta.linha,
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

type PropsDoDia = {
  numero: number;
  dados: DiaDoCalendario;
  selecionado: boolean;
  diaDeHoje: string;
  aoSelecionar: (dia: string) => void;
};

function DiaDaGrade({
  numero,
  dados,
  selecionado,
  diaDeHoje,
  aoSelecionar,
}: PropsDoDia) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, sobre, eventos } = useInteracao();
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
          sobre && !futuro && { backgroundColor: cores.fundo },
          selecionado && estilos.diaSelecionado,
          estiloDeFoco(cores, focado),
        ]}
      >
        <Text style={estilos.numero}>{numero}</Text>
        {marcador ? (
          <View aria-hidden style={estilos.marcador}>
            <View
              style={{
                flex: marcador.leve,
                backgroundColor: cores.liquidoLeve,
              }}
            />
            <View
              style={{
                flex: marcador.pesado,
                backgroundColor: cores.liquidoPesado,
              }}
            />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

// Sem o cartão (h2) no cabeçalho do computador, os títulos do Calendário sobem
// um nível para não pular de h1 para h3 (F0-08d).
function nivelDosTitulos(celular: boolean) {
  return celular ? 3 : 2;
}

function Grade({
  mes,
  dias,
  selecionado,
  diaDeHoje,
  aoSelecionar,
  aoMudarDeMes,
  aoEscolherDia,
  celular,
}: {
  celular: boolean;
  mes: MesVisivel;
  dias: DiaDoCalendario[];
  selecionado: string | null;
  diaDeHoje: string;
  aoSelecionar: (dia: string) => void;
  aoMudarDeMes: (passo: 1 | -1) => void;
  aoEscolherDia: (dia: string) => void;
}) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const nivelDoMes = nivelDosTitulos(celular);
  const celulas = celulasDoMes(mes);
  const semanas: (number | null)[][] = [];
  for (let inicio = 0; inicio < celulas.length; inicio += 7) {
    const semana = celulas.slice(inicio, inicio + 7);
    while (semana.length < 7) semana.push(null);
    semanas.push(semana);
  }
  return (
    <View style={estilos.painel}>
      <View style={estilos.navegacaoDoMes}>
        <Seta
          icone="setaParaEsquerda"
          rotulo={textos.mesAnterior}
          aoPressionar={() => aoMudarDeMes(-1)}
        />
        <View role="heading" aria-level={nivelDoMes}>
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
          <View key={posicao} style={estilos.celula}>
            <Text style={estilos.letra}>{diaDaSemana.letra}</Text>
          </View>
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
                selecionado={dias[numero - 1]!.dia === selecionado}
                diaDeHoje={diaDeHoje}
                aoSelecionar={aoSelecionar}
              />
            ),
          )}
        </View>
      ))}
      <View style={estilos.legenda}>
        <View aria-hidden style={estilos.marcadorDaLegenda}>
          <View style={{ flex: 1, backgroundColor: cores.liquidoLeve }} />
          <View style={{ flex: 1, backgroundColor: cores.liquidoPesado }} />
        </View>
        <Text style={estilos.textoDaLegenda}>{textos.legenda}</Text>
      </View>
    </View>
  );
}

function Detalhe({
  dados,
  registros,
  rotulo,
  celular,
  origem,
}: {
  dados: DiaDoCalendario;
  registros: RegistroCompleto[];
  rotulo: string;
  celular: boolean;
  origem: string;
}) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { marcador, emocao_predominante: predominante } = dados;
  const nivelDoDia = nivelDosTitulos(celular);
  const emMovimento = useMovimentoTemporario(
    marcador ? `${dados.dia}/${marcador.leve}/${marcador.pesado}` : null,
  );
  return (
    <View style={estilos.detalhe}>
      <Text role="heading" aria-level={nivelDoDia} style={estilos.tituloDoDia}>
        {rotulo}
      </Text>
      {registros.length === 0 ? (
        <Text style={estilos.vazio}>{textos.diaSemRegistros}</Text>
      ) : (
        <>
          {marcador ? (
            <View style={estilos.painel}>
              <Text
                role="heading"
                aria-level={nivelDoDia + 1}
                style={estilos.secao}
              >
                {textos.pesoDoDia}
              </Text>
              <View style={estilos.baterias}>
                <Bateria
                  tipo="leve"
                  percentual={marcador.leve}
                  tamanho="medio"
                  emMovimento={emMovimento}
                />
                <Bateria
                  tipo="pesado"
                  percentual={marcador.pesado}
                  tamanho="medio"
                  emMovimento={emMovimento}
                />
              </View>
            </View>
          ) : null}
          {predominante ? (
            <View style={estilos.emocao}>
              <Icone nome="lotus" cor={cores.texto} tamanho={24} />
              <View style={estilos.textoDaEmocao}>
                <Text
                  role="heading"
                  aria-level={nivelDoDia + 1}
                  style={estilos.secao}
                >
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
          {registros.map((registroCompleto) => (
            <RegistroNaLinha
              key={registroCompleto.registro.id}
              dados={registroCompleto}
              celular={celular}
              origem={origem}
            />
          ))}
        </>
      )}
    </View>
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

type Props = { fonte?: FonteDeRegistros; hoje?: Date };

// Aba Calendário (MD-03; guia, p. 12 e 20): grade do mês de domingo a sábado,
// setas, marcador proporcional e detalhe do dia. No celular o detalhe vem
// depois da grade; no computador ficam lado a lado.
export function TelaCalendario({ fonte, hoje: dataDeHoje }: Props) {
  const estilos = useEstilos();
  const celular = useLayoutDeCelular();
  const leitura = useRegistrosDoDiario(fonte);
  const origem = lerOrigem(useCaminhoDaArea());
  const comAviso = useAvisoDeApagado() !== null;
  const diaDeHoje = diaLocalDe(dataDeHoje ?? new Date());
  const [mes, definirMes] = useState<MesVisivel>(() => mesDoDia(diaDeHoje));
  const [selecionado, definirSelecionado] = useState<string | null>(diaDeHoje);
  const registros = useMemo(
    () => (leitura.estado === 'pronto' ? leitura.registros : []),
    [leitura],
  );
  const dias = useMemo(
    () => mesDoCalendario(paraOCalendario(registros), mes.ano, mes.mes),
    [registros, mes],
  );
  // Registros do dia, do mais recente para o mais antigo (como a linha do
  // tempo). O peso e a emoção do dia vêm do domínio; aqui só se escolhem as
  // linhas a mostrar.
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
    definirMes(mesVizinho(mes, passo));
    definirSelecionado(null);
  };
  const escolherDia = (dia: string) => {
    definirMes(mesDoDia(dia));
    definirSelecionado(dia);
  };
  const diaAberto =
    dias.find((diaDoMesAtual) => diaDoMesAtual.dia === selecionado) ?? null;
  return (
    <View>
      <CabecalhoDoDiario
        fonte={fonte}
        hoje={dataDeHoje}
        focarTitulo={comAviso}
        comBaterias
      />
      <AvisoDeApagado />
      {leitura.estado === 'pronto' ? (
        <View
          testID="pagina-do-calendario"
          style={[estilos.pagina, !celular && estilos.paginaNoComputador]}
        >
          <View
            style={[
              estilos.colunaDaGrade,
              !celular && estilos.colunaDaGradeNoComputador,
            ]}
          >
            <Grade
              mes={mes}
              dias={dias}
              selecionado={diaAberto?.dia ?? null}
              diaDeHoje={diaDeHoje}
              aoSelecionar={definirSelecionado}
              aoMudarDeMes={mudarDeMes}
              aoEscolherDia={escolherDia}
              celular={celular}
            />
          </View>
          <View
            style={[
              estilos.colunaDoDetalhe,
              !celular && estilos.colunaDoDetalheNoComputador,
            ]}
          >
            {diaAberto ? (
              <Detalhe
                dados={diaAberto}
                registros={registrosDoDia}
                rotulo={rotuloDoDia(diaAberto.dia, diaDeHoje)}
                celular={celular}
                origem={origem}
              />
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}
