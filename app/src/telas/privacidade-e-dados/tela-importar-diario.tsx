import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { validarArquivo } from '@livre-arbitrio/dominio';
import { repositorioDoApp } from '../../dados/repositorio-do-app';
import type { RepositorioDoDiario } from '../../dados/repositorio';
import { Botao } from '../../ui/botao';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { useLayoutDeCelular } from '../../ui/layout';
import {
  espaco,
  familiaDeFonte,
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
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    textoNoComputador: { fontSize: tamanhoDeTexto.texto.computador },
    linhaDaContagem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: espaco.p12,
      paddingTop: espaco.p8,
      borderTopWidth: 1,
      borderTopColor: paleta.linha,
    },
    rotuloDaContagem: { flexShrink: 1 },
    numero: { fontWeight: '600', textAlign: 'right' },
  }),
);

type Props = {
  repositorio?: Pick<
    RepositorioDoDiario,
    'importarArquivo' | 'lerIdentificadorDoDiario'
  >;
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
  let conteudoLido: unknown;
  try {
    conteudoLido = JSON.parse(conteudo);
  } catch {
    return null;
  }
  const validacao = validarArquivo(conteudoLido);
  return validacao.valido ? validacao.arquivo : null;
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
    // Sem `await` antes: o navegador só abre o seletor dentro do toque. Com
    // uma importação em andamento, o botão nem abre o seletor.
    if (emAndamento.current) return;
    const arquivo = await escolher();
    // Um seletor que nunca resolve não trava nada: a guarda só liga aqui.
    if (arquivo === null || emAndamento.current) return;
    emAndamento.current = true;
    try {
      definirConferindo(true);
      definirResultado(null);
      let novoResultado: Resultado;
      try {
        // Antes de ler o arquivo: apagar o diário daqui até gravar cancela a
        // importação. Falha na leitura é falha da importação.
        const diarioVisto = await repositorio.lerIdentificadorDoDiario();
        const diario = await lerDiarioValido(arquivo);
        novoResultado =
          diario === null
            ? { tipo: 'naoReconhecido' }
            : {
                tipo: 'concluida',
                contagens: await repositorio.importarArquivo(
                  diario,
                  diarioVisto,
                ),
              };
      } catch {
        // Falha de leitura ou de gravação de um arquivo válido. O erro não é
        // mostrado nem registrado: pode trazer conteúdo do diário.
        novoResultado = { tipo: 'falha' };
      }
      definirTentativa((numero) => numero + 1);
      definirResultado(novoResultado);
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
          <View key={tentativa}>
            <PainelDeResultado
              icone="feito"
              titulo={textos.importacaoConcluida}
            >
              {(
                [
                  [textos.entraram, resultado.contagens.entraram],
                  [textos.jaEstavam, resultado.contagens.ja_existiam],
                  [textos.recusados, resultado.contagens.recusados],
                ] as const
              ).map(([nome, quantidade]) => (
                <View key={nome} style={estilos.linhaDaContagem}>
                  <Text style={[...estiloDoTexto, estilos.rotuloDaContagem]}>
                    {nome}
                  </Text>
                  <Text style={[...estiloDoTexto, estilos.numero]}>
                    {quantidade}
                  </Text>
                </View>
              ))}
              <Text style={estiloDoTexto}>
                {resultado.contagens.recusados > 0
                  ? `${textos.explicacaoDosRecusados} `
                  : ''}
                {textos.nadaDoQueEstavaMudou}
              </Text>
            </PainelDeResultado>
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
            titulo={textos.falhaAoImportar}
          />
        </View>
      ) : null}
    </PaginaInterna>
  );
}
