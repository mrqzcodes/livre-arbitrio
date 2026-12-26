import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useLarguraDaJanela } from '../../ui/largura-da-janela';
import { ritmo, useMovimentoReduzido } from '../../ui/movimento';
import { curva, deslocamento, diario, duracao, espaco } from '../../ui/tokens';
import { idDoTituloAoLado } from '../registro-aberto/blocos';
import {
  CabecalhoDoRegistro,
  CorpoDoRegistro,
} from '../registro-aberto/tela-registro-aberto';
import { avisoDoPedidoApagado } from '../registro-aberto/textos-do-pedido';
import {
  useRegistroNaLeitura,
  type FonteDasMarcas,
} from '../registro-aberto/use-registro-aberto';
import { consumirAvisoDeApagado, PainelDeAviso } from './aviso-de-apagado';
import type { EstadoDosRegistros } from './use-registros-do-diario';

const { margem, respiroDeCima, larguraDoTexto } = diario.ladoALado;

const estilos = StyleSheet.create({
  coluna: { flex: 1 },
  conteudo: { paddingTop: respiroDeCima, paddingBottom: espaco.p24 },
  registro: { width: '100%', maxWidth: larguraDoTexto, gap: espaco.p16 },
});

// Uma parte do registro escolhido, que entra com fade e um deslocamento curto.
// `parada` só vale ao nascer: a parte já aparece no lugar.
function Entra({ parada, children }: { parada: boolean; children: ReactNode }) {
  const reduzido = useMovimentoReduzido();
  const entrada = useSharedValue(parada || reduzido ? 1 : 0);
  useEffect(() => {
    entrada.value = withTiming(
      1,
      ritmo(duracao.registroAoLado, curva.saida, reduzido),
    );
  }, [entrada, reduzido]);
  const estilo = useAnimatedStyle(() => ({
    opacity: entrada.value,
    transform:
      entrada.value === 1
        ? []
        : [{ translateX: deslocamento.registroAoLado * (1 - entrada.value) }],
  }));
  return (
    <Animated.View testID="registro-que-entra" style={estilo}>
      {children}
    </Animated.View>
  );
}

type Props = {
  id: string;
  leitura: EstadoDosRegistros;
  fonteDasMarcas: FonteDasMarcas;
  origem: string;
  via?: string;
};

// O registro aberto ao lado da lista (redesenho, C1): o mesmo do D-03, sem "Voltar",
// porque a lista continua à vista.
export function RegistroAoLado({
  id,
  leitura,
  fonteDasMarcas,
  origem,
  via,
}: Props) {
  const margemDosLados = Math.min(
    margem.maxima,
    useLarguraDaJanela() * margem.parteDaJanela,
  );
  const lido = useRegistroNaLeitura(id, leitura, fonteDasMarcas);
  const pronto = lido.estado === 'pronto';
  // O registro que abre a coluna já nasce no lugar: só o escolhido depois entra.
  const [mostrou, definirMostrou] = useState(false);
  useEffect(() => {
    if (pronto) definirMostrou(true);
  }, [pronto]);
  const rolador = useRef<ComponentRef<typeof ScrollView>>(null);
  // Com o foco no título, o leitor de tela já o lê ali: a área se cala enquanto ele
  // está lá. O foco chega antes de a página ser pintada, e o anúncio não sai (VF-23).
  // Na troca, o título focado pode sair da página sem avisar que perdeu o foco.
  const [anuncia, definirAnuncia] = useState(true);
  useLayoutEffect(() => {
    rolador.current?.scrollTo({ y: 0, animated: false });
    definirAnuncia(true);
  }, [id]);
  // "Pedido de retorno apagado." (D-04): vale para o registro que estava aberto.
  const [aviso, definirAviso] = useState<{ id: string; texto: string }>();
  useLayoutEffect(() => {
    const texto = consumirAvisoDeApagado(avisoDoPedidoApagado);
    definirAviso(texto ? { id, texto } : undefined);
  }, [id]);
  if (!pronto) return null;

  const { aberto } = lido;
  const avisoDeste = aviso?.id === id ? aviso.texto : null;
  return (
    <ScrollView
      ref={rolador}
      testID="registro-ao-lado"
      role="region"
      aria-labelledby={idDoTituloAoLado}
      style={estilos.coluna}
      contentContainerStyle={[
        estilos.conteudo,
        { paddingHorizontal: margemDosLados },
      ]}
    >
      <View style={estilos.registro}>
        {avisoDeste ? <PainelDeAviso texto={avisoDeste} /> : null}
        {/* Só o tipo, o dia e a hora são anunciados na troca: o foco fica na lista, e
            o registro inteiro a cada escolha seria longo demais. */}
        <View
          aria-live={anuncia ? 'polite' : 'off'}
          onFocus={() => definirAnuncia(false)}
          onBlur={() => definirAnuncia(true)}
        >
          <Entra key={id} parada={!mostrou}>
            <CabecalhoDoRegistro
              registro={aberto.dados.registro}
              aoLado
              refocar={avisoDeste}
            />
          </Entra>
        </View>
        <Entra key={id} parada={!mostrou}>
          <CorpoDoRegistro
            aberto={aberto}
            origem={origem}
            via={via}
            nivelDosTitulos={3}
          />
        </Entra>
      </View>
    </ScrollView>
  );
}
