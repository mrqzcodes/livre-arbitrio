import { ordenarEmocoes, ordenarPilares } from '@livre-arbitrio/dominio';
import { Link, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Botao } from '../../ui/botao';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Etiqueta } from '../../ui/etiqueta';
import { Icone } from '../../ui/icone';
import { estiloDeFoco, useInteracao } from '../../ui/interacao';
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
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.texto.celular,
      fontWeight: '700',
    },
    texto: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    semAnotacao: { color: paleta.textoDeApoio, fontStyle: 'italic' },
    etiquetas: { gap: espaco.p8 },
    prazo: { flexDirection: 'row', alignItems: 'center', gap: espaco.p8 },
    botoes: { flexDirection: 'row', gap: espaco.p12 },
    botao: { flex: 1 },
    link: {
      minHeight: alvoMinimo,
      justifyContent: 'center',
      borderRadius: raio.media,
    },
    textoDoLink: {
      color: paleta.acaoSecundaria,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.texto.celular,
      textDecorationLine: 'underline',
    },
  }),
);

function LinkDasOutras({ quantas }: { quantas: number }) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, eventos } = useInteracao();
  return (
    <Link href="/escolhas-e-retornos" asChild>
      <Pressable
        role="link"
        accessibilityLabel={outrasEscolhas(quantas)}
        {...eventos}
        style={[estilos.link, estiloDeFoco(cores, focado)]}
      >
        <Text style={estilos.textoDoLink}>{outrasEscolhas(quantas)}</Text>
      </Pressable>
    </Link>
  );
}

type Props = { fonte?: FonteDoPedido };

// Cartão "Como foram suas escolhas?" (ER-01; D-04; guia, p. 16): a escolha que
// aguarda há mais tempo, a partir do dia do prazo. "Responder" abre o
// formulário do retorno (ER-02); "Agora não" tira só este cartão.
export function PedidoDoRetorno({ fonte }: Props) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const roteador = useRouter();
  const { pedido, agoraNao } = usePedidoDoRetorno(fonte);
  if (!pedido) return null;
  const { dados, prazo, outras, hoje } = pedido;
  const { registro } = dados;
  const texto = (registro.texto ?? '').trim();
  const etiquetas = [
    ...ordenarPilares(dados.pilares).map((p) => ({
      chave: `p-${p.pilar}/${p.parte}`,
      rotulo: rotuloDaParte(p.pilar, p.parte),
    })),
    ...ordenarEmocoes(dados.emocoes).map((e) => ({
      chave: `e-${e.emocao}`,
      rotulo: rotuloDaEmocao(e.emocao, e.intensidade ?? undefined),
    })),
  ];
  return (
    <View style={estilos.cartao}>
      <Text role="heading" aria-level={2} style={estilos.titulo}>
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
            {etiquetas.map((e) => (
              <Etiqueta key={e.chave} rotulo={e.rotulo} />
            ))}
          </View>
          <View style={estilos.prazo}>
            <Icone nome="ampulheta" cor={cores.texto} tamanho={16} />
            <Text style={estilos.texto}>{prazoDe(prazo, hoje)}</Text>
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
            aoPressionar={() => void agoraNao(registro.id)}
          />
        </View>
      </View>
      {outras > 0 ? <LinkDasOutras quantas={outras} /> : null}
    </View>
  );
}
