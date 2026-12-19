import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { Botao, BotaoDeIcone } from './botao';
import { semAnelDoNavegador } from './interacao';
import { JanelaDeDialogo } from './janela-de-dialogo';
import { useLayoutDeCelular } from './layout';
import { useTema } from './tema';
import { dialogo, espaco, familiaDeFonte, tamanhoDeTexto } from './tokens';

type Props = {
  visivel: boolean;
  // A lista saiu da tela: a tela devolve o foco a quem abriu.
  aoSair: () => void;
  // Título da lista; dá o nome ao diálogo e recebe o foco ao abrir (D-02).
  titulo: string;
  instrucao: string;
  // Total marcado ("2 partes marcadas"), no rodapé fixo, anunciado ao mudar.
  contador: string;
  // Confirmar guarda as marcações; X e Esc fecham sem mudar nada.
  aoConfirmar: () => void;
  aoFechar: () => void;
  children: ReactNode;
};

// Largura da janela no computador: a proposta do D-02 é a mesma lista no meio
// da tela, com o mesmo conteúdo, a mesma ordem e as mesmas regras.
const larguraDaJanela = 560;

// Lista de escolha do Novo registro (D-02): diálogo com título e X no topo, a
// instrução embaixo, o conteúdo que rola e o rodapé fixo com o contador e o
// Confirmar. No celular cobre a tela inteira, sem animação; no computador abre
// como janela no meio, com a entrada e a saída da JanelaDeDialogo. Ao abrir, o
// foco vai ao título.
export function ListaDeSelecao({
  visivel,
  aoSair,
  titulo,
  instrucao,
  contador,
  aoConfirmar,
  aoFechar,
  children,
}: Props) {
  const { cores } = useTema();
  const celular = useLayoutDeCelular();
  const respiro = celular ? espaco.p16 : dialogo.respiro;
  return (
    <JanelaDeDialogo
      visivel={visivel}
      aoSair={aoSair}
      titulo={titulo}
      papel="dialog"
      aoFechar={aoFechar}
      telaInteira={celular}
      estiloDaCaixa={[
        { backgroundColor: cores.fundo },
        celular
          ? { flex: 1, width: '100%' }
          : {
              width: '100%',
              maxWidth: larguraDaJanela,
              maxHeight: '90%',
              borderRadius: dialogo.raio,
              overflow: 'hidden',
            },
      ]}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: espaco.p12,
          paddingVertical: celular ? espaco.p8 : espaco.p12,
          paddingLeft: respiro,
          paddingRight: espaco.p12,
          borderBottomWidth: 1,
          borderBottomColor: cores.linha,
        }}
      >
        <TituloDaLista titulo={titulo} />
        <BotaoDeIcone
          icone="fechar"
          nome="Fechar sem mudar"
          aoPressionar={aoFechar}
        />
      </View>
      <ScrollView
        style={{ flexShrink: 1 }}
        contentContainerStyle={{ padding: respiro, gap: espaco.p8 }}
      >
        <Text
          style={{
            color: cores.textoDeApoio,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.texto.celular,
          }}
        >
          {instrucao}
        </Text>
        {children}
      </ScrollView>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: espaco.p12,
          padding: respiro,
          borderTopWidth: 1,
          borderTopColor: cores.linha,
        }}
      >
        <Text
          aria-live="polite"
          style={{
            flex: 1,
            color: cores.textoDeApoio,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.texto.celular,
          }}
        >
          {contador}
        </Text>
        <Botao rotulo="Confirmar" aoPressionar={aoConfirmar} />
      </View>
    </JanelaDeDialogo>
  );
}

// Nasce com a janela: é ele que recebe o foco quando ela abre.
function TituloDaLista({ titulo }: { titulo: string }) {
  const { cores } = useTema();
  const referencia = useRef<ComponentRef<typeof Text>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    (referencia.current as unknown as HTMLElement | null)?.focus();
  }, []);
  return (
    <Text
      ref={referencia}
      role="heading"
      aria-level={2}
      {...({ tabIndex: -1 } as object)}
      style={{
        flex: 1,
        color: cores.texto,
        fontFamily: familiaDeFonte.serifada,
        fontSize: tamanhoDeTexto.tituloDeSecao.celular,
        fontWeight: '700',
        ...semAnelDoNavegador,
      }}
    >
      {titulo}
    </Text>
  );
}
