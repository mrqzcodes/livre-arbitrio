import { Link, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Botao } from '../../ui/botao';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Icone } from '../../ui/icone';
import { useLayoutDeCelular } from '../../ui/layout';
import {
  ehIphoneNoSafari,
  pedirInstalacao,
  usePedidoDeInstalacao,
} from '../../ui/pedido-de-instalacao';
import { useTema } from '../../ui/tema';
import {
  alvoMinimo,
  aviso,
  espaco,
  familiaDeFonte,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { PaginaInterna } from './pagina-interna';
import { PainelDeResultado } from './painel-de-resultado';
import { rotasDePrivacidade } from './rotas';
import { textos } from './textos';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    texto: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    textoNoComputador: { fontSize: tamanhoDeTexto.texto.computador },
    link: {
      alignSelf: 'flex-start',
      minHeight: alvoMinimo,
      marginLeft: aviso.icone + espaco.p12,
      color: paleta.acaoSecundaria,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.texto.celular,
      textDecorationLine: 'underline',
    },
    subtitulo: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.tituloDeSecao.celular,
      fontWeight: '600',
    },
    lista: { gap: espaco.p16 },
    passo: { flexDirection: 'row', alignItems: 'flex-start', gap: espaco.p12 },
    numero: {
      width: espaco.p32,
      height: espaco.p32,
      borderRadius: espaco.p16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: paleta.painel,
    },
    numeroTexto: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.texto.celular,
      fontWeight: '600',
    },
    icone: { marginLeft: espaco.p4 },
  }),
);

// Instalar na tela inicial (PD-04; D-06). Três estados: iPhone no Safari,
// navegador com o pedido de instalação e navegador sem ele (também depois de
// uma recusa). O app já instalado não tem desenho: vale o que o navegador indicar.
export function TelaInstalar() {
  const estilos = useEstilos();
  const { cores } = useTema();
  const celular = useLayoutDeCelular();
  const temPedido = usePedidoDeInstalacao();
  // Lido depois da primeira renderização: PaginaInterna só desenha no cliente.
  const [iphone, definirIphone] = useState(false);
  useEffect(() => definirIphone(ehIphoneNoSafari()), []);
  const estiloDoTexto = [estilos.texto, !celular && estilos.textoNoComputador];

  const passos = [textos.passo1, textos.passo2, textos.passo3] as const;
  const icones = ['compartilhar', 'adicionar'] as const;

  return (
    <PaginaInterna titulo={textos.instalar}>
      <Text style={estiloDoTexto}>{textos.textoDeInstalar}</Text>
      {iphone ? (
        <>
          <PainelDeResultado icone="informacao" texto={textos.avisoDoIphone}>
            <Link
              href={rotasDePrivacidade.exportar as Href}
              style={[estilos.link, !celular && estilos.textoNoComputador]}
            >
              {textos.exportar}
            </Link>
          </PainelDeResultado>
          <Text role="heading" aria-level={2} style={estilos.subtitulo}>
            {textos.noSafari}
          </Text>
          <View role="list" style={estilos.lista}>
            {passos.map((passo, indice) => (
              <View key={indice} role="listitem" style={estilos.passo}>
                <View aria-hidden style={estilos.numero}>
                  <Text style={estilos.numeroTexto}>{indice + 1}</Text>
                </View>
                <Text style={[estiloDoTexto, { flex: 1 }]}>
                  {typeof passo === 'string' ? (
                    passo
                  ) : (
                    <>
                      {passo[0]}
                      <View style={estilos.icone}>
                        <Icone
                          nome={icones[indice as 0 | 1]}
                          cor={cores.texto}
                        />
                      </View>
                      {passo[1]}
                    </>
                  )}
                </Text>
              </View>
            ))}
          </View>
          <Text style={estiloDoTexto}>{textos.depoisAbra}</Text>
        </>
      ) : temPedido ? (
        <>
          <Botao
            rotulo={textos.botaoInstalar}
            aoPressionar={() => void pedirInstalacao()}
          />
          <Text style={estiloDoTexto}>{textos.navegadorVaiPedir}</Text>
        </>
      ) : (
        <PainelDeResultado
          icone="informacao"
          texto={textos.semPedidoDeInstalacao}
        />
      )}
    </PaginaInterna>
  );
}
