import type { PeriodoDaEvolucao } from '@livre-arbitrio/dominio';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { FonteDeRegistros } from '../../dados/bateria-principal';
import { diaLocalDe } from '../../dados/dia-local';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { FaixaLigada } from '../../ui/faixa-ligada';
import { Icone, type NomeDoIcone } from '../../ui/icone';
import { Interruptor } from '../../ui/interruptor';
import { useEscalaDaFonte } from '../../ui/escala-da-fonte';
import { useLayoutDeCelular } from '../../ui/layout';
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
import * as textos from './textos';

// Acima disso, as estatísticas passam de duas colunas para uma (guia, p. 21:
// "com fonte ampliada, a grade pode passar a uma coluna").
export const escalaDeFonteDeUmaColuna = 1.3;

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
    destaque: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.tituloDeSecao.celular,
      fontWeight: '700',
    },
    frase: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.textoAuxiliar.celular,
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
    barraVazia: {
      height: 16,
      borderRadius: raio.pilula,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: paleta.textoDeApoio,
    },
    leve: { backgroundColor: paleta.liquidoLeve },
    pesado: { backgroundColor: paleta.liquidoPesado },
    percentuais: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: espaco.p8,
    },
    grade: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p8 },
    item: {
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 136,
      flexDirection: 'row',
      alignItems: 'center',
      gap: espaco.p12,
      padding: espaco.p12,
      borderRadius: raio.grande,
      backgroundColor: paleta.painel,
    },
    itemEmUmaColuna: { flexBasis: '100%' },
    divisor: { alignSelf: 'stretch', width: 1, backgroundColor: paleta.linha },
    textoDoItem: { flex: 1, minWidth: 0 },
    rotuloDoItem: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.textoAuxiliar.celular,
    },
    // Texto só para leitor de tela (o traço é visual).
    semValorLido: {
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
    },
  }),
);

function Barra({ rotulo, leve }: { rotulo: string; leve: number | null }) {
  const estilos = useEstilos();
  return (
    <View>
      <Text style={estilos.rotuloDaBarra}>{rotulo}</Text>
      {/* A barra é decorativa: os percentuais escritos abaixo dizem o mesmo. */}
      {leve === null ? (
        <>
          <View aria-hidden style={estilos.barraVazia} />
          <Text style={[estilos.frase, { paddingTop: espaco.p8 }]}>
            {textos.semRegistros}
          </Text>
        </>
      ) : (
        <>
          <View aria-hidden style={estilos.barra}>
            <View style={[estilos.leve, { width: `${leve}%` }]} />
            <View style={[estilos.pesado, { width: `${100 - leve}%` }]} />
          </View>
          <View style={estilos.percentuais}>
            <Text style={estilos.frase}>{textos.rotuloLeve(leve)}</Text>
            <Text style={estilos.frase}>{textos.rotuloPesado(100 - leve)}</Text>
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
  if (atual.percentual_leve === null) {
    return (
      <View style={estilos.cartao}>
        <Text role="heading" aria-level={3} style={estilos.destaque}>
          {textos.periodoVazio[periodo]}
        </Text>
      </View>
    );
  }
  const { comparacao } = atual;
  return (
    <View style={estilos.cartao}>
      <Text role="heading" aria-level={3} style={estilos.destaque}>
        {textos.destaque(periodo, atual.percentual_leve)}
      </Text>
      <Text style={estilos.frase}>
        {comparacao.tipo === 'diferenca'
          ? textos.diferenca(periodo, comparacao.pontos)
          : textos.semComparacao[periodo]}
      </Text>
      <Barra
        rotulo={textos.rotuloDoPeriodoAnterior[periodo]}
        leve={leveAnterior}
      />
      <Barra
        rotulo={textos.rotuloDoPeriodoAtual[periodo]}
        leve={atual.percentual_leve}
      />
    </View>
  );
}

function ItemDeEstatistica({
  icone,
  rotulo,
  valor,
  umaColuna,
}: {
  icone: NomeDoIcone;
  rotulo: string;
  // null: sem valor; o traço é visual e o leitor de tela lê o texto.
  valor: string | number | null;
  umaColuna: boolean;
}) {
  const estilos = useEstilos();
  const { cores } = useTema();
  return (
    <View style={[estilos.item, umaColuna && estilos.itemEmUmaColuna]}>
      <Icone nome={icone} cor={cores.texto} />
      <View aria-hidden style={estilos.divisor} />
      <View style={estilos.textoDoItem}>
        <Text style={estilos.rotuloDoItem}>{rotulo}</Text>
        {valor === null ? (
          <>
            <Text aria-hidden style={estilos.valorDoItem}>
              {textos.traco}
            </Text>
            <Text style={estilos.semValorLido}>
              {textos.estatisticaSemValor}
            </Text>
          </>
        ) : (
          <Text style={estilos.valorDoItem}>{valor}</Text>
        )}
      </View>
    </View>
  );
}

function Estatisticas({ visao }: { visao: VisaoDaEvolucao }) {
  const estilos = useEstilos();
  const umaColuna = useEscalaDaFonte() > escalaDeFonteDeUmaColuna;
  const { total_registros: registros, total_escolhas: escolhas } =
    visao.atual.estatisticas;
  const rotulos = textos.rotulosDasEstatisticas;
  return (
    <View role="region" aria-label={textos.tituloDasEstatisticas}>
      <View style={estilos.grade}>
        <ItemDeEstatistica
          icone="calendario"
          rotulo={rotulos.registros}
          valor={registros}
          umaColuna={umaColuna}
        />
        <ItemDeEstatistica
          icone="feito"
          rotulo={rotulos.escolhas}
          valor={escolhas}
          umaColuna={umaColuna}
        />
        <ItemDeEstatistica
          icone="coracao"
          rotulo={rotulos.emocao}
          valor={visao.emocao}
          umaColuna={umaColuna}
        />
        <ItemDeEstatistica
          icone="camadas"
          rotulo={rotulos.pilar}
          valor={visao.pilar}
          umaColuna={umaColuna}
        />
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
          <CartaoDoPeriodo visao={visao} periodo={periodo} />
          <Estatisticas visao={visao} />
        </View>
      ) : null}
    </ScrollView>
  );
}
