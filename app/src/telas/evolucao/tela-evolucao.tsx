import type { PeriodoDaEvolucao } from '@livre-arbitrio/dominio';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { FonteDeRegistros } from '../../dados/bateria-principal';
import { diaLocalDe } from '../../dados/dia-local';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { FaixaLigada } from '../../ui/faixa-ligada';
import { Icone, type NomeDoIcone } from '../../ui/icone';
import { Interruptor } from '../../ui/interruptor';
import { useEscalaDaFonte } from '../../ui/escala-da-fonte';
import { useLayoutDeCelular } from '../../ui/layout';
import { useMovimentoReduzido } from '../../ui/movimento';
import { SelecaoSegmentada } from '../../ui/selecao';
import { useTema } from '../../ui/tema';
import { TituloDaArea } from '../../ui/titulo-da-area';
import {
  espaco,
  familiaDeFonte,
  painel,
  raio,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { useRegistrosDoDiario } from '../diario/use-registros-do-diario';
import { montarEvolucao, type VisaoDaEvolucao } from './montar-evolucao';
import {
  TelaJaDesenhada,
  TextoQueMuda,
  useValorQueConta,
  type ValorQueConta,
} from './movimento-da-evolucao';
import * as textos from './textos';

// Acima disso, as estatísticas passam de duas colunas para uma (guia, p. 21:
// "com fonte ampliada, a grade pode passar a uma coluna").
export const escalaDeFonteDeUmaColuna = 1.3;

// A primeira abertura sai do meio, para a barra nunca sugerir um valor que
// cresceu do zero (tech lead, #281). As contagens saem do zero, como no protótipo.
const meioDaBarra = 50;
const semContagem = 0;

// Largura a partir da qual cada estatística divide a linha. A da palavra cabe
// "Relacionamento", a maior do catálogo, sem quebrar no meio.
const larguraDaContagem = 136;
const larguraDaPalavra = 244;

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    pagina: { flex: 1 },
    conteudo: { paddingBottom: espaco.p24 },
    // Como no cabeçalho de Meu diário: no computador, as baterias à direita do
    // título; com zoom de 200%, elas descem para a linha de baixo.
    cabecalho: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      rowGap: espaco.p8,
      paddingRight: espaco.p16,
    },
    nome: { flexGrow: 1, flexShrink: 1, minWidth: 0 },
    faixaDoCabecalho: { marginHorizontal: espaco.p16 },
    corpo: { paddingHorizontal: espaco.p16, gap: espaco.p16 },
    titulo: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.tituloDeSecao.celular,
      fontWeight: painel.pesoDoTitulo,
    },
    filtros: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: espaco.p16,
    },
    cartao: {
      gap: espaco.p8,
      padding: painel.padding,
      borderRadius: raio.grande,
      backgroundColor: paleta.painel,
    },
    linhaDoDestaque: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      columnGap: espaco.p4,
    },
    destaque: {
      flexShrink: 1,
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.tituloDeSecao.celular,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    frase: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.textoAuxiliar.celular,
      fontVariant: ['tabular-nums'],
    },
    rotuloDaBarra: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
      fontWeight: '700',
      paddingTop: espaco.p8,
    },
    barra: {
      flexDirection: 'row',
      height: 16,
      borderRadius: raio.pilula,
      overflow: 'hidden',
    },
    leve: { backgroundColor: paleta.liquidoLeve },
    pesado: { flex: 1, backgroundColor: paleta.liquidoPesado },
    percentuais: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: espaco.p8,
    },
    grade: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p8 },
    // Quando os quatro não cabem na linha, os pares vão um embaixo do outro.
    parDeContagens: {
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 2 * larguraDaContagem + espaco.p8,
    },
    parDePalavras: {
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 2 * larguraDaPalavra + espaco.p8,
    },
    item: {
      flexGrow: 1,
      flexShrink: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: espaco.p12,
      padding: espaco.p12,
      borderRadius: raio.grande,
      backgroundColor: paleta.painel,
    },
    contagem: { flexBasis: larguraDaContagem },
    palavra: { flexBasis: larguraDaPalavra },
    emUmaColuna: { flexBasis: '100%' },
    divisor: { alignSelf: 'stretch', width: 1, backgroundColor: paleta.linha },
    textoDoItem: { flex: 1, minWidth: 0 },
    rotuloDoItem: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.textoAuxiliar.celular,
    },
    // Texto só para leitor de tela (o que conta e o traço são visuais).
    soLido: {
      position: 'absolute',
      width: 1,
      height: 1,
      overflow: 'hidden',
      opacity: 0,
    },
    valorDoItem: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.tituloDeSecao.celular,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
  }),
);

// O que conta é visual; o leitor de tela lê só o valor final.
function Contado({
  visivel,
  final,
  estilo,
}: {
  visivel: string | number;
  final: string | number;
  estilo: StyleProp<TextStyle>;
}) {
  const estilos = useEstilos();
  return (
    <>
      <Text aria-hidden style={estilo}>
        {visivel}
      </Text>
      <Text style={estilos.soLido}>{final}</Text>
    </>
  );
}

