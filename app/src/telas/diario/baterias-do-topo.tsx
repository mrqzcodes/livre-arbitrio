import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import {
  SEM_VALOR,
  type BateriaPrincipal,
} from '../../dados/bateria-principal';
import { Bateria, type TipoDeBateria } from '../../ui/bateria';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { ritmo, useMovimentoReduzido } from '../../ui/movimento';
import {
  curva,
  deslocamento,
  diario,
  duracao,
  espaco,
  familiaDeFonte,
  tamanhoDaBateria,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';

// Texto aprovado do D-08 (C-04).
const nenhumRegistroGuardado = 'Nenhum registro guardado ainda.';

const nomes: Record<TipoDeBateria, string> = { leve: 'Leve', pesado: 'Pesado' };
const tipos = ['leve', 'pesado'] as const;

const { baterias, bateriasNoTitulo } = diario;
const alturaDaBateria =
  tamanhoDaBateria.topo.altura + tamanhoDaBateria.topo.terminalAltura;

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    painel: {
      // Já ocupa o lugar enquanto o diário é lido: nada salta quando as baterias
      // chegam.
      minHeight:
        baterias.respiroDeCima + alturaDaBateria + baterias.respiroDeBaixo,
      paddingTop: baterias.respiroDeCima,
      paddingBottom: baterias.respiroDeBaixo,
      paddingHorizontal: espaco.p16,
      rowGap: espaco.p16,
      borderBottomLeftRadius: baterias.raio,
      borderBottomRightRadius: baterias.raio,
      backgroundColor: paleta.painel,
    },
    lado: { flexDirection: 'row', columnGap: espaco.p16 },
    medida: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'flex-end',
      columnGap: baterias.entreBateriaENumero,
    },
    // Em 320 px, "100%" não cabe em metade da tela: o lado cheio fica maior.
    medidaCheia: { flex: baterias.proporcaoDoLadoCheio },
    // No protótipo a bateria tem uma coluna mais larga que ela; em telas
    // estreitas, a folga some primeiro.
    colunaDaBateria: {
      flexBasis: baterias.colunaDaBateria,
      flexShrink: 1,
      minWidth: tamanhoDaBateria.topo.largura,
      alignItems: 'flex-start',
    },
    numero: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: baterias.numero,
      lineHeight: baterias.numero,
      fontWeight: '600',
      letterSpacing: baterias.entreLetrasDoNumero,
      fontVariant: ['tabular-nums'],
    },
    nome: {
      color: paleta.textoDeApoio,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: baterias.nome,
    },
    frase: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    noTitulo: { flexDirection: 'row', columnGap: bateriasNoTitulo.entreElas },
    noTituloMedida: {
      flexDirection: 'row',
      alignItems: 'center',
      columnGap: bateriasNoTitulo.entreDesenhoETexto,
    },
    noTituloNumero: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: bateriasNoTitulo.texto,
      fontWeight: '600',
      fontVariant: ['tabular-nums'],
    },
  }),
);

const doTipo = (valor: BateriaPrincipal, tipo: TipoDeBateria) =>
  valor === SEM_VALOR ? null : valor[tipo];
const comPorcento = (percentual: number | null) =>
  percentual === null ? '—' : `${percentual}%`;

// O número conta junto com o nível: os dois leem o mesmo valor.
function Numero({
  nivel,
  doZero,
  enchimento,
}: {
  nivel: number;
  doZero: boolean;
  enchimento: SharedValue<number>;
}) {
  const estilos = useEstilos();
  const [visivel, definirVisivel] = useState(doZero ? 0 : nivel);
  useAnimatedReaction(
    () => Math.round(nivel * enchimento.value),
    (atual, anterior) => {
      if (atual !== anterior) scheduleOnRN(definirVisivel, atual);
    },
  );
  return <Text style={estilos.numero}>{comPorcento(visivel)}</Text>;
}

