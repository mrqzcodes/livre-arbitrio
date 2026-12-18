import {
  ordenarEmocoes,
  ordenarPilares,
  podeReceberRetorno,
} from '@livre-arbitrio/dominio';
import { useRouter, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { diaLocalDe } from '../../dados/dia-local';
import {
  DiarioApagadoErro,
  type NovoRegistro,
  type RegistroCompleto,
  type RepositorioDoDiario,
} from '../../dados/repositorio';
import { mostrarDiarioApagadoEmOutraAba } from '../boas-vindas/diario-apagado-em-outra-aba';
import { useDiarioEsperado } from '../registro/use-diario-esperado';
import { BotaoVoltar } from '../../ui/botao-voltar';
import { useNoCliente } from '../../ui/layout';
import { TituloDaArea } from '../../ui/titulo-da-area';
import { espaco } from '../../ui/tokens';
import {
  mensagemDeFalhaAoGuardar,
  paraNovoRegistro,
} from '../registro/fluxo-do-registro';
import {
  TelaNovoRegistro,
  type RascunhoDoRegistro,
} from '../registro/tela-novo-registro';
import { TelaRegistroGuardado } from '../registro/tela-registro-guardado';
import { TelaRevisarRegistro } from '../registro/tela-revisar-registro';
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
  rotuloDeVoltarAoRetorno,
  tituloDaEscolhaDoRetorno,
  tituloDaRevisaoDoRetorno,
  tituloDoRetorno,
  tituloDoRetornoGuardado,
} from './textos';

type Props = {
  // `undefined`: id que não é UUID (a rota já validou).
  id: string | undefined;
  repositorio: FonteDoRegistroAberto &
    Pick<RepositorioDoDiario, 'guardarRegistro' | 'lerIdentificadorDoDiario'>;
};

type Etapa = 'retorno' | 'revisao' | 'guardado';

const titulos: Record<Etapa, string> = {
  retorno: tituloDoRetorno,
  revisao: tituloDaRevisaoDoRetorno,
  guardado: tituloDoRetornoGuardado,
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
    texto: '',
    pilares: ordenarPilares(pilares).map(({ pilar, parte }) => ({
      pilar,
      parte,
    })),
    emocoes: ordenarEmocoes(emocoes).map(({ emocao, intensidade }) =>
      intensidade ? { emocao, intensidade } : { emocao },
    ),
    escolha: false,
    prazo_retorno: null,
  };
}

// Fluxo do retorno (ER-02): Retorno, Revisar retorno e Retorno guardado numa
// só rota, como o Novo registro. A rota leva só o id da escolha. O rascunho
// vive só na memória: nunca em URL, histórico ou armazenamento. Escolha que
// não existe, que não é escolha ou que já não aceita retorno (já tem retorno,
// pedido apagado) volta a Meu diário, como o registro aberto.
export function FluxoDoRetorno({ id, repositorio }: Props) {
  const noCliente = useNoCliente();
  // Lido ao abrir o fluxo, antes da leitura da escolha.
  const diarioEsperado = useDiarioEsperado(repositorio);
  const roteador = useRouter();
  const leitura = useRegistroAberto(id, repositorio);
  const voltar = useVoltar(origemPadrao as Href);
  const [rascunho, definirRascunho] = useState<RascunhoDoRegistro | null>(null);
  const [etapa, definirEtapa] = useState<Etapa>('retorno');
  const [guardado, definirGuardado] = useState<RegistroCompleto | null>(null);
  const [trocou, definirTrocou] = useState(false);
  const [falhou, definirFalhou] = useState(false);
  // Grava uma vez só: um segundo toque enquanto grava não cria outro retorno.
  const gravando = useRef(false);
  // Há um guardarRegistro ainda sem resposta; enquanto houver, "Revisar
  // retorno" não libera a trava acima.
  const emAndamento = useRef(false);

  const aceita =
    leitura.estado === 'pronto' &&
    leitura.aberto.dados.registro.tipo === 'escolha' &&
    !!leitura.aberto.situacao &&
    podeReceberRetorno(leitura.aberto.situacao);
  const ausente =
    leitura.estado === 'ausente' || (leitura.estado === 'pronto' && !aceita);
  useEffect(() => {
    if (ausente) roteador.replace(origemPadrao as Href);
  }, [ausente, roteador]);

  const ir = (proxima: Etapa) => {
    // O alerta de falha vale só para a revisão em que ela aconteceu.
    definirFalhou(false);
    definirEtapa(proxima);
    definirTrocou(true);
  };

  if (leitura.estado !== 'pronto' || !aceita || !id) return null;
  const escolha = leitura.aberto.dados;
  const hoje = diaLocalDe(new Date());

  const guardar = async (rascunhoPronto: RascunhoDoRegistro) => {
    if (gravando.current) return;
    gravando.current = true;
    emAndamento.current = true;
    definirFalhou(false);
    try {
      const gravado = await repositorio.guardarRegistro(
        paraNovoRetorno(rascunhoPronto, id),
        await diarioEsperado(),
      );
      definirRascunho(null);
      definirGuardado(gravado);
      ir('guardado');
    } catch (erro) {
      if (erro instanceof DiarioApagadoErro) {
        definirRascunho(null);
        mostrarDiarioApagadoEmOutraAba(repositorio);
        return;
      }
      // Sem detalhe do erro e sem conteúdo: nada vai para log nem para a
      // mensagem. Fica na revisão com o rascunho, e dá para tentar de novo.
      definirFalhou(true);
      gravando.current = false;
    } finally {
      emAndamento.current = false;
    }
  };

  return (
    <>
      {etapa === 'retorno' && noCliente ? (
        <View
          style={{
            width: '100%',
            maxWidth: 640,
            paddingHorizontal: espaco.p16,
          }}
        >
          <BotaoVoltar aoPressionar={voltar} />
        </View>
      ) : null}
      <TituloDaArea titulo={titulos[etapa]} focar={trocou} />
      {!noCliente ? null : etapa === 'guardado' && guardado ? (
        <TelaRegistroGuardado
          registro={guardado}
          aoVoltarAoDiario={() => roteador.replace(origemPadrao as Href)}
        >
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
        </TelaRegistroGuardado>
      ) : etapa === 'revisao' && rascunho ? (
        <TelaRevisarRegistro
          rascunho={rascunho}
          subtitulo={retornoDaEscolha(escolha.registro.dia_local, hoje)}
          rotuloDeVoltar={rotuloDeVoltarAoRetorno}
          aoVoltar={() => ir('retorno')}
          aoGuardar={guardar}
          erroAoGuardar={falhou ? mensagemDeFalhaAoGuardar : undefined}
        />
      ) : (
        <TelaNovoRegistro
          semEscolha
          topo={<EscolhaDeOrigem dados={escolha} hoje={hoje} />}
          ajuda={ajudaDoRetorno}
          rotuloDeRevisar={tituloDaRevisaoDoRetorno}
          rascunhoInicial={rascunho ?? rascunhoDaEscolha(escolha)}
          aoRevisar={(rascunhoPronto) => {
            if (!emAndamento.current) gravando.current = false;
            definirRascunho(rascunhoPronto);
            ir('revisao');
          }}
        />
      )}
    </>
  );
}
