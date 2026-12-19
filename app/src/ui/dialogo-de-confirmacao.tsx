import { Text, View } from 'react-native';
import { Botao, type VarianteDeBotao } from './botao';
import { JanelaDeDialogo } from './janela-de-dialogo';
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
    <JanelaDeDialogo
      visivel={visivel}
      titulo={titulo}
      papel="alertdialog"
      aoFechar={aoCancelar}
      estiloDaCaixa={{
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
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p12 }}>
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
    </JanelaDeDialogo>
  );
}
