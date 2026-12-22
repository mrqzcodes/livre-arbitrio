import { CATALOGO } from '@livre-arbitrio/dominio';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { FonteDeRegistros } from '../../dados/bateria-principal';
import { diaLocalDe } from '../../dados/dia-local';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Icone } from '../../ui/icone';
import { estiloDeFoco, useInteracao } from '../../ui/interacao';
import { iconeDoPilar } from '../../ui/seletor-de-pilar-e-parte';
import { useTema } from '../../ui/tema';
import { FaixaDaLeitura, useLeituraDaFaixa } from '../../ui/faixa-ligada';
import { useLayoutDeCelular } from '../../ui/layout';
import { TituloDaArea } from '../../ui/titulo-da-area';
import {
  alvoMinimo,
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { useRegistrosDoDiario } from '../diario/use-registros-do-diario';
import { bateriasDosPilares } from './baterias-dos-pilares';
import { textos } from './textos';
import {
  usePilaresVisiveis,
  type RepositorioDosPilares,
} from './use-pilares-visiveis';

const tamanhoDoIcone = espaco.p24;
const larguraDaDivisoria = 1;
// Onde começa o nome do pilar: ícone, espaço, divisória e espaço. As pílulas
// e a frase de pilar vazio se alinham a ele (prancha D-08).
const recuoDoNome =
  tamanhoDoIcone + espaco.p12 + larguraDaDivisoria + espaco.p12;

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    apoio: {
      paddingHorizontal: espaco.p16,
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    lista: { paddingHorizontal: espaco.p16, paddingTop: espaco.p16 },
    item: {
      paddingVertical: espaco.p8,
      borderBottomWidth: 1,
      borderBottomColor: paleta.linha,
    },
    linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.p12 },
    divisoria: {
      width: larguraDaDivisoria,
      height: espaco.p24,
      backgroundColor: paleta.linha,
    },
    nome: {
      flex: 1,
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.tituloDeSecao.celular,
      fontWeight: '600',
    },
    baixo: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: espaco.p8,
      paddingLeft: recuoDoNome,
      paddingBottom: espaco.p8,
    },
    pilula: {
      paddingHorizontal: espaco.p12,
      paddingVertical: espaco.p4,
      borderRadius: raio.pilula,
      borderWidth: 1,
    },
    pilulaLeve: {
      borderColor: paleta.liquidoLeve,
      backgroundColor: paleta.fundoDaPilulaLeve,
    },
    pilulaPesado: {
      borderColor: paleta.liquidoPesado,
      backgroundColor: paleta.fundoDaPilulaPesado,
    },
    textoDaPilula: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    semRegistros: {
      paddingLeft: recuoDoNome,
      paddingBottom: espaco.p8,
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
  }),
);

function Cadeado({
  pilar,
  aberto,
  aoAlternar,
}: {
  pilar: string;
  aberto: boolean;
  aoAlternar: () => void;
}) {
  const { cores } = useTema();
  const { focado, sobre, eventos } = useInteracao();
  return (
    <Pressable
      role="button"
      // Nome fixo; o estado vai em aria-pressed (decisão do Eli, 15/12/2026).
      accessibilityLabel={textos.nomeDoCadeado(pilar)}
      aria-pressed={aberto}
      onPress={aoAlternar}
      {...eventos}
      style={[
        {
          width: alvoMinimo,
          height: alvoMinimo,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: raio.media,
        },
        sobre && { backgroundColor: cores.painel },
        estiloDeFoco(cores, focado),
      ]}
    >
      <Icone
        nome={aberto ? 'cadeadoAberto' : 'cadeado'}
        cor={cores.texto}
        tamanho={24}
      />
    </Pressable>
  );
}

type Props = {
  fonte?: FonteDeRegistros;
  repositorio?: RepositorioDosPilares;
};

// Área Pilares (PV-01; guia, p. 14; D-08): os sete pilares com cadeado
// fechado por padrão. Abrir mostra Leve e Pesado do pilar; sem registros, a
// frase do D-08. Enquanto os registros carregam, ou se a leitura falha, o
// aberto não mostra baterias nem texto (como Meu diário).
export function TelaPilares({ fonte, repositorio }: Props) {
  const estilos = useEstilos();
  const celular = useLayoutDeCelular();
  const { cores } = useTema();
  const leitura = useRegistrosDoDiario(fonte);
  // No computador a faixa fica acima do título: a tela e a faixa entram juntas,
  // na primeira leitura, para nada se deslocar (VF-20). No celular não há
  // faixa (decisão do Eli, 18/12/2026).
  const leituraDaFaixa = useLeituraDaFaixa(!celular, fonte);
  const { visiveis, alternar } = usePilaresVisiveis(repositorio);
  const baterias = useMemo(() => {
    if (leitura.estado !== 'pronto') return null;
    try {
      return bateriasDosPilares(leitura.registros, diaLocalDe(new Date()));
    } catch {
      return null;
    }
  }, [leitura]);
  if (!celular && leituraDaFaixa.estado === 'carregando') return null;
  return (
    <View>
      {celular ? null : <FaixaDaLeitura leitura={leituraDaFaixa} />}
      <TituloDaArea titulo={textos.titulo} />
      <Text style={estilos.apoio}>{textos.apoio}</Text>
      <View style={estilos.lista}>
        {CATALOGO.pilares.map((pilar) => {
          const aberto = visiveis.includes(pilar.codigo);
          const valor = baterias?.[pilar.codigo];
          return (
            <View key={pilar.codigo} style={estilos.item}>
              <View style={estilos.linha}>
                <Icone
                  nome={iconeDoPilar[pilar.codigo] ?? 'pilares'}
                  cor={cores.texto}
                  tamanho={tamanhoDoIcone}
                />
                <View aria-hidden style={estilos.divisoria} />
                <Text style={estilos.nome}>{pilar.nome}</Text>
                <Cadeado
                  pilar={pilar.nome}
                  aberto={aberto}
                  aoAlternar={() => alternar(pilar.codigo)}
                />
              </View>
              {aberto && valor === null ? (
                <Text style={estilos.semRegistros}>
                  {textos.pilarSemRegistros}
                </Text>
              ) : null}
              {aberto && valor ? (
                <View style={estilos.baixo}>
                  <View style={[estilos.pilula, estilos.pilulaLeve]}>
                    <Text style={estilos.textoDaPilula}>
                      {textos.leve(valor.leve)}
                    </Text>
                  </View>
                  <View style={[estilos.pilula, estilos.pilulaPesado]}>
                    <Text style={estilos.textoDaPilula}>
                      {textos.pesado(valor.pesado)}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}
