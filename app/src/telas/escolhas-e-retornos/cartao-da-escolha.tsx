import type { SituacaoDaEscolha } from '@livre-arbitrio/dominio';
import { Link, useRouter } from 'expo-router';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
} from 'react-native';
import type { Registro, RegistroCompleto } from '../../dados/repositorio';
import { Botao } from '../../ui/botao';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Icone, type NomeDoIcone } from '../../ui/icone';
import {
  estiloDeFoco,
  registroSobOMouse,
  useInteracao,
} from '../../ui/interacao';
import { useTema } from '../../ui/tema';
import {
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { textoSemAnotacao } from '../registro/tela-revisar-registro';
import { iconeDoRegistro } from '../registro-aberto/blocos';
import { tipoDiaEHora } from '../registro-aberto/formatar';
import { hrefDoRegistro, hrefDoRetorno } from '../registro-aberto/rotas';
import { prazoAte, retornoEm } from '../registro-aberto/textos-do-pedido';
import { situacaoSemRetorno } from './textos';

const alturaDoCartao = 56;

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    painel: { borderRadius: raio.media, backgroundColor: paleta.painel },
    link: {
      minHeight: alturaDoCartao,
      flexDirection: 'row',
      alignItems: 'center',
      gap: espaco.p12,
      padding: espaco.p12,
      borderRadius: raio.media,
    },
    divisoria: {
      alignSelf: 'stretch',
      width: 1,
      backgroundColor: paleta.linha,
    },
    corpo: { flex: 1, minWidth: 0, gap: espaco.p4 },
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
    situacao: { flexDirection: 'row', alignItems: 'center', gap: espaco.p8 },
    textoDaSituacao: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    acao: {
      paddingHorizontal: espaco.p12,
      paddingBottom: espaco.p12,
    },
  }),
);

type Situacao = { icone: NomeDoIcone; texto: string };

function situacaoDaLinha(
  situacao: SituacaoDaEscolha,
  prazo: string | undefined,
  hoje: string,
): Situacao | undefined {
  if (situacao === 'aguardando' && prazo)
    return { icone: 'ampulheta', texto: prazoAte(prazo, hoje) };
  if (situacao === 'antes_do_prazo' && prazo)
    return { icone: 'calendario', texto: retornoEm(prazo, hoje) };
  if (situacao === 'sem_retorno')
    return { icone: 'semRetorno', texto: situacaoSemRetorno };
  return undefined;
}

/**
 * Nome do link na ordem da tela, com a pontuação do sistema (VF-21): o texto
 * da pessoa não precisa terminar em ponto para o leitor de tela fazer pausa.
 * O trecho que já termina em pontuação não ganha outro ponto.
 */
export function nomeDoLink(
  registro: Registro,
  linha: { texto: string } | undefined,
): string {
  const texto = (registro.texto ?? '').trim();
  const partes = [
    tipoDiaEHora(registro),
    texto === '' ? textoSemAnotacao : texto,
  ];
  if (linha) partes.push(linha.texto);
  return partes
    .map((parte) => (/[.!?…]$/.test(parte) ? parte : `${parte}.`))
    .join(' ');
}

type Props = {
  dados: RegistroCompleto;
  origem: string;
  hoje: string;
  /** Só na escolha de uma seção com situação na linha; o retorno não leva. */
  situacao?: SituacaoDaEscolha;
  prazo?: string;
  /** "Responder", fora do link, só em "Aguardando". */
  comResponder?: boolean;
};

// Cartão de uma escolha (ou de um retorno) na área (ER-03; D-04): link de 56 px
// ou mais para o registro, com a linha da situação e a seta. "Responder" fica
// fora do link, dentro do painel.
type PropsDoCorpo = PressableProps & Omit<Props, 'comResponder' | 'origem'>;

// O Link com asChild repassa o `style` do filho direto ao DOM, e o navegador
// recusa uma lista: os estilos em lista ficam neste componente filho.
function CorpoDoCartao({
  dados,
  hoje,
  situacao,
  prazo,
  ...resto
}: PropsDoCorpo) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, sobre, eventos } = useInteracao();
  const { registro } = dados;
  const texto = (registro.texto ?? '').trim();
  const linha = situacao ? situacaoDaLinha(situacao, prazo, hoje) : undefined;
  return (
    <Pressable
      role="link"
      // O nome é o conteúdo visível na ordem da tela, com a pontuação do
      // sistema (VF-21; WCAG 2.5.3).
      accessibilityLabel={nomeDoLink(registro, linha)}
      {...resto}
      {...eventos}
      style={[estilos.link, estiloDeFoco(cores, focado)]}
    >
      <Icone nome={iconeDoRegistro(dados)} cor={cores.texto} tamanho={24} />
      <View aria-hidden style={estilos.divisoria} />
      <View style={estilos.corpo}>
        <Text style={estilos.nome}>{tipoDiaEHora(registro)}</Text>
        <Text
          numberOfLines={2}
          style={[
            estilos.texto,
            texto === '' && estilos.semAnotacao,
            sobre && registroSobOMouse,
          ]}
        >
          {texto === '' ? textoSemAnotacao : texto}
        </Text>
        {linha ? (
          <View style={estilos.situacao}>
            <Icone nome={linha.icone} cor={cores.texto} tamanho={16} />
            <Text style={estilos.textoDaSituacao}>{linha.texto}</Text>
          </View>
        ) : null}
      </View>
      <Icone nome="setaParaDireita" cor={cores.texto} tamanho={20} />
    </Pressable>
  );
}

export function CartaoDaEscolha({
  dados,
  origem,
  hoje,
  situacao,
  prazo,
  comResponder = false,
}: Props) {
  const estilos = useEstilos();
  const roteador = useRouter();
  const { registro } = dados;
  return (
    <View style={estilos.painel}>
      <Link href={hrefDoRegistro({ id: registro.id, origem })} asChild>
        <CorpoDoCartao
          dados={dados}
          hoje={hoje}
          situacao={situacao}
          prazo={prazo}
        />
      </Link>
      {comResponder ? (
        <View style={estilos.acao}>
          <Botao
            rotulo="Responder"
            tamanho="compacto"
            aoPressionar={() => roteador.push(hrefDoRetorno(registro.id))}
          />
        </View>
      ) : null}
    </View>
  );
}
