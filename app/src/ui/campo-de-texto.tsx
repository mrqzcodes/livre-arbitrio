import { useId } from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';
import {
  contarCaracteres,
  cortarNoLimite,
  LIMITE_DE_CARACTERES,
} from '../../../pacotes/dominio/src/limite-de-texto';
import { estiloDeFoco, useInteracao, type Demonstracao } from './interacao';
import { useTema } from './tema';
import {
  alvoMinimo,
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
  // Com limite (o do registro, vindo do domínio), o contador "atual/limite"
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

export function CampoDeTexto({
  rotulo,
  valor,
  aoMudar,
  ajuda,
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
  const idDaAjuda = useId();
  const temRodape = Boolean(ajuda) || comLimite;
  return (
    <View style={{ gap: espaco.p4 }}>
      <Text
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.serifada,
          fontSize: tamanhoDeTexto.texto.celular,
          fontWeight: '600',
          opacity: desabilitado ? 0.5 : 1,
        }}
      >
        {rotulo}
      </Text>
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
        {...(temRodape ? ({ 'aria-describedby': idDaAjuda } as object) : {})}
        editable={!desabilitado}
        aria-disabled={desabilitado}
        multiline={multilinha}
        numberOfLines={multilinha ? linhas : 1}
        onFocus={eventos.onFocus}
        onBlur={eventos.onBlur}
        style={[
          {
            minHeight: alvoMinimo,
            paddingHorizontal: espaco.p12,
            paddingVertical: espaco.p8,
            borderRadius: raio.media,
            borderWidth: 2,
            borderColor: cores.texto,
            backgroundColor: cores.fundo,
            color: cores.texto,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.texto.celular,
            opacity: desabilitado ? 0.5 : 1,
            textAlignVertical: multilinha ? 'top' : 'center',
          },
          estiloDeFoco(cores, focado),
        ]}
      />
      {temRodape ? (
        <View
          id={idDaAjuda}
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: espaco.p12,
          }}
        >
          <Text
            style={{
              flex: 1,
              color: cores.textoDeApoio,
              fontFamily: familiaDeFonte.semSerifa,
              fontSize: tamanhoDeTexto.textoAuxiliar.celular,
            }}
          >
            {ajuda}
          </Text>
          {comLimite ? (
            <Text
              style={{
                color: cores.textoDeApoio,
                fontFamily: familiaDeFonte.semSerifa,
                fontSize: tamanhoDeTexto.textoAuxiliar.celular,
              }}
            >
              {`${contarCaracteres(valor)}/${LIMITE_DE_CARACTERES}`}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
