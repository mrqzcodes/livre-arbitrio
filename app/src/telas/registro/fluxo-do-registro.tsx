import { useRef, useState } from 'react';
import { rascunhoDeContinuacao } from '@livre-arbitrio/dominio';
import {
  DiarioApagadoErro,
  type NovoRegistro,
  type RegistroCompleto,
  type RepositorioDoDiario,
} from '../../dados/repositorio';
import { mostrarDiarioApagadoEmOutraAba } from '../boas-vindas/diario-apagado-em-outra-aba';
import { useDiarioEsperado } from './use-diario-esperado';
import { useNoCliente } from '../../ui/layout';
import {
  TelaNovoRegistro,
  type RascunhoDoRegistro,
} from './tela-novo-registro';
import { TelaRegistroGuardado } from './tela-registro-guardado';
import { TelaRevisarRegistro } from './tela-revisar-registro';
import { TituloDaArea } from '../../ui/titulo-da-area';

type Props = {
  // Só o que o fluxo usa do repositório; quem passa é a rota.
  repositorio: Pick<
    RepositorioDoDiario,
    'guardarRegistro' | 'lerIdentificadorDoDiario'
  >;
  // "Voltar ao diário", na tela Registro guardado.
  aoVoltarAoDiario: () => void;
};

// Rascunho para o que o repositório grava. Com "É uma escolha", o tipo é
// escolha e leva o prazo; senão é vivência. Anotação só com espaços vale como
// sem anotação: o repositório recebe texto vazio (status sem_texto).
export function paraNovoRegistro(
  rascunho: RascunhoDoRegistro,
  continuacaoDe?: string,
): NovoRegistro {
  const texto = rascunho.texto.trim() === '' ? '' : rascunho.texto;
  return {
    tipo: rascunho.escolha ? 'escolha' : 'vivencia',
    texto,
    pilares: rascunho.pilares.map(({ pilar, parte }) => ({ pilar, parte })),
    emocoes: rascunho.emocoes.map(({ emocao, intensidade }) =>
      intensidade ? { emocao, intensidade } : { emocao },
    ),
    ...(rascunho.escolha && rascunho.prazo_retorno
      ? { prazo_retorno: rascunho.prazo_retorno }
      : {}),
    ...(continuacaoDe ? { continuacao_de: continuacaoDe } : {}),
  };
}

export const mensagemDeFalhaAoGuardar =
  'Não foi possível guardar o registro. Tente novamente.';

type Etapa = 'novo' | 'revisao' | 'guardado';

const titulos: Record<Etapa, string> = {
  novo: 'Novo registro',
  revisao: 'Revisar registro',
  guardado: 'Registro guardado',
};

// Fluxo Novo registro, Revisar registro e Registro guardado (RG-03 a RG-05)
// numa só rota. O rascunho vive só neste estado, na memória: nunca em URL,
// histórico, localStorage, sessionStorage ou IndexedDB (dado de saúde). Ao
// sair da rota o componente desmonta e o rascunho some; ao guardar, ele some
// na hora e fica só o registro gravado. "Voltar ao registro" remonta o
// formulário com o rascunho, sem perder nada, quantas vezes for preciso.
// O título sai no HTML estático; o resto só depois da hidratação, porque os
// controles usam estilos que o HTML estático não pode levar (CSP).
export function FluxoDoRegistro({ repositorio, aoVoltarAoDiario }: Props) {
  const noCliente = useNoCliente();
  const diarioEsperado = useDiarioEsperado(repositorio);
  const [rascunho, definirRascunho] = useState<RascunhoDoRegistro | null>(null);
  const [etapa, definirEtapa] = useState<Etapa>('novo');
  const [guardado, definirGuardado] = useState<RegistroCompleto | null>(null);
  // O foco só vai ao título depois da primeira troca de tela.
  const [trocou, definirTrocou] = useState(false);
  // Grava uma vez só: um segundo toque enquanto grava não cria outro registro.
  const gravando = useRef(false);
  // Há um guardarRegistro ainda sem resposta. Enquanto houver, "Revisar
  // registro" e "Continuar em novo registro" não liberam o ref acima.
  const emAndamento = useRef(false);
  const liberarGravacao = () => {
    if (!emAndamento.current) gravando.current = false;
  };
  const [falhou, definirFalhou] = useState(false);
  // Id do registro que o rascunho atual continua (RG-06); some ao guardar.
  const [continuacaoDe, definirContinuacaoDe] = useState<string | null>(null);
  // O rascunho veio de "Continuar em novo registro": ao gravar, abre outro.
  const [continuando, definirContinuando] = useState(false);

  const ir = (proxima: Etapa) => {
    definirEtapa(proxima);
    definirTrocou(true);
  };

  const guardar = async (rascunhoPronto: RascunhoDoRegistro) => {
    if (gravando.current) return;
    gravando.current = true;
    emAndamento.current = true;
    definirFalhou(false);
    try {
      const gravado = await repositorio.guardarRegistro(
        paraNovoRegistro(rascunhoPronto, continuacaoDe ?? undefined),
        await diarioEsperado(),
      );
      if (continuando) {
        // Registro no limite gravado: abre o novo, ligado a ele, com a
        // seleção copiada e o texto vazio. Passa pela mesma revisão.
        const { texto, pilares, emocoes, continuacao_de } =
          rascunhoDeContinuacao({
            id: gravado.registro.id,
            pilares: gravado.pilares.map(({ pilar, parte }) => ({
              pilar,
              parte,
            })),
            emocoes: gravado.emocoes.map(({ emocao, intensidade }) =>
              intensidade ? { emocao, intensidade } : { emocao },
            ),
          });
        definirRascunho({
          texto,
          pilares,
          emocoes,
          escolha: false,
          prazo_retorno: null,
        });
        definirContinuacaoDe(continuacao_de);
        definirContinuando(false);
        // O ref fica true até a próxima revisão: um toque antes da tela nova
        // renderizar não grava de novo.
        ir('novo');
        return;
      }
      definirContinuacaoDe(null);
      definirRascunho(null);
      definirGuardado(gravado);
      ir('guardado');
    } catch (erro) {
      if (erro instanceof DiarioApagadoErro) {
        // Diário apagado em outra aba: o rascunho não fica nem se oferece
        // "tentar novamente".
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
      <TituloDaArea titulo={titulos[etapa]} focar={trocou} />
      {!noCliente ? null : etapa === 'guardado' && guardado ? (
        <TelaRegistroGuardado
          registro={guardado}
          aoVoltarAoDiario={aoVoltarAoDiario}
        />
      ) : etapa === 'revisao' && rascunho ? (
        <TelaRevisarRegistro
          rascunho={rascunho}
          aoVoltar={() => ir('novo')}
          aoGuardar={guardar}
          erroAoGuardar={falhou ? mensagemDeFalhaAoGuardar : undefined}
        />
      ) : (
        <TelaNovoRegistro
          rascunhoInicial={rascunho ?? undefined}
          aoRevisar={(rascunhoPronto) => {
            liberarGravacao();
            definirContinuando(false);
            definirRascunho(rascunhoPronto);
            ir('revisao');
          }}
          // Vai à mesma revisão; só depois de guardar abre o novo registro.
          aoContinuar={(rascunhoPronto) => {
            liberarGravacao();
            definirContinuando(true);
            definirRascunho(rascunhoPronto);
            ir('revisao');
          }}
        />
      )}
    </>
  );
}
