import { useId, type ComponentRef, type Ref } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';
import {
  contarCaracteres,
  cortarNoLimite,
  LIMITE_DE_CARACTERES,
} from '@livre-arbitrio/dominio';
import { Icone } from './icone';
import {
  estiloDeFoco,
  semAnelDoNavegador,
  useInteracao,
  type Demonstracao,
} from './interacao';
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
  // Mensagem de erro, com ícone, abaixo do campo. O texto vem da tela. Levar o
  // foco ao primeiro campo com erro é da tela. No escuro, o campo com erro não
  // fica sobre o painel: a terracota cai a 4,05:1 ali (D-02 e D-06).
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
  // Família do texto digitado. Padrão sem serifa; a Anotação (D-04) usa a
  // serifada. Rótulo, ajuda, contador e erro não mudam com ela.
  familiaDoTexto?: 'semSerifa' | 'serifada';
  demonstracao?: Demonstracao;
  // Maiúsculas automáticas do teclado (a confirmação de apagar pede "characters").
  autoCapitalizar?: TextInputProps['autoCapitalize'];
  // Enter no campo (uma linha).
  aoEnviar?: () => void;
  // Para a tela levar o foco ao campo com erro.
  referencia?: Ref<ComponentRef<typeof TextInput>>;
  // Com contador, o erro vira alerta (`role="alert"`) e é remontado a cada
  // valor novo: o leitor de tela o anuncia também quando o foco já está no
  // campo e quando o mesmo erro se repete. Sem a prop, nada muda.
  tentativaDoErro?: number;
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
  familiaDoTexto = 'semSerifa',
  demonstracao,
  autoCapitalizar,
  aoEnviar,
  referencia,
  tentativaDoErro,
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
  const contadorEmbaixo = comLimite && multilinha;
  const alturaDasLinhas = linhas * campoDeTexto.alturaDeLinha;
  // Uma linha: 48 px. Várias: o texto e, se houver limite, a faixa do contador
  // embaixo dele, dentro da borda e fora da área que rola.
  const minHeight = multilinha
    ? 2 * campoDeTexto.borda +
      campoDeTexto.paddingVertical +
      alturaDasLinhas +
      (contadorEmbaixo
        ? campoDeTexto.reservaDoContador
        : campoDeTexto.paddingVertical)
    : campoDeTexto.alturaMinima;
  const textoDoContadorAtual = textoDoContador(
    contarCaracteres(valor),
    LIMITE_DE_CARACTERES,
  );
  return (
    <View style={{ gap: espaco.p4 }}>
      <Text
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.texto.celular,
          fontWeight: '400',
          opacity: desabilitado ? 0.5 : 1,
        }}
      >
        {rotulo}
      </Text>
      {/* A caixa leva borda, fundo e anel de foco; o campo dentro dela não tem
          borda. O contador fica no fluxo, ao lado (uma linha) ou embaixo (várias
          linhas) do texto, e por isso nunca o cobre. */}
      <View
        style={[
          {
            minHeight,
            flexDirection: multilinha ? 'column' : 'row',
            alignItems: multilinha ? 'stretch' : 'center',
            borderRadius: raio.media,
            borderWidth: espessura,
            borderColor: erro ? cores.erro : cores.bordaDoCampo,
            backgroundColor: cores.fundoDoCampo,
            opacity: desabilitado ? 0.5 : 1,
          },
          estiloDeFoco(cores, focado),
        ]}
      >
        <TextInput
          ref={referencia}
          autoCapitalize={autoCapitalizar}
          onSubmitEditing={aoEnviar}
          // O Enter não tira o foco do campo: com erro, o foco fica nele. O
          // react-native-web lê `blurOnSubmit`; o nativo, `submitBehavior`.
          {...(aoEnviar
            ? ({ blurOnSubmit: false, submitBehavior: 'submit' } as object)
            : {})}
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
          style={{
            flex: multilinha ? undefined : 1,
            // O campo ocupa a caixa toda (48 px), também com a borda de erro.
            minHeight: multilinha
              ? undefined
              : campoDeTexto.alturaMinima - 2 * espessura,
            height: multilinha
              ? paddingVertical -
                cedido +
                alturaDasLinhas +
                (contadorEmbaixo ? 0 : paddingVertical - cedido)
              : undefined,
            paddingHorizontal: campoDeTexto.paddingHorizontal - cedido,
            paddingTop: paddingVertical - cedido,
            paddingBottom: contadorEmbaixo ? 0 : paddingVertical - cedido,
            borderWidth: 0,
            ...semAnelDoNavegador,
            backgroundColor: 'transparent',
            color: cores.texto,
            fontFamily: familiaDeFonte[familiaDoTexto],
            fontSize: tamanhoDeTexto.texto.celular,
            lineHeight: campoDeTexto.alturaDeLinha,
            textAlignVertical: multilinha ? 'top' : 'center',
          }}
        />
        {comLimite ? (
          <View
            style={
              multilinha
                ? {
                    height: campoDeTexto.reservaDoContador - cedido,
                    paddingRight: campoDeTexto.paddingHorizontal - cedido,
                    paddingBottom: campoDeTexto.distanciaDoContador,
                    alignItems: 'flex-end',
                    justifyContent: 'flex-end',
                  }
                : {
                    paddingRight: campoDeTexto.paddingHorizontal - cedido,
                  }
            }
          >
            <Text
              id={idDoContador}
              style={{
                color: cores.textoDeApoio,
                fontFamily: familiaDeFonte.semSerifa,
                fontSize: tamanhoDeTexto.textoAuxiliar.celular,
                lineHeight: campoDeTexto.alturaDoContador,
              }}
            >
              {textoDoContadorAtual}
            </Text>
          </View>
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
          key={tentativaDoErro}
          id={idDoErro}
          {...(tentativaDoErro !== undefined ? { role: 'alert' as const } : {})}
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
              fontSize: tamanhoDeTexto.texto.celular,
            }}
          >
            {erro}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
