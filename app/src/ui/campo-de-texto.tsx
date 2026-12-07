import { useId } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';
import {
  contarCaracteres,
  cortarNoLimite,
  LIMITE_DE_CARACTERES,
} from '../../../pacotes/dominio/src/limite-de-texto';
import { Icone } from './icone';
import { estiloDeFoco, useInteracao, type Demonstracao } from './interacao';
import { useTema } from './tema';
import {
  campoDeTexto,
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from './tokens';

type Props = {
  // Rótulo persistente: fica visível também com o campo preenchido.
  rotulo: string;
  valor: string;
  aoMudar: (valor: string) => void;
  // Texto auxiliar abaixo do campo (por exemplo, a identificação de opcional).
  ajuda?: string;
  // Mensagem de erro, com ícone, abaixo do campo. O texto vem da tela.
  erro?: string;
  // Com limite (o do registro, vindo do domínio), o contador "atual / limite"
  // fica sempre visível. A contagem é por caracteres como a pessoa vê.
  comLimite?: boolean;
  // Registro é dado de saúde: por padrão o corretor, o preenchimento e a
  // autocorreção ficam desligados. Ligar exige passar a prop.
  spellCheck?: boolean;
  autoComplete?: TextInputProps['autoComplete'];
  linhas?: number;
  desabilitado?: boolean;
  demonstracao?: Demonstracao;
};

// Ponto de milhar à mão: o resultado não pode depender do ICU do aparelho.
export function formatarComPontoDeMilhar(numero: number): string {
  return String(numero).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

// "29 / 5.000": espaços em volta da barra e ponto de milhar (RG-03, D-04).
export function textoDoContador(atual: number, limite: number): string {
  return `${formatarComPontoDeMilhar(atual)} / ${formatarComPontoDeMilhar(limite)}`;
}

export function CampoDeTexto({
  rotulo,
  valor,
  aoMudar,
  ajuda,
  erro,
  comLimite = false,
  spellCheck = false,
  autoComplete = 'off',
  linhas = 1,
  desabilitado = false,
  demonstracao,
}: Props) {
  const { cores } = useTema();
  const { focado, eventos } = useInteracao(demonstracao);
  const multilinha = linhas > 1;
  const id = useId();
  const idDaAjuda = `${id}-ajuda`;
  const idDoContador = `${id}-contador`;
  const idDoErro = `${id}-erro`;
  const descritoPor = [
    ajuda ? idDaAjuda : null,
    comLimite ? idDoContador : null,
    erro ? idDoErro : null,
  ]
    .filter(Boolean)
    .join(' ');
  const espessura = erro ? campoDeTexto.bordaDeErro : campoDeTexto.borda;
  // A borda de erro é mais grossa: o preenchimento cede a diferença e o texto
  // não se mexe.
  const cedido = espessura - campoDeTexto.borda;
  const paddingVertical = multilinha
    ? campoDeTexto.paddingVertical
    : campoDeTexto.paddingVerticalDeUmaLinha;
  const comContadorEmbaixo = comLimite && multilinha;
  const paddingInferior = comContadorEmbaixo
    ? campoDeTexto.reservaDoContador
    : paddingVertical;
  // Uma linha: 48 px. Várias: nunca menos que duas linhas, mais o contador.
  const minHeight = multilinha
    ? 2 * campoDeTexto.borda +
      campoDeTexto.paddingVertical +
      Math.max(linhas, campoDeTexto.linhasMinimas) *
        campoDeTexto.alturaDeLinha +
      paddingInferior
    : campoDeTexto.alturaMinima;
  return (
    <View style={{ gap: espaco.p4 }}>
      <Text
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.serifada,
          fontSize: tamanhoDeTexto.texto.celular,
          fontWeight: '400',
          opacity: desabilitado ? 0.5 : 1,
        }}
      >
        {rotulo}
      </Text>
      <View>
        <TextInput
          accessibilityLabel={rotulo}
          value={valor}
          onChangeText={(texto) =>
            aoMudar(comLimite ? cortarNoLimite(texto) : texto)
          }
          spellCheck={spellCheck}
          autoComplete={autoComplete}
          autoCorrect={false}
          // O tipo do TextInput não declara aria-describedby, que o
          // react-native-web repassa ao DOM; por isso o cast.
          {...(descritoPor
            ? ({ 'aria-describedby': descritoPor } as object)
            : {})}
          aria-invalid={Boolean(erro)}
          editable={!desabilitado}
          aria-disabled={desabilitado}
          multiline={multilinha}
          numberOfLines={multilinha ? linhas : 1}
          onFocus={eventos.onFocus}
          onBlur={eventos.onBlur}
          style={[
            {
              minHeight,
              paddingHorizontal: campoDeTexto.paddingHorizontal - cedido,
              paddingTop: paddingVertical - cedido,
              paddingBottom: paddingInferior - cedido,
              borderRadius: raio.media,
              borderWidth: espessura,
              borderColor: erro ? cores.erro : cores.bordaDoCampo,
              backgroundColor: cores.fundoDoCampo,
              color: cores.texto,
              fontFamily: familiaDeFonte.semSerifa,
              fontSize: tamanhoDeTexto.texto.celular,
              lineHeight: campoDeTexto.alturaDeLinha,
              opacity: desabilitado ? 0.5 : 1,
              textAlignVertical: multilinha ? 'top' : 'center',
            },
            estiloDeFoco(cores, focado),
          ]}
        />
        {comLimite ? (
          <Text
            id={idDoContador}
            style={{
              position: 'absolute',
              right: campoDeTexto.paddingHorizontal,
              bottom: campoDeTexto.distanciaDoContador + espessura,
              color: cores.textoDeApoio,
              fontFamily: familiaDeFonte.semSerifa,
              fontSize: tamanhoDeTexto.textoAuxiliar.celular,
              lineHeight: campoDeTexto.alturaDoContador,
            }}
          >
            {textoDoContador(contarCaracteres(valor), LIMITE_DE_CARACTERES)}
          </Text>
        ) : null}
      </View>
      {ajuda ? (
        <Text
          id={idDaAjuda}
          style={{
            color: cores.textoDeApoio,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.textoAuxiliar.celular,
          }}
        >
          {ajuda}
        </Text>
      ) : null}
      {erro ? (
        // Fica sempre sobre o fundo da tela, nunca sobre o painel: no escuro, a
        // terracota perde contraste sobre o painel (D-02 e D-06).
        <View
          id={idDoErro}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: campoDeTexto.entreIconeETexto,
            marginTop: campoDeTexto.entreCampoEErro - espaco.p4,
          }}
        >
          <Icone
            nome="alerta"
            cor={cores.erro}
            tamanho={campoDeTexto.iconeDoErro}
          />
          <Text
            style={{
              flex: 1,
              color: cores.erro,
              fontFamily: familiaDeFonte.semSerifa,
              fontSize: tamanhoDeTexto.textoAuxiliar.celular,
            }}
          >
            {erro}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
