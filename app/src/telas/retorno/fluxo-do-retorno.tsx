import {
  ordenarEmocoes,
  ordenarPilares,
  podeReceberRetorno,
} from '@livre-arbitrio/dominio';
import { useNavigation, useRouter, type Href } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { diaLocalDe } from '../../dados/dia-local';
import type { NovoRegistro, RegistroCompleto } from '../../dados/repositorio';
import { espaco } from '../../ui/tokens';
import { paraNovoRegistro, rascunhoVazio } from '../registro/fluxo-do-registro';
import {
  apagarRascunhos,
  type RascunhoDoRegistro,
} from '../registro/rascunhos';
import {
  RegistroEmPassos,
  type RepositorioDoFluxo,
} from '../registro/registro-em-passos';
import { useDiarioEsperado } from '../registro/use-diario-esperado';
import { CartaoLigado, TituloDeSecao } from '../registro-aberto/blocos';
import {
  hrefDoRegistro,
  origemPadrao,
  useVoltar,
} from '../registro-aberto/rotas';
import {
  useRegistroAberto,
  type FonteDoRegistroAberto,
} from '../registro-aberto/use-registro-aberto';
import { EscolhaDeOrigem } from './escolha-de-origem';
import {
  ajudaDoRetorno,
  retornoDaEscolha,
  rotuloDaAnotacaoDoRetorno,
  tituloDaEscolhaDoRetorno,
  tituloDaRevisaoDoRetorno,
  tituloDoRetorno,
  tituloDoRetornoGuardado,
} from './textos';

type Props = {
  // `undefined`: id que não é UUID (a rota já validou).
  id: string | undefined;
  repositorio: FonteDoRegistroAberto & RepositorioDoFluxo;
};

// Rascunho do retorno para o que o repositório grava: tipo retorno ligado à
// escolha; sem prazo.
export function paraNovoRetorno(
  rascunho: RascunhoDoRegistro,
  escolhaId: string,
): NovoRegistro {
  return {
    ...paraNovoRegistro(rascunho),
    tipo: 'retorno',
    escolha_id: escolhaId,
  };
}

// Rascunho inicial: anotação vazia e as partes, as emoções e as intensidades
// da escolha, já marcadas. É só um ponto de partida de um registro novo.
function rascunhoDaEscolha({
  pilares,
  emocoes,
}: RegistroCompleto): RascunhoDoRegistro {
  return {
    ...rascunhoVazio,
    pilares: ordenarPilares(pilares).map(({ pilar, parte }) => ({
      pilar,
      parte,
    })),
    emocoes: ordenarEmocoes(emocoes).map(({ emocao, intensidade }) =>
      intensidade ? { emocao, intensidade } : { emocao },
    ),
  };
}

// Responder o retorno (ER-02), nos passos de RegistroEmPassos. A rota leva só o
// id da escolha. Escolha que não existe, que não é escolha ou que já não aceita
// retorno (já tem retorno, pedido apagado) volta a Meu diário, como o registro
// aberto, e o rascunho dela sai da memória. Se a leitura falha, também volta, mas
// o rascunho fica: a escolha pode continuar guardada.
export function FluxoDoRetorno({ id, repositorio }: Props) {
  const roteador = useRouter();
  const navegacao = useNavigation();
  // Lido ao abrir o fluxo, antes da leitura da escolha.
  const diarioEsperado = useDiarioEsperado(repositorio);
  const leitura = useRegistroAberto(id, repositorio);
  const aoFechar = useVoltar(origemPadrao as Href);

  const aceita =
    leitura.estado === 'pronto' &&
    leitura.aberto.dados.registro.tipo === 'escolha' &&
    !!leitura.aberto.situacao &&
    podeReceberRetorno(leitura.aberto.situacao);
  const naoAceita =
    leitura.estado === 'ausente'
      ? leitura.motivo === 'nao_existe'
      : leitura.estado === 'pronto' && !aceita;
  const ausente = leitura.estado === 'ausente' || naoAceita;
  useEffect(() => {
    if (naoAceita && id) apagarRascunhos([id]);
    if (ausente) roteador.replace(origemPadrao as Href);
  }, [ausente, naoAceita, id, roteador]);

  if (leitura.estado !== 'pronto' || !aceita || !id) return null;
  const escolha = leitura.aberto.dados;
  const hoje = diaLocalDe(new Date());
  const diaDaEscolha = escolha.registro.dia_local;

  return (
    <RegistroEmPassos
      repositorio={repositorio}
      diarioEsperado={diarioEsperado}
      chave={id}
      rascunhoInicial={rascunhoDaEscolha(escolha)}
      paraGravar={(rascunho) => paraNovoRetorno(rascunho, id)}
      titulos={{
        inicio: tituloDoRetorno,
        revisao: tituloDaRevisaoDoRetorno,
        guardado: tituloDoRetornoGuardado,
      }}
      aoFechar={aoFechar}
      aoVoltarAoDiario={() => roteador.replace(origemPadrao as Href)}
      retorno={{
        rotuloDaAnotacao: rotuloDaAnotacaoDoRetorno(diaDaEscolha, hoje),
        topo: <EscolhaDeOrigem dados={escolha} hoje={hoje} />,
        ajuda: ajudaDoRetorno,
        subtituloDaRevisao: retornoDaEscolha(diaDaEscolha, hoje),
        depoisDoPeso: (guardado) => (
          <View style={{ gap: espaco.p8 }}>
            <TituloDeSecao texto={tituloDaEscolhaDoRetorno} />
            <CartaoLigado
              dados={escolha}
              papel={tituloDaEscolhaDoRetorno}
              href={hrefDoRegistro({
                id: escolha.registro.id,
                origem: origemPadrao,
                via: guardado.registro.id,
              })}
            />
          </View>
        ),
        // No lugar do retorno, que já está guardado: o voltar do navegador não o
        // reabre. Quem saiu enquanto gravava fica onde está; a continuação espera
        // no Novo registro.
        abrirNovoRegistro: () => {
          if (navegacao.isFocused()) roteador.replace('/novo-registro' as Href);
        },
      }}
    />
  );
}
