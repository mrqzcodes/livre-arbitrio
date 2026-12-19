import {
  ordenarEmocoes,
  ordenarPilares,
  pilarDoIcone,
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
import { Etiqueta } from '../../ui/etiqueta';
import { Icone } from '../../ui/icone';
import {
  estiloDeFoco,
  registroSobOMouse,
  useInteracao,
} from '../../ui/interacao';
import { iconeDoPilar } from '../../ui/seletor-de-pilar-e-parte';
import { useTema } from '../../ui/tema';
import {
  espaco,
  familiaDeFonte,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import {
  rotuloDaEmocao,
  rotuloDaParte,
  textoSemAnotacao,
} from '../registro/tela-revisar-registro';
import { hrefDoRegistro } from '../registro-aberto/rotas';
import { horario } from './agrupar';

export const linhasDaAnotacao = 3;

const nomesDoTipo: Record<TipoRegistro, string> = {
  vivencia: 'Vivência',
  escolha: 'Escolha',
  retorno: 'Retorno',
};

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    linha: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: espaco.p12,
      paddingVertical: espaco.p12,
      paddingHorizontal: espaco.p4,
      borderBottomWidth: 1,
      borderBottomColor: paleta.linha,
    },
    divisoria: {
      alignSelf: 'stretch',
      width: 1,
      backgroundColor: paleta.linha,
    },
    corpo: { flex: 1, minWidth: 0, gap: espaco.p8 },
    corpoNoComputador: { flexDirection: 'row', alignItems: 'center' },
    texto: { flex: 1, minWidth: 0, gap: espaco.p4 },
    descricao: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.texto.celular,
      fontWeight: '700',
    },
    descricaoNoComputador: { fontSize: tamanhoDeTexto.texto.computador },
    semAnotacao: {
      color: paleta.textoDeApoio,
      fontFamily: familiaDeFonte.semSerifa,
      fontWeight: '400',
    },
    meta: {
      color: paleta.textoDeApoio,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.textoAuxiliar.celular,
    },
    metaNoComputador: { fontSize: tamanhoDeTexto.textoAuxiliar.computador },
    etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p8 },
    etiquetasNoComputador: { flexShrink: 1, justifyContent: 'flex-end' },
  }),
);

type PropsDoCorpo = PressableProps & {
  dados: RegistroCompleto;
  celular: boolean;
};
type Props = { dados: RegistroCompleto; celular: boolean; origem: string };

// Uma linha da linha do tempo (guia, p. 11 e 19): ícone do primeiro pilar, a
// anotação, horário e tipo, e as etiquetas (partes e emoções), com a seta que
// abre o registro (MD-02). Só mostra: não há edição. A descrição da IA é da 1b; aqui a descrição é a anotação.
function CorpoDaLinha({ dados, celular, ...resto }: PropsDoCorpo) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, sobre, eventos } = useInteracao();
  const { registro, pilares, emocoes } = dados;
  const texto = (registro.texto ?? '').trim();
  const pilar = pilarDoIcone(pilares);
  const etiquetas = [
    ...ordenarPilares(pilares).map((marcacao) => ({
      chave: `p-${marcacao.pilar}/${marcacao.parte}`,
      rotulo: rotuloDaParte(marcacao.pilar, marcacao.parte),
    })),
    ...ordenarEmocoes(emocoes).map((marcacaoDaEmocao) => ({
      chave: `e-${marcacaoDaEmocao.emocao}`,
      rotulo: rotuloDaEmocao(marcacaoDaEmocao.emocao),
    })),
  ];
  return (
    <Pressable
      role="link"
      // O nome começa por "Tipo · hora", como o cartão ligado, e segue com a
      // anotação inteira (ou a frase de sem anotação).
      accessibilityLabel={`${nomesDoTipo[registro.tipo]} · ${horario(registro.criado_em)}. ${texto === '' ? textoSemAnotacao : texto}`}
      {...resto}
      {...eventos}
      style={[estilos.linha, estiloDeFoco(cores, focado)]}
    >
      <Icone
        nome={(pilar && iconeDoPilar[pilar]) || 'pilares'}
        cor={cores.texto}
        tamanho={24}
      />
      <View aria-hidden style={estilos.divisoria} />
      <View style={[estilos.corpo, !celular && estilos.corpoNoComputador]}>
        <View style={estilos.texto}>
          <Text
            // Corte em 3 linhas com reticências (decisão do Eli, #30). O texto
            // inteiro continua no DOM/na árvore: o leitor de tela lê tudo.
            numberOfLines={linhasDaAnotacao}
            style={[
              estilos.descricao,
              !celular && estilos.descricaoNoComputador,
              texto === '' && estilos.semAnotacao,
              sobre && registroSobOMouse,
            ]}
          >
            {texto === '' ? textoSemAnotacao : texto}
          </Text>
          <Text style={[estilos.meta, !celular && estilos.metaNoComputador]}>
            {`${horario(registro.criado_em)} · ${nomesDoTipo[registro.tipo]}`}
          </Text>
        </View>
        <View
          style={[estilos.etiquetas, !celular && estilos.etiquetasNoComputador]}
        >
          {etiquetas.map((etiqueta) => (
            <Etiqueta key={etiqueta.chave} rotulo={etiqueta.rotulo} />
          ))}
        </View>
      </View>
      <Icone nome="setaParaDireita" cor={cores.texto} tamanho={20} />
    </Pressable>
  );
}

function RegistroNaLinhaBruto({ dados, celular, origem }: Props) {
  return (
    <Link href={hrefDoRegistro({ id: dados.registro.id, origem })} asChild>
      <CorpoDaLinha dados={dados} celular={celular} />
    </Link>
  );
}

export const RegistroNaLinha = memo(RegistroNaLinhaBruto);
