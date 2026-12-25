import { Link, type Href } from 'expo-router';
import { pilarDoIcone, percentuaisExibidos } from '@livre-arbitrio/dominio';
import { useEffect, useRef, type ComponentRef } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
} from 'react-native';
import type { RegistroCompleto } from '../../dados/repositorio';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Icone, type NomeDoIcone } from '../../ui/icone';
import {
  estiloDeFoco,
  registroSobOMouse,
  semAnelDoNavegador,
  useInteracao,
} from '../../ui/interacao';
import { useLayoutDeCelular } from '../../ui/layout';
import { iconeDoPilar } from '../../ui/seletor-de-pilar-e-parte';
import { useTema } from '../../ui/tema';
import {
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { textoSemAnotacao } from '../registro/tela-revisar-registro';
import { nomeDoPeso, tipoDiaEHora } from './formatar';

// Peças do registro aberto e da confirmação (D-03). Só mostram: nenhuma delas
// edita nada.

const alturaDaBarra = 14;
const alturaDoCartaoLigado = 56;

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    titulo: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.tituloDaPagina.celular,
      fontWeight: '700',
    },
    tituloNoComputador: { fontSize: tamanhoDeTexto.tituloDaPagina.computador },
    secao: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.tituloDeSecao.celular,
      fontWeight: '700',
    },
    texto: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    textoNoComputador: { fontSize: tamanhoDeTexto.texto.computador },
    apoio: { color: paleta.textoDeApoio },
    anotacao: { fontFamily: familiaDeFonte.serifada },
    caixa: {
      minHeight: 48,
      padding: espaco.p12,
      borderRadius: raio.media,
      borderWidth: 1,
      borderColor: paleta.bordaDoCampo,
      backgroundColor: paleta.fundoDoCampo,
    },
    linha: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: espaco.p12,
      padding: espaco.p12,
      borderRadius: raio.media,
      backgroundColor: paleta.painel,
    },
    divisoria: {
      alignSelf: 'stretch',
      width: 1,
      backgroundColor: paleta.linha,
    },
    textosDaLinha: { flex: 1, minWidth: 0 },
    cartao: {
      minHeight: alturaDoCartaoLigado,
      flexDirection: 'row',
      alignItems: 'center',
      gap: espaco.p12,
      padding: espaco.p12,
      borderRadius: raio.media,
      backgroundColor: paleta.painel,
    },
    corpoDoCartao: { flex: 1, minWidth: 0, gap: espaco.p4 },
    nomeDoCartao: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
      fontWeight: '700',
    },
    barra: {
      flexDirection: 'row',
      height: alturaDaBarra,
      borderRadius: raio.pilula,
      overflow: 'hidden',
    },
    numeros: { flexDirection: 'row', justifyContent: 'space-between' },
    grupo: { gap: espaco.p8 },
  }),
);

// Dá nome à região do registro ao lado da lista, e recebe o foco que se perde.
export const idDoTituloAoLado = 'titulo-do-registro-ao-lado';

type PropsDoTitulo = { texto: string };
type PropsDoTituloDeSecao = PropsDoTitulo & { nivel?: 2 | 3 };
type PropsDoTituloDaPagina = PropsDoTitulo & {
  // Ao lado da lista, a página já tem o título dela: este é de nível 2, no tamanho
  // do D-03, e não toma o foco ao abrir.
  aoLado?: boolean;
  // Quando passa a ter valor, leva o foco ao título de novo (a tela voltou do
  // histórico com um aviso).
  refocar?: string | null;
};

// Título da página (nível 1). Recebe o foco ao abrir (web): o leitor de tela
// anuncia a página nova e quem usa teclado começa por ela.
export function TituloDaPagina({
  texto,
  aoLado = false,
  refocar,
}: PropsDoTituloDaPagina) {
  const estilos = useEstilos();
  const celular = useLayoutDeCelular();
  const ref = useRef<ComponentRef<typeof Text>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || aoLado) return;
    (ref.current as unknown as HTMLElement | null)?.focus();
    // Só no primeiro desenho; `refocar` tem o seu efeito.
  }, [aoLado]);
  useEffect(() => {
    if (Platform.OS !== 'web' || !refocar) return;
    (ref.current as unknown as HTMLElement | null)?.focus();
  }, [refocar]);
  return (
    <Text
      ref={ref}
      nativeID={aoLado ? idDoTituloAoLado : undefined}
      {...({ tabIndex: -1 } as object)}
      role="heading"
      aria-level={aoLado ? 2 : 1}
      style={[
        estilos.titulo,
        !celular && !aoLado && estilos.tituloNoComputador,
        // O título não é controle: sem contorno no foco por código.
        semAnelDoNavegador,
      ]}
    >
      {texto}
    </Text>
  );
}

export function TituloDeSecao({ texto, nivel = 2 }: PropsDoTituloDeSecao) {
  const estilos = useEstilos();
  return (
    <Text role="heading" aria-level={nivel} style={estilos.secao}>
      {texto}
    </Text>
  );
}

export function Texto({ texto }: PropsDoTitulo) {
  const estilos = useEstilos();
  const celular = useLayoutDeCelular();
  return (
    <Text style={[estilos.texto, !celular && estilos.textoNoComputador]}>
      {texto}
    </Text>
  );
}

export function TextoDeApoio({ texto }: PropsDoTitulo) {
  const estilos = useEstilos();
  return <Text style={[estilos.texto, estilos.apoio]}>{texto}</Text>;
}

