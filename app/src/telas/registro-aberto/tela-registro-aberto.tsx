import {
  dataDoRetorno,
  ordenarEmocoes,
  ordenarPilares,
} from '@livre-arbitrio/dominio';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { diaLocalDe } from '../../dados/dia-local';
import type { Registro } from '../../dados/repositorio';
import { repositorioDoApp } from '../../dados/repositorio-do-app';
import { AvisoDeApoio, deveMostrarAvisoDeApoio } from '../../ui/aviso-de-apoio';
import { BotaoVoltar } from '../../ui/botao-voltar';
import { Botao } from '../../ui/botao';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { iconeDoPilar } from '../../ui/seletor-de-pilar-e-parte';
import {
  espaco,
  familiaDeFonte,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import {
  consumirAvisoDeApagado,
  PainelDeAviso,
} from '../diario/aviso-de-apagado';
import { useRegistrosDoDiario } from '../diario/use-registros-do-diario';
import {
  rotuloDaEmocao,
  rotuloDaParte,
} from '../registro/tela-revisar-registro';
import {
  CaixaDaAnotacao,
  CartaoLigado,
  LinhaDeInformacao,
  PesoDoRegistro,
  TituloDaPagina,
  TituloDeSecao,
} from './blocos';
import { diaEHoraCompletos, nomesDoTipo } from './formatar';
import type {
  Ligacao,
  PapelDaLigacao,
  RegistroAberto,
} from './montar-registro-aberto';
import { LinkDeAcao } from './link-de-acao';
import {
  hrefDaConfirmacao,
  hrefDaConfirmacaoDoPedido,
  hrefDoRegistro,
  hrefDoRetorno,
  useVoltar,
} from './rotas';
import {
  avisoDoPedidoApagado,
  prazoAte,
  retornoEm,
  rotuloAguardando,
  rotuloApagarPedidoLink,
  rotuloResponder,
  rotuloResponderAntes,
  rotuloSemRetorno,
  textoDoPedidoApagado,
} from './textos-do-pedido';
import {
  useRegistroNaLeitura,
  type FonteDoRegistroNaTela,
} from './use-registro-aberto';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    pagina: {
      width: '100%',
      maxWidth: 640,
      paddingHorizontal: espaco.p16,
      paddingBottom: espaco.p24,
      gap: espaco.p16,
    },
    corpo: { gap: espaco.p16 },
    cabecalho: { gap: espaco.p4 },
    dia: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    grupo: { gap: espaco.p8 },
    acoes: { gap: espaco.p8 },
  }),
);

const titulosDasLigacoes: Record<PapelDaLigacao, string> = {
  retorno_desta_escolha: 'Retorno desta escolha',
  escolha_deste_retorno: 'Escolha deste retorno',
  continuacao_de: 'Continuação de',
  continua_em: 'Continua em',
};

type Props = {
  id: string | undefined;
  origem: string;
  via?: string;
  repositorio?: FonteDoRegistroNaTela;
};

export function CabecalhoDoRegistro({
  registro,
  aoLado,
  refocar,
}: {
  registro: Registro;
  aoLado?: boolean;
  refocar?: string | null;
}) {
  const estilos = useEstilos();
  return (
    <View style={estilos.cabecalho}>
      <TituloDaPagina
        texto={nomesDoTipo[registro.tipo]}
        aoLado={aoLado}
        refocar={refocar}
      />
      <Text style={estilos.dia}>{diaEHoraCompletos(registro)}</Text>
    </View>
  );
}

// Registro aberto (D-03). Só mostra: não há campo nem ação que mude texto,
// pilares ou emoções. A única ação é "Apagar registro", que abre a confirmação;
// os cartões ligados só abrem o outro registro.
export function TelaRegistroAberto({
  id,
  origem,
  via,
  repositorio = repositorioDoApp,
}: Props) {
  const estilos = useEstilos();
  const roteador = useRouter();
  // Aviso de depois de apagar o pedido (D-04): o painel não recebe foco (o
  // foco vai ao título). Vem do painel global (padrão da MD-02) e é pego ao ganhar o foco:
  // tanto na tela nova (sem histórico) quanto na que volta do histórico. Sai
  // quando a tela perde o foco.
  // Cada volta do histórico a esta tela lê as marcas do pedido de novo.
  const [leituras, definirLeituras] = useState(0);
  const primeiroFoco = useRef(true);
  const [aviso, definirAviso] = useState<string | null>(null);
  const leitura = useRegistroNaLeitura(
    id,
    useRegistrosDoDiario(repositorio),
    repositorio,
    leituras,
  );
  const voltar = useVoltar(origem as Href);
  useFocusEffect(
    useCallback(() => {
      if (primeiroFoco.current) primeiroFoco.current = false;
      else definirLeituras((leituraAtual) => leituraAtual + 1);
      definirAviso(consumirAvisoDeApagado(avisoDoPedidoApagado));
      return () => definirAviso(null);
    }, []),
  );
  const ausente = leitura.estado === 'ausente';
  useFocusEffect(
    useCallback(() => {
      // Registro que não existe mais (por exemplo, a página aberta de novo
      // depois de apagar): volta à lista de origem. Atrás da folha do retorno,
      // espera ela fechar: a rota a trocar é a deste registro.
      if (ausente) roteador.replace(origem as Href);
    }, [ausente, roteador, origem]),
  );
  if (leitura.estado !== 'pronto') return null;

  const { aberto } = leitura;
  return (
    <View style={estilos.pagina}>
      {aviso ? <PainelDeAviso texto={aviso} /> : null}
      <BotaoVoltar aoPressionar={voltar} />
      <CabecalhoDoRegistro registro={aberto.dados.registro} refocar={aviso} />
      <CorpoDoRegistro aberto={aberto} origem={origem} via={via} />
    </View>
  );
}

