import {
  ordenarEmocoes,
  ordenarPilares,
  percentuaisExibidos,
  type PercentuaisExibidos,
  type TipoRegistro,
} from '@livre-arbitrio/dominio';
import { Link } from 'expo-router';
import { memo, useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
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
  type Cores,
} from '../../ui/tokens';
import {
  nomeDaParte,
  rotuloDaEmocao,
  textoSemAnotacao,
} from '../registro/tela-revisar-registro';
import { TituloDeSecao } from '../registro-aberto/blocos';
import { emFrases, nomeDoPeso } from '../registro-aberto/formatar';
import { hrefDoRegistro } from '../registro-aberto/rotas';
import { horario } from './agrupar';
import { AbreEspaco, MarcaDoNovo } from './registro-que-chega';

const nomesDoTipo: Record<TipoRegistro, string> = {
  vivencia: 'Vivência',
  escolha: 'Escolha',
  retorno: 'Retorno',
};

const medidas = diario.registro;

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    linha: { paddingHorizontal: espaco.p16 },
    dia: { paddingTop: espaco.p16, paddingBottom: espaco.p8 },
    link: { flexDirection: 'row', columnGap: medidas.entreColunas },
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
    // Atrás do texto do registro que está aberto ao lado (protótipo, C1).
    fundoDoAtual: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: -diario.ladoALado.folgaDoAtual,
      backgroundColor: paleta.painel,
      pointerEvents: 'none',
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
export function trechoDoRegistro(
  texto: string,
  letras: number = medidas.letrasDoTrecho,
): string {
  if (texto.length <= letras) return texto;
  const comeco = texto.slice(0, letras + 1);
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

// Nos 100%, a cor do filete não pode ser a única pista de qual lado é. O espaço
// inseparável mantém "100%" e o lado na mesma linha em tela estreita (VF-24).
function umLadoSo(peso: PercentuaisExibidos | null): string {
  if (peso?.leve === 100) return '100%\u00a0Leve';
  return peso?.pesado === 100 ? '100%\u00a0Pesado' : '';
}

// O endereço já é o deste registro: navegar de novo só regravaria o histórico (BUG-02).
// Com uma tecla modificadora o link é do navegador, que abre outra aba ou janela.
function ficarNoEndereco(
  evento: GestureResponderEvent & {
    metaKey?: boolean;
    ctrlKey?: boolean;
    shiftKey?: boolean;
  },
) {
  if (!evento.metaKey && !evento.ctrlKey && !evento.shiftKey)
    evento.preventDefault();
}

type PropsDoLink = PressableProps & {
  dados: RegistroCompleto;
  ligacao?: string;
  marcado: boolean;
  atual: boolean;
  noEndereco: boolean;
  letrasDoTrecho?: number;
};

function CorpoDoLink({
  dados,
  ligacao,
  marcado,
  atual,
  noEndereco,
  letrasDoTrecho,
  onPress: navegar,
  ...resto
}: PropsDoLink) {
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
  const peso = percentuaisExibidos(registro.peso_final ?? null);
  const apoio = [partes.join(', '), emocoes.join(', '), umLadoSo(peso)]
    .filter(Boolean)
    .join(' · ');
  const conteudo = emFrases(
    [
      `${ligacao ?? nomesDoTipo[registro.tipo]} · ${horario(registro.criado_em)}`,
      texto === '' ? textoSemAnotacao : texto,
      apoio,
    ].filter(Boolean),
  );
  return (
    <Pressable
      role="link"
      // O nome começa por "Tipo · hora", que só o leitor de tela recebe, segue
      // com o conteúdo visível na ordem da tela, a anotação inteira (WCAG 2.5.3),
      // e termina com o peso, que na tela é o filete. Na ligação do retorno o
      // tipo já está escrito: ela entra no lugar dele.
      accessibilityLabel={peso ? `${conteudo} ${nomeDoPeso(peso)}` : conteudo}
      aria-current={atual || undefined}
      {...resto}
      onPress={noEndereco ? ficarNoEndereco : navegar}
      {...eventos}
      style={[
        estilos.link,
        pressionado && { opacity: estadoDeInteracao.opacidadePressionado },
        estiloDeFoco(cores, focado),
      ]}
    >
      <Filete peso={peso} />
      <View style={estilos.corpo}>
        {atual ? <View aria-hidden style={estilos.fundoDoAtual} /> : null}
        {marcado ? <MarcaDoNovo /> : null}
        {ligacao ? <Text style={estilos.apoio}>{ligacao}</Text> : null}
        <Text
          numberOfLines={medidas.linhas}
          style={[
            estilos.texto,
            texto === '' && estilos.semAnotacao,
            sobre && registroSobOMouse,
          ]}
        >
          {texto === ''
            ? textoSemAnotacao
            : trechoDoRegistro(texto, letrasDoTrecho)}
        </Text>
        <Text style={estilos.apoio}>{apoio}</Text>
      </View>
    </Pressable>
  );
}

// O registro recém-guardado abre espaço na lista: num dia que já estava nela, ou com
// o título do dia, quando é o primeiro.
export type Chegada = 'no-dia' | 'com-o-dia';

type Props = {
  dados: RegistroCompleto;
  origem: string;
  // Título do dia, no primeiro registro de cada dia da Lista. O dia do
  // Calendário já tem o dele.
  rotuloDoDia?: string;
  // "Retorno da escolha de 22 de novembro", quando a escolha está no aparelho.
  ligacao?: string;
  // Lida só quando a linha nasce.
  chegada?: Chegada;
  // Avisa que a linha nasceu com a chegada, para ela não se repetir se a linha sair da
  // página e voltar.
  aoChegar?: (id: string) => void;
  // O registro que está aberto ao lado da lista.
  atual?: boolean;
  // O endereço da página já é o deste registro. Sem escolha, o primeiro da lista está
  // aberto ao lado, mas o endereço ainda é o da lista.
  noEndereco?: boolean;
  // Quantas letras do texto cabem, quando a coluna é mais estreita que a da Lista.
  letrasDoTrecho?: number;
};

// Um registro na lista (redesenho, V2, com as decisões de 24/12/2026): o filete
// com o peso, a ligação do retorno, o texto em serifa e, embaixo, as partes e as
// emoções. Só mostra: não há edição.
function RegistroNaLinhaBruto({
  dados,
  origem,
  rotuloDoDia,
  ligacao,
  chegada,
  aoChegar,
  atual = false,
  noEndereco = false,
  letrasDoTrecho,
}: Props) {
  const estilos = useEstilos();
  const [chega] = useState(chegada);
  const { id } = dados.registro;
  useEffect(() => {
    if (chega) aoChegar?.(id);
  }, [chega, aoChegar, id]);
  const titulo = rotuloDoDia ? (
    <View style={estilos.dia}>
      <TituloDeSecao texto={rotuloDoDia} />
    </View>
  ) : null;
  // `push`: ao lado da lista, cada registro escolhido é um passo do histórico.
  const link = (
    <Link href={hrefDoRegistro({ id, origem })} push asChild>
      <CorpoDoLink
        dados={dados}
        ligacao={ligacao}
        marcado={!!chega}
        atual={atual}
        noEndereco={noEndereco}
        letrasDoTrecho={letrasDoTrecho}
      />
    </Link>
  );
  return (
    <View style={estilos.linha}>
      {chega === 'com-o-dia' ? null : titulo}
      {chega ? (
        <AbreEspaco>
          {chega === 'com-o-dia' ? titulo : null}
          {link}
        </AbreEspaco>
      ) : (
        link
      )}
    </View>
  );
}

export const RegistroNaLinha = memo(RegistroNaLinhaBruto);
