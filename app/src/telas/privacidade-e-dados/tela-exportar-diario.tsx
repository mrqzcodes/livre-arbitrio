import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { repositorioDoApp } from '../../dados/repositorio-do-app';
import { diaLocalDe } from '../../dados/dia-local';
import type { RepositorioDoDiario } from '../../dados/repositorio';
import { Botao } from '../../ui/botao';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Icone } from '../../ui/icone';
import { useLayoutDeCelular } from '../../ui/layout';
import { useTema } from '../../ui/tema';
import {
  espaco,
  familiaDeFonte,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { baixarArquivo } from './baixar-arquivo';
import { PaginaInterna } from './pagina-interna';
import { PainelDeResultado } from './painel-de-resultado';
import { textos } from './textos';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    texto: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    textoNoComputador: { fontSize: tamanhoDeTexto.texto.computador },
    grupoDoNome: { gap: espaco.p4 },
    linhaDoNome: { flexDirection: 'row', alignItems: 'center', gap: espaco.p8 },
    nome: {
      flexShrink: 1,
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    nomeNoComputador: { fontSize: tamanhoDeTexto.texto.computador },
  }),
);

type Props = {
  repositorio?: Pick<RepositorioDoDiario, 'exportarDiario'>;
  // Relógio e download entram por parâmetro só para os testes.
  agora?: () => Date;
  baixar?: (conteudo: string, nome: string) => void;
};

// Nome do arquivo com o dia do aparelho (horário local, não UTC).
export const nomeDoArquivo = (data: Date) =>
  `livre-arbitrio-diario-${diaLocalDe(data)}.json`;

const msAteAProximaMeiaNoite = (data: Date) =>
  new Date(data.getFullYear(), data.getMonth(), data.getDate() + 1).getTime() -
  data.getTime();

const relogio = () => new Date();

type Resultado = { tipo: 'ok'; nome: string } | { tipo: 'erro' };

// Exportar diário (PD-02; D-06). Sucesso quer dizer arquivo gerado e download
// iniciado: o navegador não informa se o arquivo foi salvo.
export function TelaExportarDiario({
  repositorio = repositorioDoApp,
  agora = relogio,
  baixar = baixarArquivo,
}: Props) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const celular = useLayoutDeCelular();
  const [nome, definirNome] = useState(() => nomeDoArquivo(agora()));
  const [resultado, definirResultado] = useState<Resultado | null>(null);
  const [tentativa, definirTentativa] = useState(0);
  const [gerando, definirGerando] = useState(false);
  // A guarda é um ref: dois toques antes da nova renderização não baixam duas vezes.
  const emAndamento = useRef(false);

  // O nome mostrado acompanha a virada do dia com a página aberta.
  useEffect(() => {
    const agoraMesmo = agora();
    const temporizador = setTimeout(
      () => definirNome(nomeDoArquivo(agora())),
      msAteAProximaMeiaNoite(agoraMesmo) + 1000,
    );
    return () => clearTimeout(temporizador);
  }, [nome, agora]);

  async function baixarOArquivo() {
    if (emAndamento.current) return;
    emAndamento.current = true;
    definirGerando(true);
    definirResultado(null);
    // Um só instante para o nome mostrado, o do arquivo, a data de exportação
    // e a mensagem.
    const instante = agora();
    const nomeNoToque = nomeDoArquivo(instante);
    definirNome(nomeNoToque);
    let novo: Resultado;
    try {
      const arquivo = await repositorio.exportarDiario(instante.toISOString());
      baixar(JSON.stringify(arquivo), nomeNoToque);
      novo = { tipo: 'ok', nome: nomeNoToque };
    } catch {
      // O erro não é mostrado nem registrado: pode trazer conteúdo do diário.
      novo = { tipo: 'erro' };
    }
    definirTentativa((tentativaAtual) => tentativaAtual + 1);
    definirResultado(novo);
    definirGerando(false);
    emAndamento.current = false;
  }

  const estiloDoTexto = [estilos.texto, !celular && estilos.textoNoComputador];

  return (
    <PaginaInterna titulo={textos.exportar}>
      <Text style={estiloDoTexto}>{textos.textoDeExportar}</Text>
      <PainelDeResultado icone="cadeado" texto={textos.avisoDaSenha} />
      <View style={estilos.grupoDoNome}>
        <Text style={estiloDoTexto}>{textos.rotuloDoNomeDoArquivo}</Text>
        <View style={estilos.linhaDoNome}>
          <Icone nome="arquivo" cor={cores.texto} />
          <Text style={[estilos.nome, !celular && estilos.nomeNoComputador]}>
            {nome}
          </Text>
        </View>
      </View>
      <Botao
        rotulo={textos.baixarArquivo}
        icone="exportar"
        ocupado={gerando}
        aoPressionar={baixarOArquivo}
      />
      {/* A região de status fica sempre na página e o resultado entra nela com
          uma chave nova a cada tentativa: o leitor de tela anuncia também
          quando o mesmo resultado se repete. O erro é um alerta remontado do
          mesmo jeito (ver tentativaDoErro em campo-de-texto.tsx). */}
      <View role="status">
        {resultado?.tipo === 'ok' ? (
          <View key={tentativa}>
            <PainelDeResultado
              icone="feito"
              titulo={textos.arquivoGerado}
              texto={textos.procure(resultado.nome)}
            />
          </View>
        ) : null}
      </View>
      {resultado?.tipo === 'erro' ? (
        <View key={tentativa} role="alert">
          <PainelDeResultado
            icone="alerta"
            corDoIcone="erro"
            titulo={textos.arquivoNaoGerado}
            texto={textos.nadaMudou}
          />
        </View>
      ) : null}
    </PaginaInterna>
  );
}