// A divisa e os dois percentuais leem o mesmo valor, e o Pesado é sempre o que
// falta para 100.
function Barra({
  rotulo,
  leve,
  contado: { valor, visivel },
}: {
  rotulo: string;
  leve: number | null;
  contado: ValorQueConta;
}) {
  const estilos = useEstilos();
  const reduzido = useMovimentoReduzido();
  const larguraDoLeve = useAnimatedStyle(() => ({ width: `${valor.value}%` }));
  return (
    <View>
      <TextoQueMuda texto={rotulo} estilo={estilos.rotuloDaBarra} />
      {/* A barra é decorativa: os percentuais escritos abaixo dizem o mesmo. */}
      {leve === null ? (
        <TextoQueMuda texto={textos.semRegistros} estilo={estilos.frase} />
      ) : (
        <>
          <View aria-hidden testID="barra-do-periodo" style={estilos.barra}>
            <Animated.View
              style={[
                estilos.leve,
                larguraDoLeve,
                // Já no mesmo desenho: o estilo animado só chega no quadro seguinte.
                reduzido && { width: `${leve}%` },
              ]}
            />
            <View style={estilos.pesado} />
          </View>
          <View style={estilos.percentuais}>
            <Contado
              visivel={textos.rotuloLeve(visivel)}
              final={textos.rotuloLeve(leve)}
              estilo={estilos.frase}
            />
            <Contado
              visivel={textos.rotuloPesado(100 - visivel)}
              final={textos.rotuloPesado(100 - leve)}
              estilo={estilos.frase}
            />
          </View>
        </>
      )}
    </View>
  );
}

function CartaoDoPeriodo({
  visao,
  periodo,
}: {
  visao: VisaoDaEvolucao;
  periodo: PeriodoDaEvolucao;
}) {
  const estilos = useEstilos();
  const { atual, leveAnterior } = visao;
  // Aqui, e não na barra: o valor continua guardado quando um período vazio a
  // tira da tela.
  const contado = useValorQueConta(atual.percentual_leve, meioDaBarra);
  const contadoAnterior = useValorQueConta(leveAnterior, meioDaBarra);
  if (atual.percentual_leve === null) {
    return (
      <View style={estilos.cartao}>
        <View role="heading" aria-level={3}>
          <TextoQueMuda
            texto={textos.periodoVazio[periodo]}
            estilo={estilos.destaque}
          />
        </View>
      </View>
    );
  }
  const { comparacao } = atual;
  return (
    <View style={estilos.cartao}>
      <View role="heading" aria-level={3}>
        <View aria-hidden style={estilos.linhaDoDestaque}>
          <Text style={estilos.destaque}>
            {textos.percentual(contado.visivel)}
          </Text>
          <TextoQueMuda
            texto={textos.complementoDoDestaque[periodo]}
            estilo={estilos.destaque}
          />
        </View>
        <Text style={estilos.soLido}>
          {textos.destaque(periodo, atual.percentual_leve)}
        </Text>
      </View>
      <TextoQueMuda
        texto={
          comparacao.tipo === 'diferenca'
            ? textos.diferenca(periodo, comparacao.pontos)
            : textos.semComparacao[periodo]
        }
        estilo={estilos.frase}
      />
      <Barra
        rotulo={textos.rotuloDoPeriodoAnterior[periodo]}
        leve={leveAnterior}
        contado={contadoAnterior}
      />
      <Barra
        rotulo={textos.rotuloDoPeriodoAtual[periodo]}
        leve={atual.percentual_leve}
        contado={contado}
      />
    </View>
  );
}

