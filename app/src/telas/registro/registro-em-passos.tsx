import { rascunhoDeContinuacao } from '@livre-arbitrio/dominio';
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { diaLocalDe } from '../../dados/dia-local';
import {
  DiarioApagadoErro,
  type NovoRegistro,
  type RegistroCompleto,
  type RepositorioDoDiario,
} from '../../dados/repositorio';
import { useNoCliente } from '../../ui/layout';
import { Palco } from '../../ui/palco';
import { TituloDaArea } from '../../ui/titulo-da-area';
import {
  apagamentosDeOutraAbaVistos,
  mostrarDiarioApagadoEmOutraAba,
} from '../boas-vindas/diario-apagado-em-outra-aba';
import { avisarRegistroGuardado } from '../diario/volta-ao-diario';
import { VistoQueSeDesenha } from './movimento-do-guardado';
import { CabecalhoDosPassos } from './passo';
import { PassoEscrever } from './passo-escrever';
import { PassoMarcar } from './passo-marcar';
import {
  descartarRascunho,
  encerrarGravacao,
  foiComecado,
  guardarRascunho,
  haNovoRegistroComecado,
  lerRascunho,
  mudarOQueSeGrava,
  receberContinuacaoDoRetorno,
  retirarRascunho,
  type RascunhoDoRegistro,
} from './rascunhos';
import { TelaRegistroGuardado } from './tela-registro-guardado';
import { TelaRevisarRegistro } from './tela-revisar-registro';

export const mensagemDeFalhaAoGuardar =
  'Não foi possível guardar o registro. Tente novamente.';

const etapas = ['escrever', 'marcar', 'revisar', 'guardado'] as const;
type Etapa = (typeof etapas)[number];

const nomesDasCamadas = { atual: 'passo', saindo: 'passo-saindo' };

const estilos = StyleSheet.create({
  fluxo: { flex: 1 },
  // Fora da vista, mas no leitor de tela: nos dois primeiros passos o protótipo
  // não mostra título, e a página precisa de um.
  tituloEscondido: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    overflow: 'hidden',
    opacity: 0,
  },
});

export type RepositorioDoFluxo = Pick<
  RepositorioDoDiario,
  'buscarRegistro' | 'guardarRegistro' | 'lerIdentificadorDoDiario'
>;

type Props = {
  repositorio: RepositorioDoFluxo;
  // De useDiarioEsperado, chamado por quem abre o fluxo.
  diarioEsperado: () => Promise<string | null>;
  // De quem é o rascunho em memória: o novo registro ou a escolha respondida.
  chave: string;
  rascunhoInicial: RascunhoDoRegistro;
  // Rascunho para o que o repositório grava.
  paraGravar: (
    rascunho: RascunhoDoRegistro,
    continuacaoDe?: string,
  ) => NovoRegistro;
  titulos: { inicio: string; revisao: string; guardado: string };
  // X e Descartar: sai do fluxo para onde a pessoa estava.
  aoFechar: () => void;
  aoVoltarAoDiario: () => void;
  // Só no retorno (ER-02): a escolha de origem, sem "É uma escolha" e sem prazo.
  retorno?: {
    rotuloDaAnotacao: string;
    topo: ReactNode;
    ajuda: string;
    subtituloDaRevisao: string;
    depoisDoPeso: (guardado: RegistroCompleto) => ReactNode;
    // Retorno guardado por "Continuar em novo registro" (ER-04): a continuação é
    // um registro comum e já espera no Novo registro.
    abrirNovoRegistro: () => void;
  };
};

