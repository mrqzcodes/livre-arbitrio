import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Icone, type NomeDoIcone } from '../../ui/icone';
import { useLayoutDeCelular } from '../../ui/layout';
import { useTema } from '../../ui/tema';
import {
  aviso,
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    painel: {
      gap: espaco.p12,
      paddingVertical: aviso.paddingVertical,
      paddingHorizontal: aviso.paddingHorizontal,
      borderRadius: raio.grande,
      backgroundColor: paleta.painel,
    },
    linhaDoTitulo: { flexDirection: 'row', gap: espaco.p12 },
    corpo: { flex: 1, gap: espaco.p4 },
    texto: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    textoNoComputador: { fontSize: tamanhoDeTexto.texto.computador },
    titulo: { fontWeight: '600' },
  }),
);

type Props = {
  icone: NomeDoIcone;
  // Só o ícone leva a cor do erro; o texto fica na cor do texto, porque no
  // escuro a terracota sobre o painel cai a 4,0:1 (D-06, "Tamanhos e cores").
  corDoIcone?: 'texto' | 'erro';
  titulo?: string;
  texto?: string;
  // Conteúdo abaixo do título, ainda dentro do painel (importação concluída).
  children?: ReactNode;
};

// Painel da página Exportar (D-06): ícone, título opcional e texto, em serifada.
export function PainelDeResultado({
  icone,
  corDoIcone = 'texto',
  titulo,
  texto,
  children,
}: Props) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const celular = useLayoutDeCelular();
  const estiloDoTexto = [estilos.texto, !celular && estilos.textoNoComputador];
  return (
    <View style={estilos.painel}>
      <View style={estilos.linhaDoTitulo}>
        <Icone
          nome={icone}
          cor={corDoIcone === 'erro' ? cores.erro : cores.texto}
          tamanho={aviso.icone}
        />
        <View style={estilos.corpo}>
          {titulo ? (
            <Text style={[estiloDoTexto, estilos.titulo]}>{titulo}</Text>
          ) : null}
          {texto ? <Text style={estiloDoTexto}>{texto}</Text> : null}
        </View>
      </View>
      {children}
    </View>
  );
}
