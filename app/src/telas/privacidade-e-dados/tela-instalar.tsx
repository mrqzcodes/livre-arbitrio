import { Link, type Href } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
} from 'react-native';
import { Botao } from '../../ui/botao';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Icone, type NomeDoIcone } from '../../ui/icone';
import {
  estiloDeFoco,
  semAnelDoNavegador,
  useInteracao,
} from '../../ui/interacao';
import { useLayoutDeCelular } from '../../ui/layout';
import {
  ehIphoneNoSafari,
  pedirInstalacao,
  useSituacaoDoPedido,
} from '../../ui/pedido-de-instalacao';
import { useTema } from '../../ui/tema';
import {
  alvoMinimo,
  aviso,
  espaco,
  familiaDeFonte,
  raio,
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
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    textoNoComputador: { fontSize: tamanhoDeTexto.texto.computador },
    areaDoLink: {
      alignSelf: 'flex-start',
      minHeight: alvoMinimo,
      justifyContent: 'center',
      marginLeft: aviso.icone + espaco.p12,
      paddingHorizontal: espaco.p4,
      borderRadius: raio.media,
    },
    link: {
      color: paleta.acaoSecundaria,
      fontFamily: familiaDeFonte.semSerifa,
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
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
      fontWeight: '600',
    },
    icone: { marginLeft: espaco.p4 },
  }),
);

type Passo = { partes: readonly string[]; icone?: NomeDoIcone };

const passosDoIphone: readonly Passo[] = [
  { partes: textos.passo1, icone: 'compartilhar' },
  { partes: textos.passo2, icone: 'adicionar' },
  { partes: [textos.passo3] },
];

type PropsDoCorpoDoLink = PressableProps & { noComputador: boolean };

// O Link entrega ao filho href, onPress e ref. Os estilos em lista ficam aqui
// dentro: o Slot do Expo Router não aceita lista de estilos no filho.
function CorpoDoLinkParaExportar({
  noComputador,
  ...resto
}: PropsDoCorpoDoLink) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, sobre, eventos } = useInteracao();
  return (
    <Pressable
      role="link"
      {...resto}
      {...eventos}
      style={[estilos.areaDoLink, estiloDeFoco(cores, focado)]}
    >
      <Text
        style={[
          estilos.link,
          noComputador && estilos.textoNoComputador,
          sobre && { color: cores.texto },
        ]}
      >
        {textos.exportar}
      </Text>
    </Pressable>
  );
}

// Link do aviso do iPhone, com o anel de foco como o "Voltar" da página.
function LinkParaExportar({ noComputador }: { noComputador: boolean }) {
  return (
    <Link href={rotasDePrivacidade.exportar as Href} asChild>
      <CorpoDoLinkParaExportar noComputador={noComputador} />
    </Link>
  );
}

// Instalar na tela inicial (PD-04; D-06). Três estados: iPhone no Safari,
// navegador com o pedido de instalação e navegador sem ele (também depois de
// uma recusa). O app já instalado não tem desenho: vale o que o navegador indicar.
export function TelaInstalar() {
  const estilos = useEstilos();
  const { cores } = useTema();
  const celular = useLayoutDeCelular();
  const situacao = useSituacaoDoPedido();
  // Neutro (null) até o efeito ler o aparelho: nem a explicação nem o botão
  // aparecem antes de o app saber onde está.
  const [iphone, definirIphone] = useState<boolean | null>(null);
  useEffect(() => definirIphone(ehIphoneNoSafari()), []);
  const painel = useRef<ComponentRef<typeof View>>(null);
  const estiloDoTexto = [estilos.texto, !celular && estilos.textoNoComputador];

  const mostraBotao = situacao === 'oferecido' || situacao === 'aberto';
  const aceito = situacao === 'aceito';
  // Recusa ou aceite: o resultado entra e o leitor de tela o lê, pelo foco no
  // painel. Só na mudança: ao abrir a página já nesse estado, o foco fica no título.
  const anterior = useRef(situacao);
  useEffect(() => {
    const final = situacao === 'recusado' || situacao === 'aceito';
    if (final && anterior.current !== situacao)
      (painel.current as unknown as HTMLElement | null)?.focus?.();
    anterior.current = situacao;
  }, [situacao]);

  return (
    <PaginaInterna titulo={textos.instalar}>
      <Text style={estiloDoTexto}>{textos.textoDeInstalar}</Text>
      {iphone === null ? null : iphone ? (
        <>
          <PainelDeResultado icone="informacao" texto={textos.avisoDoIphone}>
            <LinkParaExportar noComputador={!celular} />
          </PainelDeResultado>
          <Text role="heading" aria-level={2} style={estilos.subtitulo}>
            {textos.noSafari}
          </Text>
          <View role="list" style={estilos.lista}>
            {passosDoIphone.map((passo, indice) => (
              <View key={passo.partes[0]} role="listitem" style={estilos.passo}>
                <View aria-hidden style={estilos.numero}>
                  <Text style={estilos.numeroTexto}>{indice + 1}</Text>
                </View>
                <Text style={[estiloDoTexto, { flex: 1 }]}>
                  {passo.partes[0]}
                  {passo.icone ? (
                    <View style={estilos.icone}>
                      <Icone nome={passo.icone} cor={cores.texto} />
                    </View>
                  ) : null}
                  {passo.partes[1]}
                </Text>
              </View>
            ))}
          </View>
          <Text style={estiloDoTexto}>{textos.depoisAbra}</Text>
        </>
      ) : mostraBotao ? (
        <>
          <Botao
            rotulo={textos.botaoInstalar}
            ocupado={situacao === 'aberto'}
            aoPressionar={() => void pedirInstalacao()}
          />
          <Text style={estiloDoTexto}>{textos.navegadorVaiPedir}</Text>
        </>
      ) : (
        <View
          ref={painel}
          {...({ tabIndex: -1 } as object)}
          // Sem contorno no foco por código: o painel não é um controle.
          style={semAnelDoNavegador}
        >
          {aceito ? (
            // Aceito ou `appinstalled` (decisão do Eli, 17/12/2026, na #42).
            <PainelDeResultado icone="feito" texto={textos.instalado} />
          ) : (
            <PainelDeResultado
              icone="informacao"
              texto={textos.semPedidoDeInstalacao}
            />
          )}
        </View>
      )}
    </PaginaInterna>
  );
}
