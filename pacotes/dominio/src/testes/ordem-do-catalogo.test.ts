import { describe, expect, it } from '@jest/globals';
import { CATALOGO } from '../catalogo';
import {
  ordenarEmocoes,
  ordenarPilares,
  pilarDoIcone,
} from '../ordem-do-catalogo';

const partes = CATALOGO.pilares.flatMap((pilar) =>
  pilar.partes.map((parte) => ({ pilar: pilar.codigo, parte: parte.codigo })),
);
const emocoes = CATALOGO.emocoes.map((emocao) => ({ emocao: emocao.codigo }));
const inverso = <T>(lista: T[]) => [...lista].reverse();

describe('ordenarPilares', () => {
  it('põe partes de vários pilares na ordem do catálogo', () => {
    expect(ordenarPilares(inverso(partes))).toEqual(partes);
  });
  it('ordena várias partes do mesmo pilar pela ordem da parte, não do código', () => {
    const pilarTrabalho = CATALOGO.pilares[1]!; // trabalho: carreira, expectativas, salario
    const marcadas = [
      pilarTrabalho.partes[2]!,
      pilarTrabalho.partes[0]!,
      pilarTrabalho.partes[1]!,
    ].map((parteMarcada) => ({
      pilar: pilarTrabalho.codigo,
      parte: parteMarcada.codigo,
    }));
    expect(ordenarPilares(marcadas).map((item) => item.parte)).toEqual(
      pilarTrabalho.partes.map((parte) => parte.codigo),
    );
  });
  it('o último pilar do catálogo (Fé) fica por último', () => {
    const ordenadas = ordenarPilares([partes.at(-1)!, partes[0]!]);
    expect(ordenadas.at(-1)!.pilar).toBe('fe');
  });
  it('não altera a entrada, mantém campos extras e aceita vazio', () => {
    const entrada = [
      { ...partes[3]!, extra: 1 },
      { ...partes[0]!, extra: 2 },
    ];
    const copia = [...entrada];
    expect(ordenarPilares(entrada).map((item) => item.extra)).toEqual([2, 1]);
    expect(entrada).toEqual(copia);
    expect(ordenarPilares([])).toEqual([]);
  });
});

describe('ordenarEmocoes', () => {
  it('ordena emoções dos três grupos gravadas fora de ordem', () => {
    const neutro = emocoes.at(-1)!;
    const pesada = emocoes.find((emocao) => emocao.emocao === 'raiva')!;
    const leve = emocoes.find((emocao) => emocao.emocao === 'calma')!;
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
