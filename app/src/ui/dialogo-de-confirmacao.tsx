import { Modal, Platform, Text, View } from 'react-native';
import { Botao, type VarianteDeBotao } from './botao';
import { useTema } from './tema';
import { espaco, familiaDeFonte, raio, tamanhoDeTexto } from './tokens';

type Props = {
  visivel: boolean;
  titulo: string;
  texto: string;
  rotuloDeConfirmar: string;
  rotuloDeCancelar: string;
  // Ação de apagar usa a variante "apagar" (terracota escura).
  varianteDeConfirmar?: Extract<VarianteDeBotao, 'principal' | 'apagar'>;
  aoConfirmar: () => void;
  // Também chamado ao fechar com Esc (Android: botão voltar).
  aoCancelar: () => void;
};

// O Modal prende o foco enquanto aberto e fecha com Esc (onRequestClose).
export function DialogoDeConfirmacao({
  visivel,
  titulo,
  texto,
  rotuloDeConfirmar,
  rotuloDeCancelar,
  varianteDeConfirmar = 'principal',
  aoConfirmar,
  aoCancelar,
}: Props) {
  const { cores } = useTema();
  return (
    <Modal
      visible={visivel}
      transparent
      animationType="none"
      onRequestClose={aoCancelar}
      // Na web, o Modal já é o diálogo (role dialog) e leva o nome aqui.
      {...({ 'aria-label': titulo } as object)}
    >
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: espaco.p16,
          // Véu translúcido: a tela continua visível por baixo.
          backgroundColor: cores.veuDoDialogo,
        }}
      >
        <View
          role={Platform.OS === 'web' ? undefined : 'alertdialog'}
          aria-modal={Platform.OS === 'web' ? undefined : true}
          aria-label={Platform.OS === 'web' ? undefined : titulo}
          style={{
            width: '100%',
            maxWidth: 480,
            gap: espaco.p16,
            padding: espaco.p24,
            borderRadius: raio.grande,
            borderWidth: 2,
            borderColor: cores.texto,
            backgroundColor: cores.painel,
          }}
        >
          <Text
            role="heading"
            aria-level={2}
            style={{
              color: cores.texto,
              fontFamily: familiaDeFonte.serifada,
              fontSize: tamanhoDeTexto.tituloDeSecao.celular,
            }}
          >
            {titulo}
          </Text>
          <Text
            style={{
              color: cores.textoDeApoio,
              fontFamily: familiaDeFonte.semSerifa,
              fontSize: tamanhoDeTexto.texto.celular,
            }}
          >
            {texto}
          </Text>
          <View
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p12 }}
          >
            <Botao
              rotulo={rotuloDeCancelar}
              variante="secundario"
              aoPressionar={aoCancelar}
            />
            <Botao
              rotulo={rotuloDeConfirmar}
              variante={varianteDeConfirmar}
              aoPressionar={aoConfirmar}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
