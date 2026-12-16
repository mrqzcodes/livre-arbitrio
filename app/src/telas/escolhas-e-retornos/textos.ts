import type { SituacaoDaEscolha } from '@livre-arbitrio/dominio';

// Textos aprovados no D-04 (docs/desenhos/D-04/LEIAME.md, "Área Escolhas e
// retornos").

export const tituloDaArea = 'Escolhas e retornos';
export const textoDaArea = 'Suas escolhas e os retornos ligados a elas.';

export const titulosDasSecoes: Record<SituacaoDaEscolha, string> = {
  aguardando: 'Aguardando preenchimento do retorno',
  antes_do_prazo: 'Antes do prazo',
  com_retorno: 'Com retorno',
  sem_retorno: 'Sem retorno',
};

export const situacaoSemRetorno = 'Pedido de retorno apagado';

export const areaVazia = 'Nenhuma escolha registrada ainda.';
export const areaVaziaApoio =
  'Para registrar uma escolha, ligue “É uma escolha” no Novo registro e escolha o prazo do retorno.';
