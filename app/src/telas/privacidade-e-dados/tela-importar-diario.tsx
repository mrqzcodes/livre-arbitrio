import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { validarArquivo } from '@livre-arbitrio/dominio';
import { repositorioDoApp } from '../../dados/repositorio-do-app';
import type { RepositorioDoDiario } from '../../dados/repositorio';
import { Botao } from '../../ui/botao';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { useLayoutDeCelular } from '../../ui/layout';
import {
  aviso,
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { escolherArquivoJson, type ArquivoEscolhido } from './escolher-arquivo';
import { PaginaInterna } from './pagina-interna';
import { PainelDeResultado } from './painel-de-resultado';
import { textos } from './textos';

// Limite do arquivo, conferido em bytes antes de ler e de `JSON.parse`: um
// arquivo enorme travaria a aba. O texto de um registro tem até 5000
// caracteres (cerca de 20 KB no pior caso em UTF-8), então 50 MB comporta
// milhares de registros no tamanho máximo e dezenas de milhares nos comuns.
export const LIMITE_DE_BYTES_DO_ARQUIVO = 50 * 1024 * 1024;

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    texto: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    textoNoComputador: { fontSize: tamanhoDeTexto.texto.computador },
    resultado: { gap: espaco.p12 },
    contagens: {
      gap: espaco.p8,
      paddingVertical: aviso.paddingVertical,
      paddingHorizontal: aviso.paddingHorizontal,
      borderRadius: raio.grande,
      backgroundColor: paleta.painel,
    },
    linhaDaContagem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: espaco.p12,
    },
    numero: { fontWeight: '600', textAlign: 'right' },
  }),
);

type Props = {
  repositorio?: Pick<RepositorioDoDiario, 'importarArquivo'>;
  // O seletor entra por parâmetro só para os testes.
  escolher?: () => Promise<ArquivoEscolhido | null>;
};

type Contagens = { entraram: number; ja_existiam: number; recusados: number };

type Resultado =
  | { tipo: 'concluida'; contagens: Contagens }
  | { tipo: 'naoReconhecido' }
  | { tipo: 'falha' };

// Confere o tamanho, lê, converte e valida. Devolve o arquivo válido ou `null`
// quando o arquivo não é um diário reconhecido. Erro de leitura sobe.
async function lerDiarioValido(arquivo: ArquivoEscolhido) {
  if (arquivo.size > LIMITE_DE_BYTES_DO_ARQUIVO) return null;
  const conteudo = await arquivo.text();
  let valor: unknown;
  try {
    valor = JSON.parse(conteudo);
  } catch {
    return null;
  }
  const validacao = validarArquivo(valor);
  return validacao.valido ? validacao.arquivo : null;
}

// Único ponto que trata falha de leitura ou de gravação de um arquivo válido.
// O erro não é mostrado nem registrado: pode trazer conteúdo do diário.
function resultadoDaFalha(): Resultado {
  return { tipo: 'falha' };
}

// Importar diário (PD-03; D-06). Arquivo inválido não grava nada.
export function TelaImportarDiario({
  repositorio = repositorioDoApp,
  escolher = escolherArquivoJson,
}: Props) {
  const estilos = useEstilos();
  const celular = useLayoutDeCelular();
  const [resultado, definirResultado] = useState<Resultado | null>(null);
  const [tentativa, definirTentativa] = useState(0);
  const [conferindo, definirConferindo] = useState(false);
  // A guarda é um ref: dois toques antes da nova renderização não iniciam duas
  // importações.
  const emAndamento = useRef(false);

  async function escolherEImportar() {
    if (emAndamento.current) return;
    emAndamento.current = true;
    try {
      // Cancelar o seletor não muda nada na tela.
      const arquivo = await escolher();
      if (arquivo === null) return;
      definirConferindo(true);
      definirResultado(null);
      let novo: Resultado;
      try {
        const diario = await lerDiarioValido(arquivo);
        novo =
          diario === null
            ? { tipo: 'naoReconhecido' }
            : {
                tipo: 'concluida',
                contagens: await repositorio.importarArquivo(diario),
              };
      } catch {
        novo = resultadoDaFalha();
      }
      definirTentativa((numero) => numero + 1);
      definirResultado(novo);
      definirConferindo(false);
    } finally {
      emAndamento.current = false;
    }
  }

  const estiloDoTexto = [estilos.texto, !celular && estilos.textoNoComputador];
  const rotuloDoBotao = conferindo
    ? textos.conferindoOArquivo
    : resultado?.tipo === 'naoReconhecido'
      ? textos.escolherOutroArquivo
      : textos.escolherArquivo;

  return (
    <PaginaInterna titulo={textos.importar}>
      <Text style={estiloDoTexto}>{textos.textoDeImportar}</Text>
      <Botao
        rotulo={rotuloDoBotao}
        icone="importar"
        ocupado={conferindo}
        aoPressionar={escolherEImportar}
      />
      {/* A região de status fica sempre na página e o resultado entra nela com
          uma chave nova a cada tentativa, como no exportar. */}
      <View role="status">
        {resultado?.tipo === 'concluida' ? (
          <View key={tentativa} style={estilos.resultado}>
            <PainelDeResultado
              icone="feito"
              titulo={textos.importacaoConcluida}
            />
            <View style={estilos.contagens}>
              {(
                [
                  [textos.entraram, resultado.contagens.entraram],
                  [textos.jaEstavam, resultado.contagens.ja_existiam],
                  [textos.recusados, resultado.contagens.recusados],
                ] as const
              ).map(([nome, quantidade]) => (
                <View key={nome} style={estilos.linhaDaContagem}>
                  <Text style={estiloDoTexto}>{nome}</Text>
                  <Text style={[...estiloDoTexto, estilos.numero]}>
                    {quantidade}
                  </Text>
                </View>
              ))}
            </View>
            {resultado.contagens.recusados > 0 ? (
              <Text style={estiloDoTexto}>{textos.explicacaoDosRecusados}</Text>
            ) : null}
            <Text style={estiloDoTexto}>{textos.nadaDoQueEstavaMudou}</Text>
          </View>
        ) : null}
      </View>
      {resultado?.tipo === 'naoReconhecido' ? (
        <View key={tentativa} role="alert">
          <PainelDeResultado
            icone="alerta"
            corDoIcone="erro"
            titulo={textos.arquivoNaoReconhecido}
            texto={textos.precisaSerDiarioExportado}
          />
        </View>
      ) : null}
      {resultado?.tipo === 'falha' ? (
        <View key={tentativa} role="alert">
          <PainelDeResultado
            icone="alerta"
            corDoIcone="erro"
            titulo={textos.diarioNaoImportado}
            texto={textos.nadaMudou}
          />
        </View>
      ) : null}
    </PaginaInterna>
  );
}
