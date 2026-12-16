import { useRouter, type Href } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Aviso } from '../../ui/aviso';
import { Botao } from '../../ui/botao';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import type { PreferenciaDeTema } from '../../ui/preferencia-de-tema';
import { GrupoDeOpcoesUnicas } from '../../ui/selecao';
import { useNoCliente } from '../../ui/layout';
import { useTema } from '../../ui/tema';
import { TituloDaArea } from '../../ui/titulo-da-area';
import {
  espaco,
  familiaDeFonte,
  painel,
  raio,
  tamanhoDeTexto,
} from '../../ui/tokens';
import { LinhaDoAparelho } from './linha-do-aparelho';
import { rotasDePrivacidade } from './rotas';
import { textos } from './textos';
import { useInstalado } from './use-instalado';

const idDaAjuda = 'ajuda-da-aparencia';

const useEstilos = criarEstilosDoTema((paleta) =>
  StyleSheet.create({
    pagina: { width: '100%', maxWidth: 640 },
    conteudo: {
      paddingHorizontal: espaco.p16,
      paddingBottom: espaco.p24,
      gap: espaco.p16,
    },
    grupo: {
      backgroundColor: paleta.painel,
      borderRadius: raio.grande,
      overflow: 'hidden',
    },
    tituloDoGrupo: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.tituloDeSecao.celular,
      fontWeight: painel.pesoDoTitulo,
      padding: espaco.p16,
    },
    aparencia: {
      backgroundColor: paleta.painel,
      borderRadius: raio.grande,
      padding: painel.padding,
      gap: espaco.p12,
    },
    tituloDaAparencia: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.tituloDeSecao.celular,
      fontWeight: painel.pesoDoTitulo,
    },
    ajuda: {
      color: paleta.textoDeApoio,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
  }),
);

const opcoesDeTema: { valor: PreferenciaDeTema; rotulo: string }[] = [
  { valor: 'automatico', rotulo: textos.automatico },
  { valor: 'claro', rotulo: textos.claro },
  { valor: 'escuro', rotulo: textos.escuro },
];

// Privacidade e dados (D-06, PD-01): aviso, Neste aparelho, Aparência e apagar.
// Termos e política entram com o C-05; as permissões da IA, na 1b.
export function TelaPrivacidadeEDados() {
  const noCliente = useNoCliente();
  const estilos = useEstilos();
  const roteador = useRouter();
  const { preferencia, definirPreferencia } = useTema();
  const instalado = useInstalado();
  const abrir = (caminho: string) => () => roteador.push(caminho as Href);
  // Só no cliente: o HTML estático não pode levar atributo style (CSP), e o foco
  // no título e as cores do tema vêm de estilo por componente.
  if (!noCliente) return null;
  return (
    <View style={estilos.pagina}>
      <TituloDaArea titulo={textos.titulo} focar />
      <View style={estilos.conteudo}>
        <Aviso texto={textos.aviso} />
        <View style={estilos.grupo}>
          <Text role="heading" aria-level={2} style={estilos.tituloDoGrupo}>
            {textos.grupoDoAparelho}
          </Text>
          <LinhaDoAparelho
            icone="exportar"
            nome={textos.exportar}
            aoPressionar={abrir(rotasDePrivacidade.exportar)}
          />
          <LinhaDoAparelho
            icone="importar"
            nome={textos.importar}
            aoPressionar={abrir(rotasDePrivacidade.importar)}
          />
          {instalado ? (
            <LinhaDoAparelho icone="celular" nome={textos.instalado} feita />
          ) : (
            <LinhaDoAparelho
              icone="celular"
              nome={textos.instalar}
              aoPressionar={abrir(rotasDePrivacidade.instalar)}
            />
          )}
        </View>
        <View style={estilos.aparencia}>
          <Text role="heading" aria-level={2} style={estilos.tituloDaAparencia}>
            {textos.grupoDaAparencia}
          </Text>
          <Text nativeID={idDaAjuda} style={estilos.ajuda}>
            {textos.ajudaDaAparencia}
          </Text>
          <GrupoDeOpcoesUnicas
            nome={textos.grupoDaAparencia}
            opcoes={opcoesDeTema}
            valor={preferencia}
            aoMudar={definirPreferencia}
            descritoPor={idDaAjuda}
          />
        </View>
        <Botao
          rotulo={textos.apagar}
          icone="apagar"
          variante="apagarContorno"
          aoPressionar={abrir(rotasDePrivacidade.apagar)}
        />
      </View>
    </View>
  );
}
