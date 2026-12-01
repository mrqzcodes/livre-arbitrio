import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { movimentoDaBateria } from './tokens';

// diario: Meu diário, Calendário e Pilares; vitrine: modo vitrine;
// parado: faixa compacta do cabeçalho.
export type ModoDeMovimento = 'diario' | 'vitrine' | 'parado';

// "Reduzir movimento" do sistema. Até a resposta chegar vale "reduzido": a
// onda nunca começa a se mover antes de saber a preferência.
export function useReduzirMovimento(): boolean {
  const [reduzir, definirReduzir] = useState(true);
  useEffect(() => {
    let ativo = true;
    try {
      AccessibilityInfo.isReduceMotionEnabled()
        .then((valor) => ativo && definirReduzir(valor))
        .catch(() => ativo && definirReduzir(false));
    } catch {
      definirReduzir(false);
    }
    const assinatura = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (valor) => ativo && definirReduzir(valor),
    );
    return () => {
      ativo = false;
      assinatura?.remove();
    };
  }, []);
  return reduzir;
}

// Diz se a onda deve se mover agora. No diário, move ao aparecer e quando o
// percentual muda, por até 5 s; depois para.
export function useOndaEmMovimento(
  modo: ModoDeMovimento,
  percentual: number,
): boolean {
  const reduzir = useReduzirMovimento();
  const [noDiario, definirNoDiario] = useState(true);
  useEffect(() => {
    if (modo !== 'diario' || reduzir) return;
    definirNoDiario(true);
    const fim = setTimeout(
      () => definirNoDiario(false),
      movimentoDaBateria.duracaoNoDiario,
    );
    return () => clearTimeout(fim);
  }, [modo, reduzir, percentual]);
  if (reduzir || modo === 'parado') return false;
  return modo === 'vitrine' ? true : noDiario;
}
