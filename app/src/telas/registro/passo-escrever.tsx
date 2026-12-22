import {
  contarCaracteres,
  cortarNoLimite,
  LIMITE_DE_CARACTERES,
} from '@livre-arbitrio/dominio';
import {
  useId,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import { Text, TextInput, View, type TextStyle } from 'react-native';
import { Botao } from '../../ui/botao';
import { textoDoContador } from '../../ui/campo-de-texto';
import { estiloDeFoco, semAnelDoNavegador } from '../../ui/interacao';
import { useTema } from '../../ui/tema';
import {
  familiaDeFonte,
  registroEmPassos,
  tamanhoDeTexto,
} from '../../ui/tokens';
import { AvisoDoLimite } from './aviso-do-limite';
import { Passo } from './passo';

const { anotacao } = registroEmPassos;

// Folha pautada: um fio a cada linha de texto, que rola junto com ele. O tipo do
// React Native não conhece estes estilos, que são da web.
const pauta = (cor: string) =>
  ({
    backgroundImage: `linear-gradient(transparent ${anotacao.alturaDeLinha - 1}px, ${cor} ${anotacao.alturaDeLinha - 1}px)`,
    backgroundSize: `100% ${anotacao.alturaDeLinha}px`,
    backgroundPosition: `0 ${anotacao.respiro}px`,
    backgroundAttachment: 'local',
    resize: 'none',
  }) as unknown as TextStyle;

// Passo 1 (redesenho, F1): a anotação ocupa a tela, sem caixa. É opcional:
// Continuar segue com ela vazia.
export function PassoEscrever({
  rotulo,
  topo,
  texto,
  aoMudar,
  aoSeguir,
  aoContinuarEmOutro,
  referencia,
}: {
  rotulo: string;
  // Antes da anotação (a escolha de origem, no retorno).
  topo?: ReactNode;
  texto: string;
  aoMudar: (texto: string) => void;
  aoSeguir: () => void;
  // "Continuar em novo registro", no limite. O retorno não tem.
  aoContinuarEmOutro?: () => void;
  referencia: Ref<ComponentRef<typeof TextInput>>;
}) {
  const { cores } = useTema();
  const idDoContador = useId();
  // O cursor já mostra onde se escreve. O anel aparece para quem chega pelo Tab,
  // e não para quem toca ou acabou de abrir a folha.
  const [chegouPeloTab, definirChegouPeloTab] = useState(false);
  const quantidade = contarCaracteres(texto);
  return (
    <Passo peDoPasso={<Botao rotulo="Continuar" aoPressionar={aoSeguir} />}>
      {topo}
      <View style={{ flexGrow: 1 }}>
        <Text
          style={{
            color: cores.textoDeApoio,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: anotacao.rotulo,
          }}
        >
          {rotulo}
        </Text>
        <View style={[{ flexGrow: 1 }, estiloDeFoco(cores, chegouPeloTab)]}>
          <TextInput
            ref={referencia}
            accessibilityLabel={rotulo}
            {...({ 'aria-describedby': idDoContador } as object)}
            value={texto}
            onChangeText={(novo) => aoMudar(cortarNoLimite(novo))}
            multiline
            // Dado de saúde: corretor, preenchimento e autocorreção desligados.
            spellCheck={false}
            autoComplete="off"
            autoCorrect={false}
            {...({
              onKeyUp: (evento: { key?: string }) => {
                if (evento.key === 'Tab') definirChegouPeloTab(true);
              },
            } as object)}
            onBlur={() => definirChegouPeloTab(false)}
            style={[
              {
                flexGrow: 1,
                minHeight:
                  anotacao.linhasMinimas * anotacao.alturaDeLinha +
                  2 * anotacao.respiro,
                paddingVertical: anotacao.respiro,
                paddingHorizontal: 0,
                borderWidth: 0,
                backgroundColor: 'transparent',
                color: cores.texto,
                fontFamily: familiaDeFonte.serifada,
                fontSize: anotacao.tamanho,
                lineHeight: anotacao.alturaDeLinha,
                textAlignVertical: 'top',
                ...semAnelDoNavegador,
              },
              pauta(cores.linha),
            ]}
          />
        </View>
      </View>
      <Text
        id={idDoContador}
        style={{
          textAlign: 'right',
          color: cores.textoDeApoio,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.textoAuxiliar.celular,
          fontVariant: ['tabular-nums'],
        }}
      >
        {textoDoContador(quantidade, LIMITE_DE_CARACTERES)}
      </Text>
      {aoContinuarEmOutro ? (
        <AvisoDoLimite
          noLimite={quantidade >= LIMITE_DE_CARACTERES}
          aoContinuar={aoContinuarEmOutro}
        />
      ) : null}
    </Passo>
  );
}
