import {
  ordenarEmocoes,
  ordenarPilares,
  percentuaisExibidos,
  type PercentuaisExibidos,
  type TipoRegistro,
} from '@livre-arbitrio/dominio';
import { Link } from 'expo-router';
import { memo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
} from 'react-native';
import type { RegistroCompleto } from '../../dados/repositorio';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import {
  estiloDeFoco,
  registroSobOMouse,
  useInteracao,
} from '../../ui/interacao';
import { useTema } from '../../ui/tema';
import {
  diario,
  espaco,
  estadoDeInteracao,
  familiaDeFonte,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import {
  nomeDaParte,
  rotuloDaEmocao,
  textoSemAnotacao,
} from '../registro/tela-revisar-registro';
import { emFrases, nomeDoPeso } from '../registro-aberto/formatar';
import { hrefDoRegistro } from '../registro-aberto/rotas';
import { diaNaMargem, horario } from './agrupar';

const nomesDoTipo: Record<TipoRegistro, string> = {
  vivencia: 'Vivência',
  escolha: 'Escolha',
  retorno: 'Retorno',
};

const medidas = diario.registro;

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    linha: { paddingHorizontal: espaco.p16 },
    dia: {
      position: 'absolute',
      top: medidas.respiroDoDia,
      left: espaco.p16,
      width: medidas.larguraDoDia,
      alignItems: 'center',
    },
    numeroDoDia: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: medidas.dia,
      lineHeight: medidas.dia,
      fontWeight: '600',
    },
    diaDaSemana: {
      color: paleta.textoDeApoio,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.textoAuxiliar.celular,
      lineHeight: tamanhoDeTexto.textoAuxiliar.celular,
    },
    link: {
      flexDirection: 'row',
      columnGap: medidas.entreColunas,
      // A margem do dia fica dentro da área de toque.
      paddingLeft: medidas.larguraDoDia + medidas.entreColunas,
    },
    filete: {
      width: medidas.filete,
      rowGap: medidas.vaoDoFilete,
      paddingVertical: medidas.respiroDoFilete,
    },
    trechoDoFilete: { flexBasis: 0, borderRadius: medidas.raioDoFilete },
    corpo: {
      flex: 1,
      minWidth: 0,
      rowGap: espaco.p4,
      paddingTop: medidas.respiroDeCima,
      paddingBottom: medidas.respiroDeBaixo,
      borderBottomWidth: 1,
      borderBottomColor: paleta.linha,
    },
    texto: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: medidas.texto,
      lineHeight: medidas.alturaDeLinha,
    },
    semAnotacao: {
      color: paleta.textoDeApoio,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: medidas.semAnotacao,
    },
    apoio: {
      color: paleta.textoDeApoio,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: medidas.apoio,
    },
  }),
);

/** O começo do texto, cortado entre palavras quando passa do que cabe. */
export function trechoDoRegistro(texto: string): string {
  if (texto.length <= medidas.letrasDoTrecho) return texto;
  const comeco = texto.slice(0, medidas.letrasDoTrecho + 1);
  const ultimoEspaco = comeco.search(/\s\S*$/);
  return `${(ultimoEspaco > 0 ? comeco.slice(0, ultimoEspaco) : comeco).trimEnd()}…`;
}

// O peso do registro, Leve em cima e Pesado embaixo. Só imagem: o leitor de tela
// o recebe no fim do nome do link.
function Filete({ peso }: { peso: PercentuaisExibidos | null }) {
  const estilos = useEstilos();
  const { cores } = useTema();
  return (
    <View aria-hidden testID="filete-do-peso" style={estilos.filete}>
      {peso?.leve ? (
        <View
          style={[
            estilos.trechoDoFilete,
            { flexGrow: peso.leve, backgroundColor: cores.liquidoLeve },
          ]}
        />
      ) : null}
      {peso?.pesado ? (
        <View
          style={[
            estilos.trechoDoFilete,
            { flexGrow: peso.pesado, backgroundColor: cores.liquidoPesado },
          ]}
        />
      ) : null}
    </View>
  );
}

type PropsDoLink = PressableProps & { dados: RegistroCompleto };

function CorpoDoLink({ dados, ...resto }: PropsDoLink) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, pressionado, sobre, eventos } = useInteracao();
  const { registro } = dados;
  const texto = (registro.texto ?? '').trim();
  const partes = ordenarPilares(dados.pilares).map(({ pilar, parte }) =>
    nomeDaParte(pilar, parte),
  );
  const emocoes = ordenarEmocoes(dados.emocoes).map(({ emocao }) =>
    rotuloDaEmocao(emocao),
  );
  const apoio = [partes.join(', '), emocoes.join(', ')]
    .filter(Boolean)
    .join(' · ');
  const peso = percentuaisExibidos(registro.peso_final ?? null);
  const conteudo = emFrases(
    [
      `${nomesDoTipo[registro.tipo]} · ${horario(registro.criado_em)}`,
      texto === '' ? textoSemAnotacao : texto,
      apoio,
    ].filter(Boolean),
  );
  return (
    <Pressable
      role="link"
      // O nome começa por "Tipo · hora", que só o leitor de tela recebe, segue
      // com o conteúdo visível na ordem da tela, a anotação inteira (WCAG 2.5.3),
      // e termina com o peso, que na tela é o filete.
      accessibilityLabel={peso ? `${conteudo} ${nomeDoPeso(peso)}` : conteudo}
      {...resto}
      {...eventos}
      style={[
        estilos.link,
        pressionado && { opacity: estadoDeInteracao.opacidadePressionado },
        estiloDeFoco(cores, focado),
      ]}
    >
      <Filete peso={peso} />
      <View style={estilos.corpo}>
        <Text
          numberOfLines={medidas.linhas}
          style={[
            estilos.texto,
            texto === '' && estilos.semAnotacao,
            sobre && registroSobOMouse,
          ]}
        >
          {texto === '' ? textoSemAnotacao : trechoDoRegistro(texto)}
        </Text>
        <Text style={estilos.apoio}>{apoio}</Text>
      </View>
    </Pressable>
  );
}

type Props = {
  dados: RegistroCompleto;
  origem: string;
  // Título do dia para o leitor de tela, no primeiro registro de cada dia da
  // lista. Nos outros, o dia da margem é só repetição visual.
  rotuloDoDia?: string;
};

// Um registro na lista (redesenho, V2): o dia na margem, o filete com o peso, o
// texto em serifa e, embaixo, as partes e as emoções. Só mostra: não há edição.
function RegistroNaLinhaBruto({ dados, origem, rotuloDoDia }: Props) {
  const estilos = useEstilos();
  const { numero, semana } = diaNaMargem(dados.registro.dia_local);
  return (
    <View style={estilos.linha}>
      <View
        {...(rotuloDoDia
          ? {
              accessible: true,
              role: 'heading' as const,
              'aria-level': 2,
              'aria-label': rotuloDoDia,
            }
          : { 'aria-hidden': true })}
        style={estilos.dia}
      >
        <Text style={estilos.numeroDoDia}>{numero}</Text>
        <Text style={estilos.diaDaSemana}>{semana}</Text>
      </View>
      <Link href={hrefDoRegistro({ id: dados.registro.id, origem })} asChild>
        <CorpoDoLink dados={dados} />
      </Link>
    </View>
  );
}

export const RegistroNaLinha = memo(RegistroNaLinhaBruto);
