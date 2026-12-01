import { useEffect, useState } from 'react';

// "Reduzir movimento" do sistema, no web. O AccessibilityInfo do
// react-native-web guarda os ouvintes pelo texto da função, e todas as baterias
// passam o mesmo código: uma desmontagem tiraria o ouvinte de outra. Por isso
// há uma única assinatura do módulo em matchMedia, com um conjunto de ouvintes.
const consulta = '(prefers-reduced-motion: reduce)';
const ouvintes = new Set<(reduzir: boolean) => void>();
let lista: MediaQueryList | null = null;

function aoMudar(evento: { matches: boolean }) {
  ouvintes.forEach((ouvinte) => ouvinte(evento.matches));
}

function assinar(ouvinte: (reduzir: boolean) => void): () => void {
  if (ouvintes.size === 0 && typeof window.matchMedia === 'function') {
    lista = window.matchMedia(consulta);
    lista.addEventListener('change', aoMudar);
  }
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
    if (ouvintes.size === 0 && lista) {
      lista.removeEventListener('change', aoMudar);
      lista = null;
    }
  };
}

// Até a resposta chegar vale "reduzido": a onda nunca começa a se mover antes
// de saber a preferência. Só esta preferência para a onda.
export function useReduzirMovimento(): boolean {
  const [reduzir, definirReduzir] = useState(true);
  useEffect(() => {
    const cancelar = assinar(definirReduzir);
    definirReduzir(
      typeof window.matchMedia === 'function'
        ? window.matchMedia(consulta).matches
        : false,
    );
    return cancelar;
  }, []);
  return reduzir;
}
