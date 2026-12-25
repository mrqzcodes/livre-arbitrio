import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import {
  SEM_VALOR,
  type BateriaPrincipal,
} from '../../dados/bateria-principal';
import { Bateria, type TipoDeBateria } from '../../ui/bateria';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { useMovimentoReduzido } from '../../ui/movimento';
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
import { useValorQueConta } from '../../ui/valor-que-conta';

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
    painelReto: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
    lado: { flexDirection: 'row', columnGap: espaco.p16 },
    medida: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'flex-end',
      columnGap: baterias.entreBateriaENumero,
    },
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

// Abaixo de zero: bateria sem valor, com o traço no lugar do número.
const semNivel = -1;

export type Assentar = {
  valor: BateriaPrincipal;
  // De onde o nível sai ao nascer; sem ela, já nasce no valor.
  partida?: BateriaPrincipal;
  espera: number;
};

// Ao abrir o diário as baterias enchem do zero.
export const vazias = { leve: 0, pesado: 0 };

const andamento = { tempo: duracao.nivel, forma: curva.nivel };

// Em 320 px, "100%" não cabe em metade da tela: o lado cheio fica maior. Muda junto
// com o nível, para a bateria do lado não saltar; ao abrir, já nasce certo.
function useEstiloDoLado(
  { valor, partida, espera }: Assentar,
  tipo: TipoDeBateria,
) {
  const proporcaoDoLado = (valorDasBaterias: BateriaPrincipal) =>
    doTipo(valorDasBaterias, tipo) === 100 ? baterias.proporcaoDoLadoCheio : 1;
  const { valor: proporcao } = useValorQueConta(
    proporcaoDoLado(valor),
    proporcaoDoLado(partida && partida !== vazias ? partida : valor),
    { ...andamento, espera },
  );
  return useAnimatedStyle(() => ({ flexGrow: proporcao.value }));
}

// O nível e o número de uma bateria, juntos, até o valor novo (redesenho, "Volta ao
// diário"). O número que aparece nunca é inventado: sem registros é o traço, também
// enquanto o primeiro registro não chega.
function useNivel({ valor, partida, espera }: Assentar, tipo: TipoDeBateria) {
  const percentual = doTipo(valor, tipo);
  const destino = percentual ?? semNivel;
  const { valor: nivel, visivel } = useValorQueConta(
    destino,
    partida ? (doTipo(partida, tipo) ?? semNivel) : destino,
    { ...andamento, espera },
  );
  const numero = percentual === null || visivel < 0 ? null : visivel;
  return { percentual, nivel, numero };
}

function Medida({
  tipo,
  emMovimento,
  ...assentar
}: Assentar & { tipo: TipoDeBateria; emMovimento: boolean }) {
  const estilos = useEstilos();
  const reduzido = useMovimentoReduzido();
  const { percentual, nivel, numero } = useNivel(assentar, tipo);
  const estiloDoLado = useEstiloDoLado(assentar, tipo);
  return (
    <Animated.View
      // O leitor de tela lê só o valor final; o que conta é visual.
      accessible
      role="img"
      aria-label={`${nomes[tipo]}${percentual === null ? ': sem registros' : ` ${percentual}%`}`}
      style={[estilos.medida, estiloDoLado]}
    >
      <View style={estilos.colunaDaBateria}>
        <Bateria
          ilustracao
          tipo={tipo}
          percentual={percentual}
          tamanho="topo"
          emMovimento={emMovimento}
          enchimento={reduzido ? undefined : nivel}
        />
      </View>
      <View aria-hidden>
        <Text style={estilos.numero}>{comPorcento(numero)}</Text>
        <Text style={estilos.nome}>{nomes[tipo]}</Text>
      </View>
    </Animated.View>
  );
}

type Props = {
  // Sem valor enquanto lê: só o painel, no tamanho final.
  baterias: Assentar | undefined;
  semRegistros: boolean;
  emMovimento: boolean;
  // Sem os cantos de baixo: a coluna da lista, ao lado do registro (protótipo).
  reto?: boolean;
};

// As baterias abrem o diário (redesenho, V1), com o número grande ao lado.
export function BateriasDoTopo({
  baterias: assentar,
  semRegistros,
  emMovimento,
  reto = false,
}: Props) {
  const estilos = useEstilos();
  return (
    <View
      testID="baterias-do-topo"
      style={[estilos.painel, reto && estilos.painelReto]}
    >
      {assentar === undefined ? null : (
        <View style={estilos.lado}>
          {tipos.map((tipo) => (
            <Medida
              key={tipo}
              tipo={tipo}
              emMovimento={emMovimento}
              {...assentar}
            />
          ))}
        </View>
      )}
      {semRegistros ? (
        <Text style={estilos.frase}>{nenhumRegistroGuardado}</Text>
      ) : null}
    </View>
  );
}

function MedidaNoTitulo({
  tipo,
  ...assentar
}: Assentar & { tipo: TipoDeBateria }) {
  const estilos = useEstilos();
  const { numero } = useNivel(assentar, tipo);
  return (
    <View style={estilos.noTituloMedida}>
      <Bateria
        ilustracao
        tipo={tipo}
        percentual={numero}
        tamanho="compacto"
        emMovimento={false}
      />
      <Text style={estilos.noTituloNumero}>{comPorcento(numero)}</Text>
    </View>
  );
}

// Baterias pequenas ao lado do título, conforme as grandes saem com a rolagem
// (redesenho, V1). `recolhimento` vai de 0 (no topo) a 1. São a repetição visual
// das grandes: o leitor de tela lê só aquelas.
export function BateriasNoTitulo({
  baterias: assentar,
  recolhimento,
}: {
  baterias: Assentar;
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
        <MedidaNoTitulo key={tipo} tipo={tipo} {...assentar} />
      ))}
    </Animated.View>
  );
}
