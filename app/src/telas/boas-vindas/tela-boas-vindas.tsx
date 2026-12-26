import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { RepositorioDoDiario } from '../../dados/repositorio';
import { areaSegura } from '../../ui/area-segura';
import { Aviso } from '../../ui/aviso';
import { Bateria } from '../../ui/bateria';
import { Botao } from '../../ui/botao';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Icone } from '../../ui/icone';
import { semAnelDoNavegador } from '../../ui/interacao';
import { useLayoutDeCelular } from '../../ui/layout';
import { Logo } from '../../ui/logo';
import { useTema } from '../../ui/tema';
import {
  boasVindas,
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from '../../ui/tokens';
import {
  consumirAvisoDeDiarioApagado,
  comecarOUso,
  haAvisoDeApagado,
} from './estado';
import { textos } from './textos';

const useEstilos = criarEstilosDoTema((paleta) =>
  StyleSheet.create({
    rolagem: { flexGrow: 1 },
    pagina: {
      width: '100%',
      maxWidth: boasVindas.larguraDaColuna,
      alignSelf: 'center',
      padding: espaco.p16,
      gap: espaco.p16,
    },
    paginaNoComputador: { paddingVertical: espaco.p32 },
    logo: { alignSelf: 'flex-start' },
    titulo: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.tituloDaPagina.celular,
      fontWeight: '700',
    },
    tituloNoComputador: { fontSize: tamanhoDeTexto.tituloDaPagina.computador },
    abertura: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    lista: { gap: espaco.p16 },
    listaEmColunas: { flexDirection: 'row', flexWrap: 'wrap' },
    ponto: { flexDirection: 'row', gap: espaco.p12 },
    pontoEmColunas: { width: '47%', flexGrow: 1 },
    quadro: {
      width: boasVindas.quadroDoIcone,
      height: boasVindas.quadroDoIcone,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: raio.grande,
      backgroundColor: paleta.painel,
    },
    baterias: { flexDirection: 'row', gap: espaco.p4 },
    textoDoPonto: { flex: 1, gap: espaco.p4 },
    tituloDoPonto: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: boasVindas.tituloDoPonto,
      fontWeight: '700',
    },
    fraseDoPonto: {
      color: paleta.textoDeApoio,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: boasVindas.fraseDoPonto,
      lineHeight: boasVindas.alturaDeLinhaDoPonto,
    },
  }),
);

type IconeDoPonto = (typeof textos.pontos)[number]['icone'];

function Quadro({ icone }: { icone: IconeDoPonto }) {
  const estilos = useEstilos();
  const { cores } = useTema();
  return (
    <View aria-hidden style={estilos.quadro}>
      {icone === 'baterias' ? (
        <View style={estilos.baterias}>
          <Bateria
            tipo="leve"
            percentual={boasVindas.nivelDaIlustracao.leve}
            tamanho="compacto"
            emMovimento={false}
            ilustracao
          />
          <Bateria
            tipo="pesado"
            percentual={boasVindas.nivelDaIlustracao.pesado}
            tamanho="compacto"
            emMovimento={false}
            ilustracao
          />
        </View>
      ) : (
        <Icone nome={icone} cor={cores.texto} />
      )}
    </View>
  );
}

// Atraso, em ms, entre o foco no h1 e o texto do aviso (faixa de 100 a 300).
const atrasoDoAnuncio = 200;

type Props = {
  repositorio: Pick<RepositorioDoDiario, 'gravarPreferencia'>;
};

// Boas-vindas (D-07, PU-01): tela própria, sem cabeçalho, menu nem faixa das
// baterias. A marca de vista só é gravada quando a pessoa toca em "Começar".
export function TelaBoasVindas({ repositorio }: Props) {
  const estilos = useEstilos();
  const celular = useLayoutDeCelular();
  const web = Platform.OS === 'web';
  const titulo = useRef<ComponentRef<typeof Text>>(null);
  // A guarda é um ref: dois toques antes da nova renderização não gravam duas
  // vezes. Não volta a false: depois do toque a pessoa sempre segue adiante.
  const emAndamento = useRef(false);
  // O aviso é lido uma vez e consumido ao ser mostrado.
  const [comAviso] = useState(haAvisoDeApagado);
  useEffect(() => {
    consumirAvisoDeDiarioApagado();
  }, []);
  useEffect(() => {
    if (!web) return;
    (titulo.current as unknown as HTMLElement | null)?.focus();
  }, [web]);
  // A região de status nasce vazia e recebe o texto depois do foco no h1: um
  // texto que já nasce na região, no mesmo desenho do foco, pode não ser
  // anunciado pelo leitor de tela. Até lá, o mesmo aviso aparece fora dela, só para
  // os olhos: nada desce quando o da região chega (VF-24).
  const [textoDoAviso, definirTextoDoAviso] = useState<string | null>(null);
  useEffect(() => {
    if (!comAviso) return;
    const espera = setTimeout(
      () => definirTextoDoAviso(textos.apagado),
      atrasoDoAnuncio,
    );
    return () => clearTimeout(espera);
  }, [comAviso]);

  async function comecar() {
    if (emAndamento.current) return;
    emAndamento.current = true;
    try {
      await repositorio.gravarPreferencia('boas_vindas_vista', true);
    } catch {
      // Sem a marca, as boas-vindas voltam na próxima abertura; a pessoa não
      // fica presa. O erro não vai a log.
    }
    comecarOUso();
  }

  return (
    <View style={areaSegura}>
      <ScrollView
        contentContainerStyle={estilos.rolagem}
        keyboardShouldPersistTaps="handled"
      >
        <View
          role="main"
          style={[estilos.pagina, !celular && estilos.paginaNoComputador]}
        >
          {comAviso ? (
            <View>
              {textoDoAviso ? null : (
                <View aria-hidden>
                  <Aviso icone="feito" texto={textos.apagado} />
                </View>
              )}
              <View accessible role="status">
                {textoDoAviso ? (
                  <Aviso icone="feito" texto={textoDoAviso} />
                ) : null}
              </View>
            </View>
          ) : null}
          <View style={estilos.logo}>
            <Logo
              decorativa
              altura={
                celular ? boasVindas.logo.celular : boasVindas.logo.computador
              }
            />
          </View>
          <Text
            ref={titulo}
            {...(web ? ({ tabIndex: -1 } as object) : {})}
            role="heading"
            aria-level={1}
            style={[
              estilos.titulo,
              !celular && estilos.tituloNoComputador,
              web ? semAnelDoNavegador : null,
            ]}
          >
            {textos.titulo}
          </Text>
          <Text style={estilos.abertura}>{textos.abertura}</Text>
          <View
            role="list"
            style={[estilos.lista, !celular && estilos.listaEmColunas]}
          >
            {textos.pontos.map((ponto) => (
              <View
                key={ponto.titulo}
                role="listitem"
                style={[estilos.ponto, !celular && estilos.pontoEmColunas]}
              >
                <Quadro icone={ponto.icone} />
                <View style={estilos.textoDoPonto}>
                  <Text style={estilos.tituloDoPonto}>{ponto.titulo}</Text>
                  <Text style={estilos.fraseDoPonto}>{ponto.frase}</Text>
                </View>
              </View>
            ))}
          </View>
          <Aviso texto={textos.aviso} destaque />
          <Botao rotulo={textos.botao} aoPressionar={comecar} />
        </View>
      </ScrollView>
    </View>
  );
}