export function iconeDoRegistro({ pilares }: RegistroCompleto): NomeDoIcone {
  const pilar = pilarDoIcone(pilares);
  return (pilar && iconeDoPilar[pilar]) || 'pilares';
}

// A anotação, na caixa com borda; sem texto, a frase na fonte da interface (V4).
export function CaixaDaAnotacao({
  texto,
}: {
  texto: string | null | undefined;
}) {
  const estilos = useEstilos();
  const celular = useLayoutDeCelular();
  const anotacao = (texto ?? '').trim();
  return (
    <View style={estilos.caixa}>
      {anotacao === '' ? (
        <TextoDeApoio texto={textoSemAnotacao} />
      ) : (
        <Text
          style={[
            estilos.texto,
            estilos.anotacao,
            !celular && estilos.textoNoComputador,
          ]}
        >
          {texto}
        </Text>
      )}
    </View>
  );
}

// Linha de informação no painel: ícone, traço e um ou mais textos, um por linha.
export function LinhaDeInformacao({
  icone,
  textos,
}: {
  icone: NomeDoIcone;
  textos: string[];
}) {
  const estilos = useEstilos();
  const { cores } = useTema();
  return (
    <View style={estilos.linha}>
      <Icone nome={icone} cor={cores.texto} tamanho={24} />
      <View aria-hidden style={estilos.divisoria} />
      <View style={estilos.textosDaLinha}>
        {textos.map((texto) => (
          <Text key={texto} style={estilos.texto}>
            {texto}
          </Text>
        ))}
      </View>
    </View>
  );
}

// Barra de Leve e Pesado (D-03). O nome acessível traz os dois valores; os
// números embaixo ficam ocultos do leitor de tela para não repetir. O peso vem
// pronto do repositório: aqui só se arredonda para mostrar, pelo domínio.
export function PesoDoRegistro({
  pesoFinal,
  nivelDoTitulo,
}: {
  pesoFinal: number | null | undefined;
  nivelDoTitulo?: 2 | 3;
}) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const peso = percentuaisExibidos(pesoFinal ?? null);
  if (!peso) return null;
  return (
    <View style={estilos.grupo}>
      <TituloDeSecao texto="Peso deste registro" nivel={nivelDoTitulo} />
      <View
        accessible
        role="img"
        aria-label={nomeDoPeso(peso)}
        style={estilos.barra}
      >
        <View style={{ flex: peso.leve, backgroundColor: cores.liquidoLeve }} />
        <View
          style={{ flex: peso.pesado, backgroundColor: cores.liquidoPesado }}
        />
      </View>
      <View aria-hidden style={estilos.numeros}>
        <Text style={estilos.texto}>{`Leve ${peso.leve}%`}</Text>
        <Text style={estilos.texto}>{`Pesado ${peso.pesado}%`}</Text>
      </View>
      <Text style={estilos.texto}>O peso considera apenas as emoções.</Text>
    </View>
  );
}

type PropsDoResumo = {
  dados: RegistroCompleto;
  linhas: number;
  // No cartão ligado, o nome acessível junta ligação, tipo, dia e trecho.
  nomeAcessivel?: string;
} & Omit<PressableProps, 'style' | 'children'>;

// Painel com ícone, traço, "Tipo · dia, hora" em negrito e o texto. Serve ao
// cartão ligado (link, com a seta) e ao resumo da confirmação (sem seta).
function CorpoDoResumo({
  dados,
  linhas,
  nomeAcessivel,
  comoLink,
  ...resto
}: PropsDoResumo & { comoLink: boolean }) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, sobre, eventos } = useInteracao();
  const texto = (dados.registro.texto ?? '').trim();
  const conteudo = (
    <>
      <Icone nome={iconeDoRegistro(dados)} cor={cores.texto} tamanho={24} />
      <View aria-hidden style={estilos.divisoria} />
      <View style={estilos.corpoDoCartao}>
        <Text style={estilos.nomeDoCartao}>{tipoDiaEHora(dados.registro)}</Text>
        <Text
          numberOfLines={linhas}
          style={[
            estilos.texto,
            texto === '' ? estilos.apoio : estilos.anotacao,
            sobre && comoLink && registroSobOMouse,
          ]}
        >
          {texto === '' ? textoSemAnotacao : texto}
        </Text>
      </View>
      {comoLink ? (
        <Icone nome="setaParaDireita" cor={cores.texto} tamanho={20} />
      ) : null}
    </>
  );
  if (!comoLink) return <View style={estilos.cartao}>{conteudo}</View>;
  return (
    <Pressable
      role="link"
      accessibilityLabel={nomeAcessivel}
      {...resto}
      {...eventos}
      style={[estilos.cartao, estiloDeFoco(cores, focado)]}
    >
      {conteudo}
    </Pressable>
  );
}

// Cartão ligado: link de 56 px ou mais para o outro registro. `push`: sem ele, o
// registro novo ficaria no lugar deste no histórico, e "voltar" pularia este.
export function CartaoLigado({
  dados,
  href,
  papel,
}: {
  dados: RegistroCompleto;
  href: Href;
  papel: string;
}) {
  const { registro } = dados;
  const trecho = (registro.texto ?? '').trim() || textoSemAnotacao;
  return (
    <Link href={href} push asChild>
      <CorpoDoResumo
        comoLink
        dados={dados}
        linhas={2}
        nomeAcessivel={`${papel}: ${tipoDiaEHora(registro)}. ${trecho}`}
      />
    </Link>
  );
}

export function ResumoDoRegistro({ dados }: { dados: RegistroCompleto }) {
  return <CorpoDoResumo comoLink={false} dados={dados} linhas={3} />;
}
