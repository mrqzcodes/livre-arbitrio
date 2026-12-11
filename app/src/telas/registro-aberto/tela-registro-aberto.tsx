import { ordenarEmocoes, ordenarPilares } from '@livre-arbitrio/dominio';
import { useRouter, type Href } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { repositorioDoApp } from '../../dados/repositorio-do-app';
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
  rotuloDaEmocao,
  rotuloDaParte,
  diaPorExtenso,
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
import type { Ligacao, PapelDaLigacao } from './montar-registro-aberto';
import { hrefDaConfirmacao, hrefDoRegistro } from './rotas';
import {
  useRegistroAberto,
  type FonteDoRegistroAberto,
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
    cabecalho: { gap: espaco.p4 },
    dia: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    grupo: { gap: espaco.p8 },
  }),
);

const titulosDasLigacoes: Record<PapelDaLigacao, string> = {
  retorno_desta_escolha: 'Retorno desta escolha',
  escolha_deste_retorno: 'Escolha deste retorno',
  continuacao_de: 'Continuação de',
  continua_em: 'Continua em',
};

// Voltar à tela anterior; sem histórico (página aberta direto), vai para o
// fallback.
export function useVoltar(fallback: Href) {
  const roteador = useRouter();
  return () =>
    roteador.canGoBack() ? roteador.back() : roteador.replace(fallback);
}

type Props = {
  id: string | undefined;
  origem: string;
  via?: string;
  repositorio?: FonteDoRegistroAberto;
};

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
  const leitura = useRegistroAberto(id, repositorio);
  const voltar = useVoltar(origem as Href);
  useEffect(() => {
    // Registro que não existe mais (por exemplo, a página aberta de novo
    // depois de apagar): volta à lista de origem.
    if (leitura.estado === 'ausente') roteador.replace(origem as Href);
  }, [leitura.estado, roteador, origem]);
  if (leitura.estado !== 'pronto' || !id) return null;

  const { aberto } = leitura;
  const { registro, pilares, emocoes } = aberto.dados;
  const partes = ordenarPilares(pilares);
  const sentimentos = ordenarEmocoes(emocoes);
  const esperaRetorno =
    registro.tipo === 'escolha' &&
    (aberto.situacao === 'antes_do_prazo' ||
      aberto.situacao === 'aguardando') &&
    !!registro.data_retorno;

  return (
    <View style={estilos.pagina}>
      <BotaoVoltar aoPressionar={voltar} />
      <View style={estilos.cabecalho}>
        <TituloDaPagina texto={nomesDoTipo[registro.tipo]} />
        <Text style={estilos.dia}>{diaEHoraCompletos(registro)}</Text>
      </View>
      <CaixaDaAnotacao texto={registro.texto} />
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
            textos={sentimentos.map((e) =>
              rotuloDaEmocao(e.emocao, e.intensidade ?? undefined),
            )}
          />
        ) : null}
        {esperaRetorno && registro.data_retorno ? (
          <LinhaDeInformacao
            icone="calendario"
            textos={[`Retorno em ${diaPorExtenso(registro.data_retorno)}`]}
          />
        ) : null}
      </View>
      <PesoDoRegistro pesoFinal={registro.peso_final} />
      {aberto.ligacoes.map((l: Ligacao) => (
        <View key={`${l.papel}-${l.dados.registro.id}`} style={estilos.grupo}>
          <TituloDeSecao texto={titulosDasLigacoes[l.papel]} />
          <CartaoLigado
            dados={l.dados}
            papel={titulosDasLigacoes[l.papel]}
            href={hrefDoRegistro({
              id: l.dados.registro.id,
              origem,
              via: id,
            })}
          />
        </View>
      ))}
      <Botao
        rotulo="Apagar registro"
        icone="apagar"
        variante="apagarContorno"
        aoPressionar={() =>
          roteador.push(hrefDaConfirmacao({ id, origem, via }))
        }
      />
    </View>
  );
}