// Registro em três passos (redesenho, F1 e F2; RG-03 a RG-06 e ER-02): Escrever,
// Marcar e Revisar, e depois o registro guardado, numa só rota. O rascunho fica
// neste estado e na memória do app (rascunhos.ts), nunca em URL, histórico ou
// armazenamento. Fechar a folha não o apaga; guardar e Descartar, sim. Reabrir
// começa sempre no primeiro passo.
// Só o título sai no HTML estático: os controles usam estilos que ele não pode
// levar (CSP).
export function RegistroEmPassos({
  repositorio,
  diarioEsperado: doDiarioDeAgora,
  chave,
  rascunhoInicial,
  paraGravar,
  titulos,
  aoFechar,
  aoVoltarAoDiario,
  retorno,
}: Props) {
  const noCliente = useNoCliente();
  const [emMemoria] = useState(() => lerRascunho(chave));
  const diarioEsperado = emMemoria?.diarioEsperado ?? doDiarioDeAgora;
  const [rascunho, definirRascunho] = useState(
    emMemoria?.rascunho ?? rascunhoInicial,
  );
  // Id do registro que o rascunho atual continua (RG-06); some ao guardar.
  const [continuacaoDe, definirContinuacaoDe] = useState(
    emMemoria?.continuacaoDe ?? null,
  );
  // Veio de "Continuar em novo registro": ao gravar, abre outro.
  const [continuando, definirContinuando] = useState(false);
  const [etapa, definirEtapa] = useState<Etapa>('escrever');
  // Sobe a cada registro começado na mesma folha: o próximo vem depois deste.
  const [ordemDoRegistro, definirOrdemDoRegistro] = useState(0);
  const [guardado, definirGuardado] = useState<RegistroCompleto | null>(null);
  const [falhou, definirFalhou] = useState(false);
  // Grava uma vez só: um segundo toque enquanto grava não cria outro registro.
  const gravando = useRef(false);
  // A gravação desta folha ainda sem resposta (de retirarRascunho). Enquanto houver,
  // voltar a Revisar não libera a trava acima.
  const devolverDaGravacaoEmAndamento = useRef<(() => void) | null>(null);

  const mudar = (mudanca: Partial<RascunhoDoRegistro>) => {
    const novo = { ...rascunho, ...mudanca };
    definirRascunho(novo);
    const rascunhoAtual = { rascunho: novo, continuacaoDe, diarioEsperado };
    // Enquanto grava, o que está na tela já está sendo guardado: só volta à memória
    // se a gravação falhar.
    if (devolverDaGravacaoEmAndamento.current)
      mudarOQueSeGrava(devolverDaGravacaoEmAndamento.current, rascunhoAtual);
    else guardarRascunho(chave, rascunhoAtual);
  };

  const ir = (proxima: Etapa) => {
    // O alerta de falha vale só para a revisão em que ela aconteceu.
    definirFalhou(false);
    definirEtapa(proxima);
  };
  const revisar = () => {
    if (!devolverDaGravacaoEmAndamento.current) gravando.current = false;
    ir('revisar');
  };
  const seguirParaMarcar = (paraContinuar: boolean) => {
    definirContinuando(paraContinuar);
    ir('marcar');
  };

  const guardar = async () => {
    if (gravando.current) return;
    gravando.current = true;
    definirFalhou(false);
    const devolverRascunho = retirarRascunho(chave);
    devolverDaGravacaoEmAndamento.current = devolverRascunho;
    const apagamentosAntes = apagamentosDeOutraAbaVistos();
    try {
      // Apagado em outra aba, o registro de origem não avisa esta: o que a pessoa
      // escreveu é guardado sem a ligação (RG-07).
      const origem = continuacaoDe
        ? await repositorio.buscarRegistro(continuacaoDe)
        : undefined;
      const gravado = await repositorio.guardarRegistro(
        paraGravar(rascunho, origem?.registro.id),
        await diarioEsperado(),
      );
      // Diário apagado em outra aba enquanto gravava: o registro saiu com ele.
      const apagado = apagamentosDeOutraAbaVistos() !== apagamentosAntes;
      if (!apagado) avisarRegistroGuardado(gravado.registro.id);
      if (continuando) {
        // As marcações também não voltam à memória.
        if (apagado) return;
        // Registro no limite gravado: abre o novo, ligado a ele, com a seleção
        // copiada e o texto vazio. Passa pelos mesmos passos. A trava fica até a
        // próxima revisão: um toque antes do desenho novo não grava de novo.
        const { continuacao_de: anterior, ...copia } = rascunhoDeContinuacao({
          id: gravado.registro.id,
          pilares: gravado.pilares.map(({ pilar, parte }) => ({
            pilar,
            parte,
          })),
          emocoes: gravado.emocoes.map(({ emocao, intensidade }) =>
            intensidade ? { emocao, intensidade } : { emocao },
          ),
        });
        const proximo = { ...rascunhoInicial, ...copia };
        const continuacao = {
          rascunho: proximo,
          continuacaoDe: anterior,
          diarioEsperado,
        };
        if (retorno) {
          receberContinuacaoDoRetorno(continuacao);
          retorno.abrirNovoRegistro();
          return;
        }
        if (!haNovoRegistroComecado()) guardarRascunho(chave, continuacao);
        definirRascunho(proximo);
        definirContinuacaoDe(anterior);
        definirContinuando(false);
        definirOrdemDoRegistro((ordem) => ordem + 1);
        ir('escrever');
        return;
      }
      definirContinuacaoDe(null);
      definirRascunho(rascunhoInicial);
      definirGuardado(gravado);
      ir('guardado');
    } catch (erro) {
      if (erro instanceof DiarioApagadoErro) {
        // Diário apagado em outra aba: nenhum rascunho fica, nem se oferece
        // "tentar novamente".
        definirRascunho(rascunhoInicial);
        mostrarDiarioApagadoEmOutraAba(repositorio);
        return;
      }
      // Sem detalhe do erro e sem conteúdo: nada vai para log nem para a
      // mensagem. Fica na revisão com o rascunho, e dá para tentar de novo.
      devolverRascunho();
      definirFalhou(true);
      gravando.current = false;
    } finally {
      devolverDaGravacaoEmAndamento.current = null;
      encerrarGravacao(devolverRascunho);
    }
  };

  const descartar = () => {
    descartarRascunho(chave);
    // O que esta folha ainda grava também foi descartado: não volta se falhar.
    if (devolverDaGravacaoEmAndamento.current)
      encerrarGravacao(devolverDaGravacaoEmAndamento.current);
    aoFechar();
  };

  const voltar = () => ir(etapa === 'revisar' ? 'marcar' : 'escrever');
  const naRevisaoOuMarcar = etapa === 'marcar' || etapa === 'revisar';
  const sair = etapa === 'guardado' ? aoVoltarAoDiario : aoFechar;

  // O foco vai ao que cada passo tem de principal: a anotação ou o título.
  const alvos: Record<Etapa, RefObject<never>> = {
    escrever: useRef<never>(null as never),
    marcar: useRef<never>(null as never),
    revisar: useRef<never>(null as never),
    guardado: useRef<never>(null as never),
  };
  const passo = `${ordemDoRegistro}/${etapa}`;
  useEffect(() => {
    if (!noCliente || Platform.OS !== 'web') return;
    (alvos[etapa].current as HTMLElement | null)?.focus({
      preventScroll: true,
    });
    // Só a troca de passo leva o foco.
  }, [passo, noCliente]);

  const fluxo = useRef(null);
  useSairComEsc(fluxo, naRevisaoOuMarcar ? voltar : sair);

  const desenhos: Record<Etapa, () => ReactNode> = {
    escrever: () => (
      <PassoEscrever
        rotulo={retorno?.rotuloDaAnotacao ?? 'Anotação (opcional)'}
        topo={retorno?.topo}
        texto={rascunho.texto}
        aoMudar={(texto) => mudar({ texto })}
        aoSeguir={() => seguirParaMarcar(false)}
        // Passa por Marcar e Revisar; só depois de guardar abre o novo registro.
        aoContinuarEmOutro={() => seguirParaMarcar(true)}
        referencia={alvos.escrever}
      />
    ),
    marcar: () => (
      <PassoMarcar
        rascunho={rascunho}
        aoMudar={mudar}
        ajuda={retorno?.ajuda}
        semEscolha={!!retorno}
        rotuloDeRevisar={titulos.revisao}
        aoSeguir={revisar}
        referencia={alvos.marcar}
      />
    ),
    revisar: () => (
      <TelaRevisarRegistro
        titulo={titulos.revisao}
        subtitulo={retorno?.subtituloDaRevisao}
        rascunho={rascunho}
        hoje={diaLocalDe(new Date())}
        aoGuardar={guardar}
        erroAoGuardar={falhou ? mensagemDeFalhaAoGuardar : undefined}
        referencia={alvos.revisar}
      />
    ),
    guardado: () =>
      guardado ? (
        <ScrollView>
          <VistoQueSeDesenha />
          <TituloDaArea titulo={titulos.guardado} focar semRolar />
          <TelaRegistroGuardado
            registro={guardado}
            aoVoltarAoDiario={aoVoltarAoDiario}
          >
            {retorno?.depoisDoPeso(guardado)}
          </TelaRegistroGuardado>
        </ScrollView>
      ) : null,
  };

  const temRascunho = foiComecado(chave, { rascunho, continuacaoDe });

  return (
    <View ref={fluxo} style={estilos.fluxo}>
      {etapa === 'escrever' || etapa === 'marcar' ? (
        <View style={estilos.tituloEscondido}>
          <TituloDaArea titulo={titulos.inicio} />
        </View>
      ) : null}
      {noCliente ? (
        <>
          <CabecalhoDosPassos
            atual={etapa === 'guardado' ? -1 : etapas.indexOf(etapa)}
            aoFechar={sair}
            aoVoltar={voltar}
            aoDescartar={
              etapa === 'escrever' && temRascunho ? descartar : undefined
            }
          />
          <Palco
            cena={{
              chave: passo,
              desenhar: desenhos[etapa],
              posicao: ordemDoRegistro * etapas.length + etapas.indexOf(etapa),
            }}
            nomes={nomesDasCamadas}
            esmaece="so-a-que-sai"
          />
        </>
      ) : null}
    </View>
  );
}

// Esc fecha a folha ou volta um passo. Escuta no documento, porque um toque fora
// dos controles deixa o foco no body. Não vale com o foco fora do fluxo (o menu
// lateral do computador), com a folha já descendo, nem no meio de uma composição
// do teclado (acentos e idiomas asiáticos).
function useSairComEsc(fluxo: RefObject<unknown>, sair: () => void) {
  const acao = useRef(sair);
  useEffect(() => {
    acao.current = sair;
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const aoTeclar = (evento: KeyboardEvent) => {
      const no = fluxo.current as HTMLElement | null;
      const focado = document.activeElement;
      if (evento.key !== 'Escape' || evento.isComposing) return;
      if (!no || no.closest('[inert]')) return;
      if (focado && focado !== document.body && !no.contains(focado)) return;
      evento.preventDefault();
      acao.current();
    };
    // Na captura: o campo de texto do react-native-web não deixa a tecla subir.
    document.addEventListener('keydown', aoTeclar, true);
    return () => document.removeEventListener('keydown', aoTeclar, true);
  }, [fluxo]);
}
