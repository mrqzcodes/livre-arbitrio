import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { Modal, Platform, ScrollView, Text, View } from 'react-native';
import { Botao, BotaoDeIcone } from './botao';
import { semAnelDoNavegador } from './interacao';
import { useLayoutDeCelular } from './layout';
import { useTema } from './tema';
import { espaco, familiaDeFonte, raio, tamanhoDeTexto } from './tokens';

type Props = {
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
// como janela no meio. Quem monta decide quando ela existe: ao montar, o foco
// vai ao título. O Modal prende o foco e fecha com Esc (onRequestClose).
export function ListaDeSelecao({
  titulo,
  instrucao,
  contador,
  aoConfirmar,
  aoFechar,
  children,
}: Props) {
  const { cores } = useTema();
  const celular = useLayoutDeCelular();
  const web = Platform.OS === 'web';
  const tituloRef = useRef<ComponentRef<typeof Text>>(null);

  useEffect(() => {
    if (!web) return;
    (tituloRef.current as unknown as HTMLElement | null)?.focus();
  }, [web]);

  return (
    <Modal
      visible
      transparent={!celular}
      animationType="none"
      onRequestClose={aoFechar}
      // Na web, o Modal já é o diálogo (role dialog) e leva o nome aqui.
      {...({ 'aria-label': titulo } as object)}
    >
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: celular ? 0 : espaco.p16,
          backgroundColor: celular ? cores.fundo : cores.veuDoDialogo,
        }}
      >
        <View
          role={web ? undefined : 'dialog'}
          aria-modal={web ? undefined : true}
          aria-label={web ? undefined : titulo}
          style={[
            { backgroundColor: cores.fundo },
            celular
              ? { flex: 1, width: '100%' }
              : {
                  width: '100%',
                  maxWidth: larguraDaJanela,
                  maxHeight: '90%',
                  borderRadius: raio.grande,
                  borderWidth: 2,
                  borderColor: cores.texto,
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
              paddingVertical: espaco.p8,
              paddingLeft: espaco.p16,
              paddingRight: espaco.p12,
              borderBottomWidth: 1,
              borderBottomColor: cores.linha,
            }}
          >
            <Text
              ref={tituloRef}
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
            <BotaoDeIcone
              icone="fechar"
              nome="Fechar sem mudar"
              aoPressionar={aoFechar}
            />
          </View>
          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ padding: espaco.p16, gap: espaco.p8 }}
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
              padding: espaco.p16,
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
        </View>
      </View>
    </Modal>
  );
}