function Medida({
  tipo,
  percentual,
  doZero,
  enchimento,
  emMovimento,
}: {
  tipo: TipoDeBateria;
  percentual: number | null;
  doZero: boolean;
  enchimento: SharedValue<number>;
  emMovimento: boolean;
}) {
  const estilos = useEstilos();
  return (
    <View
      // O leitor de tela lê só o valor final; o que conta é visual.
      accessible
      role="img"
      aria-label={`${nomes[tipo]}${percentual === null ? ': sem registros' : ` ${percentual}%`}`}
      style={[estilos.medida, percentual === 100 && estilos.medidaCheia]}
    >
      <View style={estilos.colunaDaBateria}>
        <Bateria
          ilustracao
          tipo={tipo}
          percentual={percentual}
          tamanho="topo"
          emMovimento={emMovimento}
          enchimento={enchimento}
        />
      </View>
      <View aria-hidden>
        {percentual === null ? (
          <Text style={estilos.numero}>{comPorcento(null)}</Text>
        ) : (
          <Numero nivel={percentual} doZero={doZero} enchimento={enchimento} />
        )}
        <Text style={estilos.nome}>{nomes[tipo]}</Text>
      </View>
    </View>
  );
}

function Medidas({
  valor,
  enche,
  emMovimento,
}: {
  valor: BateriaPrincipal;
  enche: boolean;
  emMovimento: boolean;
}) {
  const estilos = useEstilos();
  const reduzido = useMovimentoReduzido();
  const [doZero] = useState(enche && !reduzido);
  const enchimento = useSharedValue(doZero ? 0 : 1);
  useEffect(() => {
    enchimento.value = withTiming(
      1,
      ritmo(duracao.nivel, curva.nivel, reduzido),
    );
  }, [enchimento, reduzido]);
  return (
    <View style={estilos.lado}>
      {tipos.map((tipo) => (
        <Medida
          key={tipo}
          tipo={tipo}
          percentual={doTipo(valor, tipo)}
          doZero={doZero}
          enchimento={enchimento}
          emMovimento={emMovimento}
        />
      ))}
    </View>
  );
}

type Props = {
  // Sem valor enquanto lê: só o painel, no tamanho final.
  valor: BateriaPrincipal | undefined;
  semRegistros: boolean;
  // Ao abrir o diário as baterias enchem do zero.
  enche: boolean;
  emMovimento: boolean;
};

// As baterias abrem o diário (redesenho, V1), com o número grande ao lado.
export function BateriasDoTopo({
  valor,
  semRegistros,
  enche,
  emMovimento,
}: Props) {
  const estilos = useEstilos();
  return (
    <View testID="baterias-do-topo" style={estilos.painel}>
      {valor === undefined ? null : (
        <Medidas valor={valor} enche={enche} emMovimento={emMovimento} />
      )}
      {semRegistros ? (
        <Text style={estilos.frase}>{nenhumRegistroGuardado}</Text>
      ) : null}
    </View>
  );
}

// Baterias pequenas ao lado do título, conforme as grandes saem com a rolagem
// (redesenho, V1). `recolhimento` vai de 0 (no topo) a 1. São a repetição visual
// das grandes: o leitor de tela lê só aquelas.
export function BateriasNoTitulo({
  valor,
  recolhimento,
}: {
  valor: BateriaPrincipal;
  recolhimento: SharedValue<number>;
}) {
  const estilos = useEstilos();
  const reduzido = useMovimentoReduzido();
  const estilo = useAnimatedStyle(() => ({
    opacity: recolhimento.value,
    transform: [
      {
        translateY: reduzido
          ? 0
          : deslocamento.bateriasNoTitulo * (1 - recolhimento.value),
      },
    ],
  }));
  return (
    <Animated.View
      aria-hidden
      testID="baterias-no-titulo"
      style={[estilos.noTitulo, estilo]}
    >
      {tipos.map((tipo) => (
        <View key={tipo} style={estilos.noTituloMedida}>
          <Bateria
            ilustracao
            tipo={tipo}
            percentual={doTipo(valor, tipo)}
            tamanho="compacto"
            emMovimento={false}
          />
          <Text style={estilos.noTituloNumero}>
            {comPorcento(doTipo(valor, tipo))}
          </Text>
        </View>
      ))}
    </Animated.View>
  );
}
