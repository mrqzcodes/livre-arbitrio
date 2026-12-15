import {
  mesDoCalendario,
  type DiaDoCalendario,
  type RegistroDoCalendario,
} from '@livre-arbitrio/dominio';
import { usePathname } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { FonteDeRegistros } from '../../dados/bateria-principal';
import { diaLocalDe } from '../../dados/dia-local';
import type { RegistroCompleto } from '../../dados/repositorio';
import { Bateria } from '../../ui/bateria';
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
  diaDoMes,
  diasDaSemana,
  mesDoDia,
  mesVizinho,
  rotuloDoMes,
  type MesVisivel,
} from './mes';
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
      fontFamily: familiaDeFonte.serifada,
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
    diaSelecionado: { borderColor: paleta.selecionada },
    numero: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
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
      fontFamily: familiaDeFonte.serifada,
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
      fontFamily: familiaDeFonte.serifada,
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
  const { focado, eventos } = useInteracao();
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
        estiloDeFoco(cores, focado),
        desabilitado && { opacity: estadoDeInteracao.opacidadeDesabilitado },
      ]}
    >
      <Icone nome={icone} cor={cores.texto} tamanho={24} />
    </Pressable>
  );
}

type PropsDoDia = {
  numero: number;
  dados: DiaDoCalendario;
  selecionado: boolean;
  hoje: string;
  aoSelecionar: (dia: string) => void;
};

function DiaDaGrade({
  numero,
  dados,
  selecionado,
  hoje,
  aoSelecionar,
}: PropsDoDia) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, eventos } = useInteracao();
  const { marcador, nome_acessivel: nome } = dados;
  // Datas futuras não se selecionam (decisão do Eli, 15/12/2026).
  const futuro = dados.dia > hoje;
  return (
    <Pressable
      role="button"
      aria-label={nome ?? `${diaPorExtenso(dados.dia)}`}
      aria-pressed={selecionado}
      aria-disabled={futuro}
      disabled={futuro}
      aria-current={dados.dia === hoje ? 'date' : undefined}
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

function Grade({
  mes,
  dias,
  selecionado,
  hoje,
  aoSelecionar,
  aoMudarDeMes,
}: {
  mes: MesVisivel;
  dias: DiaDoCalendario[];
  selecionado: string;
  hoje: string;
  aoSelecionar: (dia: string) => void;
  aoMudarDeMes: (passo: 1 | -1) => void;
}) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const celulas = celulasDoMes(mes);
  const semanas: (number | null)[][] = [];
  for (let i = 0; i < celulas.length; i += 7) {
    const semana = celulas.slice(i, i + 7);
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
        <Text role="heading" aria-level={3} style={estilos.mes}>
          {rotuloDoMes(mes)}
        </Text>
        <Seta
          icone="setaParaDireita"
          rotulo={textos.mesSeguinte}
          aoPressionar={() => aoMudarDeMes(1)}
          desabilitado={
            mes.ano * 12 + mes.mes >=
            mesDoDia(hoje).ano * 12 + mesDoDia(hoje).mes
          }
        />
      </View>
      <View aria-hidden style={estilos.semana}>
        {diasDaSemana.map((d, i) => (
          <View key={i} style={estilos.celula}>
            <Text style={estilos.letra}>{d.letra}</Text>
          </View>
        ))}
      </View>
      {semanas.map((semana, s) => (
        <View key={s} style={estilos.semana}>
          {semana.map((numero, i) =>
            numero === null ? (
              <View key={i} style={estilos.celula} />
            ) : (
              <DiaDaGrade
                key={i}
                numero={numero}
                dados={dias[numero - 1]!}
                selecionado={dias[numero - 1]!.dia === selecionado}
                hoje={hoje}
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
  const emMovimento = useMovimentoTemporario(
    marcador ? `${dados.dia}/${marcador.leve}/${marcador.pesado}` : null,
  );
  return (
    <View style={estilos.detalhe}>
      <Text role="heading" aria-level={3} style={estilos.tituloDoDia}>
        {rotulo}
      </Text>
      {registros.length === 0 ? (
        <Text style={estilos.vazio}>{textos.diaSemRegistros}</Text>
      ) : (
        <>
          {marcador ? (
            <View style={estilos.painel}>
              <Text role="heading" aria-level={4} style={estilos.secao}>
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
                <Text role="heading" aria-level={4} style={estilos.secao}>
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
          {registros.map((r) => (
            <RegistroNaLinha
              key={r.registro.id}
              dados={r}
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
  return registros.flatMap(({ registro: r, pilares, emocoes }) =>
    typeof r.peso_final === 'number'
      ? [
          {
            dia_local: r.dia_local,
            peso_final: r.peso_final,
            criado_em: r.criado_em,
            pilares,
            emocoes: emocoes.map((e) => ({
              emocao: e.emocao,
              intensidade: e.intensidade ?? undefined,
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
export function TelaCalendario({ fonte, hoje: agora }: Props) {
  const estilos = useEstilos();
  const celular = useLayoutDeCelular();
  const leitura = useRegistrosDoDiario(fonte);
  const origem = lerOrigem(usePathname());
  const comAviso = useAvisoDeApagado() !== null;
  const hoje = diaLocalDe(agora ?? new Date());
  const [mes, definirMes] = useState<MesVisivel>(() => mesDoDia(hoje));
  const [selecionado, definirSelecionado] = useState(hoje);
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
  const doDiaSelecionado = useMemo(
    () =>
      registros
        .filter((r) => r.registro.dia_local === selecionado)
        .sort(
          (a, b) =>
            b.registro.criado_em.localeCompare(a.registro.criado_em) ||
            b.registro.id.localeCompare(a.registro.id),
        ),
    [registros, selecionado],
  );
  const mudarDeMes = (passo: 1 | -1) => {
    const novo = mesVizinho(mes, passo);
    definirMes(novo);
    const doHoje = mesDoDia(hoje);
    definirSelecionado(
      doHoje.ano === novo.ano && doHoje.mes === novo.mes
        ? hoje
        : diaDoMes(novo, 1),
    );
  };
  const doDia = dias.find((d) => d.dia === selecionado) ?? dias[0]!;
  return (
    <View>
      <CabecalhoDoDiario fonte={fonte} hoje={agora} focarTitulo={comAviso} />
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
              selecionado={doDia.dia}
              hoje={hoje}
              aoSelecionar={definirSelecionado}
              aoMudarDeMes={mudarDeMes}
            />
          </View>
          <View
            style={[
              estilos.colunaDoDetalhe,
              !celular && estilos.colunaDoDetalheNoComputador,
            ]}
          >
            <Detalhe
              dados={doDia}
              registros={doDiaSelecionado}
              rotulo={rotuloDoDia(doDia.dia, hoje)}
              celular={celular}
              origem={origem}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}