function ItemDeEstatistica({
  icone,
  rotulo,
  estilo,
  children,
}: {
  icone: NomeDoIcone;
  rotulo: string;
  estilo: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const estilos = useEstilos();
  const { cores } = useTema();
  return (
    <View style={[estilos.item, estilo]}>
      <Icone nome={icone} cor={cores.texto} />
      <View aria-hidden style={estilos.divisor} />
      <View style={estilos.textoDoItem}>
        <Text style={estilos.rotuloDoItem}>{rotulo}</Text>
        {children}
      </View>
    </View>
  );
}

// null: sem valor; o traço é visual e o leitor de tela lê o texto.
function Palavra({ palavra }: { palavra: string | null }) {
  const estilos = useEstilos();
  return palavra === null ? (
    <>
      <View aria-hidden>
        <TextoQueMuda texto={textos.traco} estilo={estilos.valorDoItem} />
      </View>
      <Text style={estilos.soLido}>{textos.estatisticaSemValor}</Text>
    </>
  ) : (
    <TextoQueMuda texto={palavra} estilo={estilos.valorDoItem} />
  );
}

function Estatisticas({ visao }: { visao: VisaoDaEvolucao }) {
  const estilos = useEstilos();
  const emUmaColuna =
    useEscalaDaFonte() > escalaDeFonteDeUmaColuna && estilos.emUmaColuna;
  const { total_registros: registros, total_escolhas: escolhas } =
    visao.atual.estatisticas;
  const registrosContados = useValorQueConta(registros, semContagem);
  const escolhasContadas = useValorQueConta(escolhas, semContagem);
  const rotulos = textos.rotulosDasEstatisticas;
  const contagem = [estilos.contagem, emUmaColuna];
  const palavra = [estilos.palavra, emUmaColuna];
  return (
    <View role="region" aria-label={textos.tituloDasEstatisticas}>
      <View style={estilos.grade}>
        <View style={[estilos.grade, estilos.parDeContagens, emUmaColuna]}>
          <ItemDeEstatistica
            icone="calendario"
            rotulo={rotulos.registros}
            estilo={contagem}
          >
            <Contado
              visivel={registrosContados.visivel}
              final={registros}
              estilo={estilos.valorDoItem}
            />
          </ItemDeEstatistica>
          <ItemDeEstatistica
            icone="feito"
            rotulo={rotulos.escolhas}
            estilo={contagem}
          >
            <Contado
              visivel={escolhasContadas.visivel}
              final={escolhas}
              estilo={estilos.valorDoItem}
            />
          </ItemDeEstatistica>
        </View>
        <View style={[estilos.grade, estilos.parDePalavras, emUmaColuna]}>
          <ItemDeEstatistica
            icone="coracao"
            rotulo={rotulos.emocao}
            estilo={palavra}
          >
            <Palavra palavra={visao.emocao} />
          </ItemDeEstatistica>
          <ItemDeEstatistica
            icone="camadas"
            rotulo={rotulos.pilar}
            estilo={palavra}
          >
            <Palavra palavra={visao.pilar} />
          </ItemDeEstatistica>
        </View>
      </View>
    </View>
  );
}

type Props = { fonte?: FonteDeRegistros; hoje?: Date };

// Área Evolução (MD-04; guia, p. 13 e 21; D-08; área própria desde o
// redesenho, N2). Carregando ou falha: só o título, sem texto novo. A leitura
// traz os registros do aparelho; as contas são do domínio (R-05). No
// computador, as baterias ficam no cabeçalho, como quando era aba do diário.
export function TelaEvolucao({ fonte, hoje: dataDeHoje }: Props) {
  const estilos = useEstilos();
  const leitura = useRegistrosDoDiario(fonte);
  const celular = useLayoutDeCelular();
  const [periodo, definirPeriodo] = useState<PeriodoDaEvolucao>('semana');
  const [soEscolhas, definirSoEscolhas] = useState(false);
  const diaDeHoje = diaLocalDe(dataDeHoje ?? new Date());
  const visao = useMemo(() => {
    if (leitura.estado !== 'pronto') return null;
    try {
      return montarEvolucao(leitura.registros, periodo, soEscolhas, diaDeHoje);
    } catch {
      // Sem log nem texto do erro: pode carregar conteúdo de registro.
      return null;
    }
  }, [leitura, periodo, soEscolhas, diaDeHoje]);
  const pronta = visao !== null;
  const [desenhada, definirDesenhada] = useState(false);
  useEffect(() => definirDesenhada(pronta), [pronta]);
  return (
    <ScrollView style={estilos.pagina} contentContainerStyle={estilos.conteudo}>
      <View style={estilos.cabecalho}>
        <View style={estilos.nome}>
          <TituloDaArea titulo={textos.titulo} />
        </View>
        {celular ? null : (
          <View style={estilos.faixaDoCabecalho}>
            <FaixaLigada fonte={fonte} noCabecalho />
          </View>
        )}
      </View>
      {visao ? (
        <View style={estilos.corpo}>
          <Text role="heading" aria-level={2} style={estilos.titulo}>
            {textos.tituloDaSecao}
          </Text>
          <View style={estilos.filtros}>
            <SelecaoSegmentada
              nome={textos.nomeDoGrupoDePeriodo}
              opcoes={[
                { valor: 'semana', rotulo: textos.nomesDoPeriodo.semana },
                { valor: 'mes', rotulo: textos.nomesDoPeriodo.mes },
              ]}
              valor={periodo}
              aoMudar={definirPeriodo}
            />
            <Interruptor
              rotulo={textos.rotuloSoEscolhas}
              descricao={textos.descricaoSoEscolhas}
              ligado={soEscolhas}
              aoAlternar={definirSoEscolhas}
            />
          </View>
          <TelaJaDesenhada value={desenhada}>
            <CartaoDoPeriodo visao={visao} periodo={periodo} />
            <Estatisticas visao={visao} />
          </TelaJaDesenhada>
        </View>
      ) : null}
    </ScrollView>
  );
}
