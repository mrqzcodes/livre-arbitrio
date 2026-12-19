import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  calcularBateriaPrincipal,
  type FonteDeRegistros,
} from '../../dados/bateria-principal';
import { diaLocalDe } from '../../dados/dia-local';
import { Bateria } from '../../ui/bateria';
import { Caderno } from '../../ui/caderno';
import { useRegistrosDoDiario } from './use-registros-do-diario';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { useLayoutDeCelular } from '../../ui/layout';
import {
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';

// Tempo em que a onda se move depois de aparecer e de cada mudança de valor
// (identidade visual, "Movimento das baterias"). Depois disso, para.
export const duracaoDoMovimento = 5000;

// Texto aprovado do D-08 (C-04).
const nenhumRegistroGuardado = 'Nenhum registro guardado ainda.';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    cartao: {
      marginHorizontal: espaco.p16,
      padding: espaco.p16,
      gap: espaco.p16,
      borderRadius: raio.grande,
      backgroundColor: paleta.painel,
    },
    // Celular (p. 19): título e caderno em cima, baterias lado a lado embaixo.
    // Computador (p. 11): título, frase e caderno à esquerda, baterias à direita.
    cartaoNoComputador: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: espaco.p24,
    },
    textos: { gap: espaco.p8 },
    textosNoComputador: { flex: 1, minWidth: 0 },
    topoDoCelular: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: espaco.p8,
    },
    titulo: {
      flexShrink: 1,
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.tituloDeSecao.celular,
      fontWeight: '700',
    },
    tituloNoComputador: { fontSize: tamanhoDeTexto.tituloDeSecao.computador },
    frase: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.textoAuxiliar.celular,
    },
    fraseNoComputador: { fontSize: tamanhoDeTexto.texto.computador },
    // Baterias e, sem registros, a frase embaixo delas (D-08).
    bateriasEFrase: { gap: espaco.p16 },
    semRegistros: {
      textAlign: 'center',
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    semRegistrosNoComputador: { fontSize: tamanhoDeTexto.texto.computador },
    baterias: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: espaco.p32,
    },
  }),
);

// Onda em movimento por até 5 s ao aparecer e quando o valor muda; depois
// para. "Reduzir movimento" é tratado no CSS da onda.
export function useMovimentoTemporario(chave: string | null) {
  const [parada, definirParada] = useState<string | null>(null);
  useEffect(() => {
    if (chave === null) return;
    definirParada(null);
    const tempo = setTimeout(() => definirParada(chave), duracaoDoMovimento);
    return () => clearTimeout(tempo);
  }, [chave]);
  return chave !== null && parada !== chave;
}

function BateriasDoCartao({ fonte }: { fonte?: FonteDeRegistros }) {
  const estilos = useEstilos();
  const celular = useLayoutDeCelular();
  // Uma só leitura do diário: a frase e as baterias saem dela. Registro
  // importado pode vir sem peso_final (bateria sem valor com registros na
  // lista), então a frase vale só sem registro nenhum.
  const leitura = useRegistrosDoDiario(fonte);
  const valor = useMemo(() => {
    if (leitura.estado !== 'pronto') return undefined;
    try {
      return calcularBateriaPrincipal(
        leitura.registros,
        diaLocalDe(new Date()),
      );
    } catch {
      // Dado inválido no cálculo vira falha, sem baterias (como no hook).
      return undefined;
    }
  }, [leitura]);
  const semNenhumRegistro =
    leitura.estado === 'pronto' && leitura.registros.length === 0;
  const leve = valor === undefined || valor === 'sem-valor' ? null : valor.leve;
  const pesado =
    valor === undefined || valor === 'sem-valor' ? null : valor.pesado;
  const emMovimento = useMovimentoTemporario(
    valor === undefined ? null : `${leve}/${pesado}`,
  );
  // Carregando ou falha: as baterias não aparecem (decisões de 03 e 04/12).
  // Sem registros: baterias sem valor e a frase do D-08.
  if (valor === undefined) return null;
  return (
    <View style={estilos.bateriasEFrase}>
      <View style={estilos.baterias}>
        <Bateria
          tipo="leve"
          percentual={leve}
          tamanho="cartao"
          emMovimento={emMovimento}
        />
        <Bateria
          tipo="pesado"
          percentual={pesado}
          tamanho="cartao"
          emMovimento={emMovimento}
        />
      </View>
      {valor === 'sem-valor' && semNenhumRegistro && (
        <Text
          style={[
            estilos.semRegistros,
            !celular && estilos.semRegistrosNoComputador,
          ]}
        >
          {nenhumRegistroGuardado}
        </Text>
      )}
    </View>
  );
}

type Props = { fonte?: FonteDeRegistros };

// Cartão "Seu diário em duas baterias" (guia, p. 11 e 19; caderno do D-01;
// bateria no tamanho "cartão", decisão 14 da #157).
export function CartaoDoDiario({ fonte }: Props) {
  const estilos = useEstilos();
  const celular = useLayoutDeCelular();
  const titulo = (
    <Text
      role="heading"
      aria-level={2}
      style={[estilos.titulo, !celular && estilos.tituloNoComputador]}
    >
      Seu diário em duas baterias
    </Text>
  );
  const frase = (
    <Text style={[estilos.frase, !celular && estilos.fraseNoComputador]}>
      Um retrato das escolhas e vivências que você guardou aqui.
    </Text>
  );
  if (celular) {
    return (
      <View style={estilos.cartao}>
        <View style={estilos.topoDoCelular}>
          {titulo}
          <Caderno largura={120} />
        </View>
        {frase}
        <BateriasDoCartao fonte={fonte} />
      </View>
    );
  }
  return (
    <View style={[estilos.cartao, estilos.cartaoNoComputador]}>
      <View style={[estilos.textos, estilos.textosNoComputador]}>
        {titulo}
        {frase}
        <Caderno largura={320} />
      </View>
      <BateriasDoCartao fonte={fonte} />
    </View>
  );
}
