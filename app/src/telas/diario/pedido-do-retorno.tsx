import { ordenarEmocoes, ordenarPilares } from '@livre-arbitrio/dominio';
import { Link, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
} from 'react-native';
import { Botao } from '../../ui/botao';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Etiqueta } from '../../ui/etiqueta';
import { Icone } from '../../ui/icone';
import {
  estiloDeFoco,
  semAnelDoNavegador,
  useInteracao,
} from '../../ui/interacao';
import { useTema } from '../../ui/tema';
import {
  alvoMinimo,
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import {
  rotuloDaEmocao,
  rotuloDaParte,
  textoSemAnotacao,
} from '../registro/tela-revisar-registro';
import { iconeDoRegistro } from '../registro-aberto/blocos';
import { hrefDoRetorno } from '../registro-aberto/rotas';
import {
  escolhaDe,
  outrasEscolhas,
  prazoDe,
  rotuloAgoraNao,
  rotuloResponder,
  tituloDoPedido,
} from './pedido-do-retorno-textos';
import {
  usePedidoDoRetorno,
  type FonteDoPedido,
  type Pedido,
} from './use-pedido-do-retorno';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    cartao: {
      marginHorizontal: espaco.p16,
      marginBottom: espaco.p16,
      padding: espaco.p16,
      gap: espaco.p16,
      borderRadius: raio.grande,
      backgroundColor: paleta.painel,
    },
    titulo: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.tituloDeSecao.celular,
      fontWeight: '700',
    },
    escolha: { flexDirection: 'row', gap: espaco.p12 },
    corpo: { flex: 1, minWidth: 0, gap: espaco.p8 },
    nome: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
      fontWeight: '700',
    },
    texto: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    semAnotacao: {
      color: paleta.textoDeApoio,
      fontFamily: familiaDeFonte.semSerifa,
    },
    textoDoPrazo: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    etiquetas: { gap: espaco.p8 },
    prazo: { flexDirection: 'row', alignItems: 'center', gap: espaco.p8 },
    botoes: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p12 },
    botao: { flexGrow: 1, flexBasis: 0, minWidth: alvoMinimo * 3 },
    link: {
      minHeight: alvoMinimo,
      justifyContent: 'center',
      borderRadius: raio.media,
    },
    textoDoLink: {
      color: paleta.acaoSecundaria,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
      textDecorationLine: 'underline',
    },
  }),
);

// O Link com asChild repassa o `style` do filho direto ao DOM, e o navegador
// recusa uma lista: os estilos em lista ficam neste componente filho.
function CorpoDoLinkDasOutras({
  quantas,
  ...resto
}: PressableProps & { quantas: number }) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, sobre, eventos } = useInteracao();
  return (
    <Pressable
      role="link"
      {...resto}
      {...eventos}
      style={[estilos.link, estiloDeFoco(cores, focado)]}
    >
      <Text style={[estilos.textoDoLink, sobre && { color: cores.texto }]}>
        {outrasEscolhas(quantas)}
      </Text>
    </Pressable>
  );
}

function LinkDasOutras({ quantas }: { quantas: number }) {
  return (
    <Link href="/escolhas-e-retornos" asChild>
      <CorpoDoLinkDasOutras quantas={quantas} />
    </Link>
  );
}

type Props = {
  fonte?: FonteDoPedido;
  // O cartão sumiu depois de "Agora não": quem desenha o topo leva o foco ao
  // título "Meu diário".
  aoSumirDepoisDeAgoraNao?: () => void;
};

type PropsDoCartao = {
  pedido: Pedido;
  focar: boolean;
  aoAgoraNao: () => void;
};

// Cartão "Como foram suas escolhas?" (ER-01; D-04; guia, p. 16): a escolha que
// aguarda há mais tempo, a partir do dia do prazo. "Responder" abre o
// formulário do retorno (ER-02); "Agora não" tira só este cartão.
function Cartao({ pedido, focar, aoAgoraNao }: PropsDoCartao) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const roteador = useRouter();
  const titulo = useRef<ComponentRef<typeof Text>>(null);
  // Depois de "Agora não", se outra escolha entra no lugar, o foco vai ao
  // título do cartão (o botão que tinha o foco saiu da tela).
  useEffect(() => {
    if (Platform.OS !== 'web' || !focar) return;
    (titulo.current as unknown as HTMLElement | null)?.focus({
      preventScroll: true,
    });
  }, [focar]);
  const { dados, prazo, outras, hoje } = pedido;
  const { registro } = dados;
  const texto = (registro.texto ?? '').trim();
  const etiquetas = [
    ...ordenarPilares(dados.pilares).map((marcacao) => ({
      chave: `p-${marcacao.pilar}/${marcacao.parte}`,
      rotulo: rotuloDaParte(marcacao.pilar, marcacao.parte),
    })),
    ...ordenarEmocoes(dados.emocoes).map((marcacaoDaEmocao) => ({
      chave: `e-${marcacaoDaEmocao.emocao}`,
      rotulo: rotuloDaEmocao(
        marcacaoDaEmocao.emocao,
        marcacaoDaEmocao.intensidade ?? undefined,
      ),
    })),
  ];
  return (
    <View style={estilos.cartao}>
      <Text
        ref={titulo}
        {...({ tabIndex: -1 } as object)}
        role="heading"
        aria-level={2}
        style={[estilos.titulo, semAnelDoNavegador]}
      >
        {tituloDoPedido}
      </Text>
      <View style={estilos.escolha}>
        <Icone nome={iconeDoRegistro(dados)} cor={cores.texto} tamanho={24} />
        <View style={estilos.corpo}>
          <Text style={estilos.nome}>
            {escolhaDe(registro.dia_local, hoje)}
          </Text>
          <Text style={[estilos.texto, texto === '' && estilos.semAnotacao]}>
            {texto === '' ? textoSemAnotacao : `“${texto}”`}
          </Text>
          <View style={estilos.etiquetas}>
            {etiquetas.map((etiqueta) => (
              <Etiqueta key={etiqueta.chave} rotulo={etiqueta.rotulo} />
            ))}
          </View>
          <View style={estilos.prazo}>
            <Icone nome="ampulheta" cor={cores.texto} tamanho={16} />
            <Text style={estilos.textoDoPrazo}>{prazoDe(prazo, hoje)}</Text>
          </View>
        </View>
      </View>
      <View style={estilos.botoes}>
        <View style={estilos.botao}>
          <Botao
            rotulo={rotuloResponder}
            aoPressionar={() => roteador.push(hrefDoRetorno(registro.id))}
          />
        </View>
        <View style={estilos.botao}>
          <Botao
            rotulo={rotuloAgoraNao}
            variante="secundario"
            aoPressionar={() => aoAgoraNao()}
          />
        </View>
      </View>
      {outras > 0 ? <LinkDasOutras quantas={outras} /> : null}
    </View>
  );
}

export function PedidoDoRetorno({ fonte, aoSumirDepoisDeAgoraNao }: Props) {
  const { pedido, agoraNao } = usePedidoDoRetorno(fonte);
  const [focoPara, definirFocoPara] = useState<string | null>(null);
  if (!pedido) return null;
  return (
    <Cartao
      key={pedido.dados.registro.id}
      pedido={pedido}
      focar={focoPara === pedido.dados.registro.id}
      aoAgoraNao={() => {
        void agoraNao(pedido.dados.registro.id).then((resultado) => {
          if (resultado === undefined) return;
          if (resultado === null) aoSumirDepoisDeAgoraNao?.();
          else definirFocoPara(resultado.dados.registro.id);
        });
      }}
    />
  );
}
