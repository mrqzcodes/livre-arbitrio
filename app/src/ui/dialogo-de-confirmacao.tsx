import { useId } from 'react';
import { Text } from 'react-native';
import { Botao, type VarianteDeBotao } from './botao';
import { JanelaDeDialogo } from './janela-de-dialogo';
import { useTema } from './tema';
import { dialogo, familiaDeFonte, tamanhoDeTexto } from './tokens';

type Props = {
  visivel: boolean;
  titulo: string;
  texto: string;
  rotuloDeConfirmar: string;
  rotuloDeCancelar: string;
  // Ao apagar, o botão cheio é o Cancelar; o de apagar tem só o contorno.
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
  const idDoTexto = useId();
  return (
    <JanelaDeDialogo
      visivel={visivel}
      titulo={titulo}
      idDoTexto={idDoTexto}
      papel="alertdialog"
      aoFechar={aoCancelar}
      estiloDaCaixa={{
        width: '100%',
        maxWidth: 480,
        gap: dialogo.entreItens,
        padding: dialogo.respiro,
        borderRadius: dialogo.raio,
        backgroundColor: cores.fundo,
      }}
    >
      <Text
        role="heading"
        aria-level={2}
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.serifada,
          fontSize: tamanhoDeTexto.tituloDeSecao.celular,
          fontWeight: '600',
        }}
      >
        {titulo}
      </Text>
      <Text
        nativeID={idDoTexto}
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.texto.celular,
        }}
      >
        {texto}
      </Text>
      <Botao
        rotulo={rotuloDeCancelar}
        variante={varianteDeConfirmar === 'apagar' ? 'principal' : 'secundario'}
        aoPressionar={aoCancelar}
      />
      <Botao
        rotulo={rotuloDeConfirmar}
        variante={varianteDeConfirmar}
        aoPressionar={aoConfirmar}
      />
    </JanelaDeDialogo>
  );
}
