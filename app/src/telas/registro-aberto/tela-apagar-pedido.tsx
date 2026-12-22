import { podeReceberRetorno } from '@livre-arbitrio/dominio';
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
import { apagarRascunhos } from '../registro/rascunhos';
import { ResumoDoRegistro, Texto, TituloDaPagina } from './blocos';
import { hrefDoRegistro, useVoltar } from './rotas';
import {
  avisoDoPedidoApagado,
  botaoApagarPedido,
  erroAoApagarPedido,
  frasesDaConfirmacaoDoPedido,
  tituloDaConfirmacaoDoPedido,
} from './textos-do-pedido';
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
    'listarRegistros' | 'listarMarcas' | 'apagarPedidoDeRetorno'
  >;
};

// Confirmação de apagar o pedido de retorno (ER-03; D-04), no padrão da
// confirmação de apagar do D-03. Só o pedido sai: a escolha fica como está.
// Depois de apagar, volta à escolha aberta, que mostra o aviso. Na falha, mostra
// a mensagem aprovada e libera o botão; o erro não vai a log (pode carregar
// conteúdo de registro).
export function TelaApagarPedido({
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
  const aEscolha = id ? hrefDoRegistro({ id, origem, via }) : (origem as Href);
  const cancelar = useVoltar(aEscolha);
  const situacao =
    leitura.estado === 'pronto' ? leitura.aberto.situacao : undefined;
  const aceita = situacao !== undefined && podeReceberRetorno(situacao);
  useEffect(() => {
    if (leitura.estado === 'ausente') roteador.replace(origem as Href);
    // Escolha que não pede mais retorno (pedido já apagado, retorno feito) ou
    // registro de outro tipo: não há pedido a apagar.
    else if (leitura.estado === 'pronto' && !aceita) roteador.replace(aEscolha);
  }, [leitura.estado, aceita, roteador, origem, aEscolha]);
  if (leitura.estado !== 'pronto' || !id || !aceita) return null;

  async function apagar() {
    if (emAndamento.current || !id) return;
    emAndamento.current = true;
    definirApagando(true);
    definirFalhou(false);
    try {
      await repositorio.apagarPedidoDeRetorno(id);
    } catch {
      emAndamento.current = false;
      definirApagando(false);
      definirFalhou(true);
      return;
    }
    // Sem pedido não há retorno: o que a pessoa começou a responder também sai.
    apagarRascunhos([id]);
    definirAvisoDeApagado(avisoDoPedidoApagado);
    // Com histórico, volta à escolha aberta que já está na pilha (ela relê ao
    // ganhar o foco); sem histórico, abre a escolha. Nunca empilha outra cópia.
    if (roteador.canGoBack()) roteador.back();
    else roteador.replace(aEscolha);
  }

  return (
    <View style={estilos.pagina}>
      <TituloDaPagina texto={tituloDaConfirmacaoDoPedido} />
      <ResumoDoRegistro dados={leitura.aberto.dados} />
      <View style={estilos.frases}>
        {frasesDaConfirmacaoDoPedido.map((frase) => (
          <Texto key={frase} texto={frase} />
        ))}
      </View>
      {falhou ? (
        <MensagemDeErro id="erro-ao-apagar" texto={erroAoApagarPedido} alerta />
      ) : null}
      <View style={estilos.botoes}>
        <Botao rotulo="Cancelar" aoPressionar={cancelar} />
        <Botao
          rotulo={botaoApagarPedido}
          variante="apagar"
          ocupado={apagando}
          aoPressionar={apagar}
        />
      </View>
    </View>
  );
}