// Do texto a "Apagar registro": igual na tela própria e ao lado da lista.
export function CorpoDoRegistro({
  aberto,
  origem,
  via,
  nivelDosTitulos,
}: {
  aberto: RegistroAberto;
  origem: string;
  via?: string;
  nivelDosTitulos?: 2 | 3;
}) {
  const estilos = useEstilos();
  const roteador = useRouter();
  const { registro, pilares, emocoes } = aberto.dados;
  const { id } = registro;
  const partes = ordenarPilares(pilares);
  const sentimentos = ordenarEmocoes(emocoes);
  const { situacao } = aberto;
  const hoje = diaLocalDe(new Date());
  const prazo =
    registro.tipo === 'escolha'
      ? (registro.data_retorno ??
        (registro.prazo_retorno
          ? dataDoRetorno(registro.dia_local, registro.prazo_retorno)
          : null))
      : null;
  const pedidoAberto =
    (situacao === 'antes_do_prazo' || situacao === 'aguardando') && !!prazo;
  const apagarPedido = pedidoAberto ? (
    <LinkDeAcao
      rotulo={rotuloApagarPedidoLink}
      tom="apagar"
      href={hrefDaConfirmacaoDoPedido({ id, origem, via })}
    />
  ) : null;

  return (
    <View style={estilos.corpo}>
      <CaixaDaAnotacao texto={registro.texto} />
      {deveMostrarAvisoDeApoio(registro) ? (
        <AvisoDeApoio nivel={nivelDosTitulos} />
      ) : null}
      <View style={estilos.grupo}>
        {partes.map(({ pilar, parte }) => (
          <LinhaDeInformacao
            key={`${pilar}/${parte}`}
            icone={iconeDoPilar[pilar] ?? 'pilares'}
            textos={[rotuloDaParte(pilar, parte)]}
          />
        ))}
        {sentimentos.length > 0 ? (
          <LinhaDeInformacao
            icone="lotus"
            textos={sentimentos.map((sentimento) =>
              rotuloDaEmocao(
                sentimento.emocao,
                sentimento.intensidade ?? undefined,
              ),
            )}
          />
        ) : null}
        {situacao === 'antes_do_prazo' && prazo ? (
          <LinhaDeInformacao
            icone="calendario"
            textos={[retornoEm(prazo, hoje)]}
          />
        ) : null}
        {situacao === 'aguardando' && prazo ? (
          <LinhaDeInformacao
            icone="ampulheta"
            textos={[rotuloAguardando, prazoAte(prazo, hoje)]}
          />
        ) : null}
        {situacao === 'sem_retorno' ? (
          <LinhaDeInformacao
            icone="semRetorno"
            textos={[rotuloSemRetorno, textoDoPedidoApagado]}
          />
        ) : null}
      </View>
      {situacao === 'antes_do_prazo' && pedidoAberto ? (
        <View style={estilos.acoes}>
          <LinkDeAcao rotulo={rotuloResponderAntes} href={hrefDoRetorno(id)} />
          {apagarPedido}
        </View>
      ) : null}
      {situacao === 'aguardando' && pedidoAberto ? (
        <View style={estilos.acoes}>
          <Botao
            rotulo={rotuloResponder}
            aoPressionar={() => roteador.push(hrefDoRetorno(id))}
          />
          {apagarPedido}
        </View>
      ) : null}
      <PesoDoRegistro
        pesoFinal={registro.peso_final}
        nivelDoTitulo={nivelDosTitulos}
      />
      {aberto.ligacoes.map((ligacao: Ligacao) => (
        <View
          key={`${ligacao.papel}-${ligacao.dados.registro.id}`}
          style={estilos.grupo}
        >
          <TituloDeSecao
            texto={titulosDasLigacoes[ligacao.papel]}
            nivel={nivelDosTitulos}
          />
          <CartaoLigado
            dados={ligacao.dados}
            papel={titulosDasLigacoes[ligacao.papel]}
            href={hrefDoRegistro({
              id: ligacao.dados.registro.id,
              origem,
              via: id,
            })}
          />
        </View>
      ))}
      <Botao
        rotulo="Apagar registro"
        icone="apagar"
        variante="apagar"
        aoPressionar={() =>
          roteador.push(hrefDaConfirmacao({ id, origem, via }))
        }
      />
    </View>
  );
}
