import { Link } from 'expo-router';
import { useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
} from 'react-native';
import { abaEstaAtiva, abasDoDiario, guardarAba, type Aba } from './areas';
import { useCaminhoDaArea } from './caminho-da-area';
import { criarEstilosDoTema } from './estilos-do-tema';
import { estiloDeFoco, useInteracao } from './interacao';
import { useTema } from './tema';
import {
  alvoMinimo,
  espaco,
  familiaDeFonte,
  navegacao,
  tamanhoDeTexto,
  type Cores,
} from './tokens';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    abas: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      paddingHorizontal: espaco.p16,
      borderBottomWidth: 1,
      borderBottomColor: paleta.linha,
    },
    aba: {
      minHeight: alvoMinimo,
      justifyContent: 'center',
      paddingHorizontal: navegacao.respiroLateralDaAba,
      borderBottomWidth: 3,
      borderBottomColor: 'transparent',
    },
    abaAtual: { borderBottomColor: paleta.selecionada },
    nome: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    nomeAtual: { fontWeight: '700' },
  }),
);

type PropsDoCorpo = PressableProps & { aba: Aba; atual: boolean };

// O Link entrega ao filho href, onPress e ref. Os estilos em lista ficam aqui
// dentro: o Slot do Expo Router não aceita lista de estilos no filho.
function CorpoDaAba({ aba, atual, ...resto }: PropsDoCorpo) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, sobre, eventos } = useInteracao();
  return (
    <Pressable
      role="link"
      aria-current={atual ? 'page' : undefined}
      {...resto}
      {...eventos}
      style={[
        estilos.aba,
        atual && estilos.abaAtual,
        sobre && { borderBottomColor: cores.texto },
        estiloDeFoco(cores, focado),
      ]}
    >
      <Text style={[estilos.nome, atual && estilos.nomeAtual]}>{aba.nome}</Text>
    </Pressable>
  );
}

function ItemDaAba({ aba, atual }: { aba: Aba; atual: boolean }) {
  return (
    <Link href={aba.href} asChild>
      <CorpoDaAba aba={aba} atual={atual} />
    </Link>
  );
}

// As abas de Meu diário, Lista e Calendário (redesenho, N2). A posição vive na
// rota (recarregar mantém) e a última aba vista fica guardada para quando a
// pessoa volta pela barra ou pelo menu.
export function AbasDoDiario() {
  const estilos = useEstilos();
  const caminho = useCaminhoDaArea();
  useEffect(() => guardarAba(caminho), [caminho]);
  return (
    <View role="navigation" aria-label="Meu diário" style={estilos.abas}>
      {abasDoDiario.map((aba) => (
        <ItemDaAba
          key={aba.chave}
          aba={aba}
          atual={abaEstaAtiva(aba, caminho)}
        />
      ))}
    </View>
  );
}
