import { describe, expect, it } from '@jest/globals';
import { CATALOGO } from '../catalogo';
import {
  ordenarEmocoes,
  ordenarPilares,
  pilarDoIcone,
} from '../ordem-do-catalogo';

const partes = CATALOGO.pilares.flatMap((p) =>
  p.partes.map((x) => ({ pilar: p.codigo, parte: x.codigo })),
);
const emocoes = CATALOGO.emocoes.map((e) => ({ emocao: e.codigo }));
const inverso = <T>(l: T[]) => [...l].reverse();

describe('ordenarPilares', () => {
  it('põe partes de vários pilares na ordem do catálogo', () => {
    expect(ordenarPilares(inverso(partes))).toEqual(partes);
  });
  it('ordena várias partes do mesmo pilar pela ordem da parte, não do código', () => {
    const p = CATALOGO.pilares[1]!; // trabalho: carreira, expectativas, salario
    const marcadas = [p.partes[2]!, p.partes[0]!, p.partes[1]!].map((x) => ({
      pilar: p.codigo,
      parte: x.codigo,
    }));
    expect(ordenarPilares(marcadas).map((x) => x.parte)).toEqual(
      p.partes.map((x) => x.codigo),
    );
  });
  it('o último pilar do catálogo (Fé) fica por último', () => {
    const r = ordenarPilares([partes.at(-1)!, partes[0]!]);
    expect(r.at(-1)!.pilar).toBe('fe');
  });
  it('não altera a entrada, mantém campos extras e aceita vazio', () => {
    const entrada = [
      { ...partes[3]!, extra: 1 },
      { ...partes[0]!, extra: 2 },
    ];
    const copia = [...entrada];
    expect(ordenarPilares(entrada).map((x) => x.extra)).toEqual([2, 1]);
    expect(entrada).toEqual(copia);
    expect(ordenarPilares([])).toEqual([]);
  });
});

describe('ordenarEmocoes', () => {
  it('ordena emoções dos três grupos gravadas fora de ordem', () => {
    const neutro = emocoes.at(-1)!;
    const pesada = emocoes.find((e) => e.emocao === 'raiva')!;
    const leve = emocoes.find((e) => e.emocao === 'calma')!;
    expect(ordenarEmocoes([neutro, pesada, leve])).toEqual([
      leve,
      pesada,
      neutro,
    ]);
    expect(ordenarEmocoes(inverso(emocoes))).toEqual(emocoes);
  });
});

describe('pilarDoIcone', () => {
  it('é o primeiro pilar marcado na ordem do catálogo', () => {
    expect(pilarDoIcone([partes.at(-1)!, partes[6]!, partes[4]!])).toBe(
      partes[4]!.pilar,
    );
  });
  it('sem partes devolve undefined', () => {
    expect(pilarDoIcone([])).toBeUndefined();
  });
});
