import { StyleSheet, Text, View } from 'react-native';
import type { RegistroCompleto } from '../../dados/repositorio';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Icone } from '../../ui/icone';
import { useLayoutDeCelular } from '../../ui/layout';
import { useTema } from '../../ui/tema';
import {
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { textoSemAnotacao } from '../registro/tela-revisar-registro';
import { iconeDoRegistro } from '../registro-aberto/blocos';
import { escolhaDeOrigem } from './textos';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    painel: {
      flexDirection: 'row',
      gap: espaco.p12,
      padding: espaco.p12,
      borderRadius: raio.media,
      backgroundColor: paleta.painel,
    },
    corpo: { flex: 1, minWidth: 0, gap: espaco.p4 },
    nome: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
      fontWeight: '700',
    },
    texto: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    nomeNoComputador: { fontSize: tamanhoDeTexto.texto.computador },
    textoNoComputador: { fontSize: tamanhoDeTexto.texto.computador },
    semAnotacao: {
      color: paleta.textoDeApoio,
      fontFamily: familiaDeFonte.semSerifa,
    },
  }),
);

// A escolha de origem, no painel: ícone, "Sua escolha de <data>" e o texto
// entre aspas. Só mostra; a escolha não muda.
export function EscolhaDeOrigem({
  dados,
  hoje,
}: {
  dados: RegistroCompleto;
  hoje: string;
}) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const celular = useLayoutDeCelular();
  const texto = (dados.registro.texto ?? '').trim();
  return (
    <View style={estilos.painel}>
      <Icone nome={iconeDoRegistro(dados)} cor={cores.texto} tamanho={24} />
      <View style={estilos.corpo}>
        <Text style={[estilos.nome, !celular && estilos.nomeNoComputador]}>
          {escolhaDeOrigem(dados.registro.dia_local, hoje)}
        </Text>
        <Text
          style={[
            estilos.texto,
            !celular && estilos.textoNoComputador,
            texto === '' && estilos.semAnotacao,
          ]}
        >
          {texto === '' ? textoSemAnotacao : `“${texto}”`}
        </Text>
      </View>
    </View>
  );
}
