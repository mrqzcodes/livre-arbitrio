import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

// Pedido de instalação do navegador (`beforeinstallprompt`, PD-04). O evento
// pode disparar antes de a pessoa abrir a página Instalar: o ouvinte nasce com
// o app e guarda o evento aqui, num lugar só. Cada evento serve uma vez.
export type EventoDeInstalacao = Event & {
  prompt: () => Promise<unknown>;
  userChoice?: Promise<{ outcome: string }>;
};

// Onde o pedido está:
// - sem: nenhum evento guardado;
// - oferecido: evento guardado, ainda não usado;
// - aberto: o pedido do navegador está na tela, esperando a pessoa;
// - recusado: a pessoa recusou ou o pedido falhou;
// - aceito: a pessoa aceitou, ou o navegador avisou `appinstalled`.
export type SituacaoDoPedido =
  'sem' | 'oferecido' | 'aberto' | 'recusado' | 'aceito';

let guardado: EventoDeInstalacao | null = null;
let situacao: SituacaoDoPedido = 'sem';
let ouvindo = false;
const assinantes = new Set<() => void>();

function mudarPara(nova: SituacaoDoPedido) {
  situacao = nova;
  assinantes.forEach((assinante) => assinante());
}

export function guardarPedidoDeInstalacao(evento: Event) {
  // Sem o preventDefault o Chrome mostra a própria barra e o pedido se perde.
  evento.preventDefault();
  guardado = evento as EventoDeInstalacao;
  mudarPara('oferecido');
}

/** Liga o ouvinte uma vez, ao abrir o app. Só na web e no cliente. */
export function ouvirPedidoDeInstalacao() {
  if (ouvindo || Platform.OS !== 'web' || typeof window === 'undefined') return;
  ouvindo = true;
  window.addEventListener('beforeinstallprompt', guardarPedidoDeInstalacao);
  // Instalado (por aqui ou pelo menu), o pedido guardado não vale mais.
  window.addEventListener('appinstalled', () => {
    guardado = null;
    mudarPara('aceito');
  });
}

/** Só para os testes. */
export function reiniciarPedidoDeInstalacao() {
  guardado = null;
  mudarPara('sem');
}

/**
 * Mostra o pedido do navegador. O evento é gasto na hora; um segundo toque
 * enquanto o pedido está aberto não faz nada. O resultado vem de `userChoice`.
 */
export async function pedirInstalacao(): Promise<void> {
  const evento = guardado;
  if (!evento || situacao !== 'oferecido') return;
  guardado = null;
  mudarPara('aberto');
  let resultado: SituacaoDoPedido = 'recusado';
  try {
    const resposta = await evento.prompt();
    const escolha =
      (await evento.userChoice) ??
      (resposta as { outcome?: string } | undefined);
    if (escolha?.outcome === 'accepted') resultado = 'aceito';
  } catch {
    // Pedido já usado ou bloqueado: vale como recusado.
  }
  // Um evento novo (ou o appinstalled) chegou durante o pedido: ele vale mais.
  // (`situacao` pode ter mudado durante o await; o tipo estreitado não vê.)
  if ((situacao as SituacaoDoPedido) === 'aberto') mudarPara(resultado);
}

export function useSituacaoDoPedido(): SituacaoDoPedido {
  return useSyncExternalStore(
    (assinante) => {
      assinantes.add(assinante);
      return () => assinantes.delete(assinante);
    },
    () => situacao,
    () => 'sem',
  );
}

// iPhone no Safari: o iPad e o Safari do Mac não entram (o iPad se apresenta
// como Mac), e os outros navegadores do iPhone trazem o próprio nome no agente.
export function ehIphoneNoSafari(
  agente: string = typeof navigator === 'undefined' ? '' : navigator.userAgent,
): boolean {
  return (
    /iPhone/.test(agente) &&
    /Safari/.test(agente) &&
    !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA|DuckDuckGo|YaBrowser|Instagram|FBAN|FBAV/.test(
      agente,
    )
  );
}
