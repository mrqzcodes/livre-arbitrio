import { useRouter, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { repositorioDoApp } from '../../dados/repositorio-do-app';
import type { RepositorioDoDiario } from '../../dados/repositorio';
import { Botao } from '../../ui/botao';
import { MensagemDeErro } from '../../ui/mensagem-de-erro';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { espaco } from '../../ui/tokens';
import { definirAvisoDeApagado } from '../diario/aviso-de-apagado';
import { avisarRegistroApagado } from '../diario/volta-ao-diario';
import { apagarRascunhos, desligarContinuacao } from '../registro/rascunhos';
import { ResumoDoRegistro, Texto, TituloDaPagina } from './blocos';
import {
  botoesDeApagar,
  erroAoApagarRegistro,
  frasesDaConfirmacao,
  textoDoApagado,
  titulosDaConfirmacao,
} from './frases';
import { hrefDoRegistro, origemPadrao, useVoltar } from './rotas';
import { useRegistroAberto } from './use-registro-aberto';

const useEstilos = criarEstilosDoTema(() =>
  StyleSheet.create({
    pagina: {
      width: '100%',
      maxWidth: 640,
      // O respiro do título das outras telas (TituloDaArea).
      paddingTop: espaco.p16,
      paddingHorizontal: espaco.p16,
      paddingBottom: espaco.p24,
      gap: espaco.p16,
    },
    frases: { gap: espaco.p16 },
    botoes: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p12 },
  }),
);

type Props = {
  id: string | undefined;
  origem: string;
  via?: string;
  repositorio?: Pick<
    RepositorioDoDiario,
    'listarRegistros' | 'listarMarcas' | 'apagarRegistro'
  >;
};

// Confirmação de apagar (D-03; guia, p. 17). Sem "Voltar": "Cancelar" volta ao
// registro sem apagar nada. Depois de apagar, volta à lista de onde o registro
// foi aberto, ou a Meu diário se o registro de onde a pessoa veio também foi
// apagado, e a lista mostra o painel do que foi apagado.
export function TelaApagarRegistro({
  id,
  origem,
  via,
  repositorio = repositorioDoApp,
}: Props) {
  const estilos = useEstilos();
  const roteador = useRouter();
  const leitura = useRegistroAberto(id, repositorio);
  const [apagando, definirApagando] = useState(false);
  const [falhou, definirFalhou] = useState(false);
  // A guarda é um ref: dois toques antes da nova renderização não apagam duas vezes.
  const emAndamento = useRef(false);
  const cancelar = useVoltar(
    id ? hrefDoRegistro({ id, origem, via }) : (origem as Href),
  );
  useEffect(() => {
    if (leitura.estado === 'ausente') roteador.replace(origem as Href);
  }, [leitura.estado, roteador, origem]);
  if (leitura.estado !== 'pronto' || !id) return null;

  const { aberto } = leitura;
  const { tipo } = aberto.dados.registro;

  async function apagar() {
    if (emAndamento.current || !id) return;
    emAndamento.current = true;
    definirApagando(true);
    definirFalhou(false);
    let apagados: string[];
    try {
      apagados = await repositorio.apagarRegistro(id);
    } catch {
      // Nada foi apagado: a pessoa continua na confirmação com a mensagem
      // aprovada, e o erro não vai a log (pode carregar conteúdo de registro).
      emAndamento.current = false;
      definirApagando(false);
      definirFalhou(true);
      return;
    }
    // O retorno que a pessoa começou a responder sai com a escolha.
    apagarRascunhos([id, ...apagados]);
    desligarContinuacao([id, ...apagados]);
    if (apagados.length > 0) {
      definirAvisoDeApagado(textoDoApagado(tipo, apagados.length));
      avisarRegistroApagado(apagados);
    }
    // Se o registro de onde a pessoa veio também foi apagado, a lista de
    // origem não faz mais sentido: vai a Meu diário.
    const destino = via && apagados.includes(via) ? origemPadrao : origem;
    roteador.replace(destino as Href);
  }

  return (
    <View style={estilos.pagina}>
      <TituloDaPagina texto={titulosDaConfirmacao[tipo]} />
      <ResumoDoRegistro dados={aberto.dados} />
      <View style={estilos.frases}>
        {frasesDaConfirmacao(aberto).map((frase) => (
          <Texto key={frase} texto={frase} />
        ))}
      </View>
      {falhou ? (
        <MensagemDeErro
          id="erro-ao-apagar"
          texto={erroAoApagarRegistro}
          alerta
        />
      ) : null}
      <View style={estilos.botoes}>
        <Botao rotulo="Cancelar" aoPressionar={cancelar} />
        <Botao
          rotulo={botoesDeApagar[tipo]}
          variante="apagar"
          ocupado={apagando}
          aoPressionar={apagar}
        />
      </View>
    </View>
  );
}
