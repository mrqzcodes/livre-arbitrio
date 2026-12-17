import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

// Pedido de instalação do navegador (`beforeinstallprompt`, PD-04). O evento
// pode disparar antes de a pessoa abrir a página Instalar: o ouvinte nasce com
// o app e guarda o evento aqui, num lugar só. Cada evento serve uma vez.
export type EventoDeInstalacao = Event & {
  prompt: () => Promise<void>;
  userChoice?: Promise<{ outcome: string }>;
};

let guardado: EventoDeInstalacao | null = null;
let ouvindo = false;
const assinantes = new Set<() => void>();

function avisar() {
  assinantes.forEach((assinante) => assinante());
}

export function guardarPedidoDeInstalacao(evento: Event) {
  // Sem o preventDefault o Chrome mostra a própria barra e o pedido se perde.
  evento.preventDefault();
  guardado = evento as EventoDeInstalacao;
  avisar();
}

/** Liga o ouvinte uma vez, ao abrir o app. Só na web e no cliente. */
export function ouvirPedidoDeInstalacao() {
  if (ouvindo || Platform.OS !== 'web' || typeof window === 'undefined') return;
  ouvindo = true;
  window.addEventListener('beforeinstallprompt', guardarPedidoDeInstalacao);
  // Instalado (por aqui ou pelo menu), o pedido guardado não vale mais.
  window.addEventListener('appinstalled', () => {
    guardado = null;
    avisar();
  });
}

/** Só para os testes. */
export function reiniciarPedidoDeInstalacao() {
  guardado = null;
  avisar();
}

/** Mostra o pedido do navegador; o evento é gasto, aceito ou recusado. */
export async function pedirInstalacao(): Promise<void> {
  const evento = guardado;
  if (!evento) return;
  guardado = null;
  avisar();
  try {
    await evento.prompt();
  } catch {
    // Pedido já usado ou bloqueado: a página mostra a explicação.
  }
}

export function usePedidoDeInstalacao(): boolean {
  return useSyncExternalStore(
    (assinante) => {
      assinantes.add(assinante);
      return () => assinantes.delete(assinante);
    },
    () => guardado !== null,
    () => false,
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
