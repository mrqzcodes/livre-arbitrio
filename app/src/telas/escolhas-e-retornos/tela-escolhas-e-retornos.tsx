import { StyleSheet, Text, View } from 'react-native';
import { MensagemDeErro } from '../../ui/mensagem-de-erro';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { TituloDaArea } from '../../ui/titulo-da-area';
import {
  espaco,
  familiaDeFonte,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { AvisoDeApagado, useAvisoDeApagado } from '../diario/aviso-de-apagado';
import { TituloDeSecao } from '../registro-aberto/blocos';
import { CartaoDaEscolha } from './cartao-da-escolha';
import {
  areaVazia,
  areaVaziaApoio,
  erroAoCarregar,
  textoDaArea,
  tituloDaArea,
  titulosDasSecoes,
} from './textos';
import {
  ordemDasSecoes,
  useEscolhasERetornos,
  type FonteDaArea,
} from './use-escolhas-e-retornos';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    pagina: {
      width: '100%',
      maxWidth: 640,
      paddingHorizontal: espaco.p16,
      paddingBottom: espaco.p24,
      gap: espaco.p24,
    },
    texto: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    secao: { gap: espaco.p12 },
    lista: { gap: espaco.p12 },
    vazia: { gap: espaco.p8 },
    textoVazio: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    apoio: { color: paleta.textoDeApoio },
    ligacao: { alignItems: 'flex-start', paddingLeft: espaco.p24 },
    linhaDeLigacao: {
      width: 2,
      height: espaco.p16,
      backgroundColor: paleta.linhaDeLigacao,
    },
  }),
);

// Rota desta área (uma das `origem` conhecidas de `lerOrigem`).
const origem = '/escolhas-e-retornos';

type Props = { fonte?: FonteDaArea };

// Área Escolhas e retornos (ER-03; D-04). Só mostra: as escolhas por situação e
// a ordem vêm do domínio. Cada cartão abre o registro (D-03); não há edição.
export function TelaEscolhasERetornos({ fonte }: Props) {
  const estilos = useEstilos();
  const leitura = useEscolhasERetornos(fonte);
  const comAviso = useAvisoDeApagado() !== null;
  // Rota desta área: vai ao registro aberto como `origem`, para "voltar" e
  // "apagar" reencontrarem a área.
  const pronta = leitura.estado === 'pronto';
  const secoes = pronta
    ? ordemDasSecoes.filter((secao) => leitura.secoes[secao].length > 0)
    : [];
  return (
    <View>
      <TituloDaArea titulo={tituloDaArea} focar={comAviso} semRolar />
      <AvisoDeApagado />
      <View style={estilos.pagina}>
        <Text style={estilos.texto}>{textoDaArea}</Text>
        {leitura.estado === 'falha' ? (
          <MensagemDeErro id="erro-ao-carregar" texto={erroAoCarregar} alerta />
        ) : null}
        {pronta && secoes.length === 0 ? (
          <View style={estilos.vazia}>
            <Text style={estilos.textoVazio}>{areaVazia}</Text>
            <Text style={[estilos.textoVazio, estilos.apoio]}>
              {areaVaziaApoio}
            </Text>
          </View>
        ) : null}
        {pronta
          ? secoes.map((situacao) => (
              <View key={situacao} style={estilos.secao}>
                <TituloDeSecao texto={titulosDasSecoes[situacao]} />
                <View role="list" style={estilos.lista}>
                  {leitura.secoes[situacao].map(({ dados, prazo, retorno }) => (
                    // Com retorno: escolha e retorno juntos, unidos pela linha.
                    <View key={dados.registro.id} role="listitem">
                      <CartaoDaEscolha
                        dados={dados}
                        origem={origem}
                        hoje={leitura.hoje}
                        situacao={situacao}
                        prazo={prazo}
                        comResponder={situacao === 'aguardando'}
                      />
                      {retorno ? (
                        <>
                          <View aria-hidden style={estilos.ligacao}>
                            <View style={estilos.linhaDeLigacao} />
                          </View>
                          <CartaoDaEscolha
                            dados={retorno}
                            origem={origem}
                            hoje={leitura.hoje}
                          />
                        </>
                      ) : null}
                    </View>
                  ))}
                </View>
              </View>
            ))
          : null}
      </View>
    </View>
  );
}
