import type { TipoRegistro } from '@livre-arbitrio/dominio';
import type { RegistroAberto } from './montar-registro-aberto';

// Textos aprovados no D-03 (docs/desenhos/D-03/LEIAME.md, "Textos aprovados").

export const titulosDaConfirmacao: Record<TipoRegistro, string> = {
  vivencia: 'Apagar este registro?',
  escolha: 'Apagar esta escolha?',
  retorno: 'Apagar este retorno?',
};

export const botoesDeApagar: Record<TipoRegistro, string> = {
  vivencia: 'Apagar registro',
  escolha: 'Apagar escolha',
  retorno: 'Apagar retorno',
};

export const fraseFinal = 'Não há como desfazer.';

/**
 * As frases do que acontece, na ordem: o que a escolha ou o retorno leva
 * junto, a continuação que fica e, sempre por último, "Não há como desfazer.".
 * Segue o que `apagarRegistro` faz: a escolha leva o retorno e a marca do
 * pedido; o retorno leva só ele; a continuação fica.
 */
export function frasesDaConfirmacao(aberto: RegistroAberto): string[] {
  const { tipo } = aberto.dados.registro;
  const frases: string[] = [];
  if (tipo === 'escolha') {
    if (aberto.situacao === 'com_retorno')
      frases.push('O retorno desta escolha também será apagado.');
    else if (
      aberto.situacao === 'antes_do_prazo' ||
      aberto.situacao === 'aguardando'
    )
      frases.push('O lembrete do retorno também será apagado.');
  }
  if (tipo === 'retorno')
    frases.push('A escolha continua guardada e volta a pedir um retorno.');
  if (aberto.temContinuacaoQueFica)
    frases.push('O registro de continuação fica guardado.');
  frases.push(fraseFinal);
  return frases;
}

/** Texto do painel na lista depois de apagar; `quantos` vem de `apagarRegistro`. */
export function textoDoApagado(tipo: TipoRegistro, quantos: number): string {
  if (tipo === 'vivencia') return 'Registro apagado.';
  if (tipo === 'retorno') return 'Retorno apagado.';
  return quantos > 1 ? 'Escolha e retorno apagados.' : 'Escolha apagada.';
}

// Aprovado pelo Eli em 15/12/2026 (D-03).
export const erroAoApagarRegistro =
  'Não foi possível apagar o registro. Tente novamente.';
