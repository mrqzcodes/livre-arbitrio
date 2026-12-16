import { describe, expect, it } from '@jest/globals';
import {
  PREFERENCIAS,
  copiaDoValor,
  ehChaveDePreferencia,
  erroDePreferencia,
} from '../preferencias';

describe('preferencias', () => {
  it('a lista é congelada', () => {
    expect(Object.isFrozen(PREFERENCIAS)).toBe(true);
  });

  it('chaves da lista', () => {
    expect(ehChaveDePreferencia('pilares_visiveis')).toBe(true);
    expect(ehChaveDePreferencia('toString')).toBe(false);
    expect(ehChaveDePreferencia(1)).toBe(false);
  });

  it.each([
    ['lista vazia', []],
    ['lista válida', ['saude', 'fe']],
  ])('pilares_visiveis aceita %s', (_n, v) => {
    expect(erroDePreferencia('pilares_visiveis', v)).toBeUndefined();
  });

  it.each([
    ['null', null],
    ['objeto com length', { length: 0 }],
    ['zero', 0],
    ['um', 1],
    ['texto', 'saude'],
    ['esparsa', new Array(1)],
    ['propriedade própria', Object.assign(['saude'], { x: 'texto fictício' })],
    ['símbolo', Object.assign(['saude'], { [Symbol('s')]: 1 })],
    ['fora do catálogo', ['inexistente']],
    ['repetida', ['saude', 'saude']],
  ])('pilares_visiveis recusa %s', (_n, v) => {
    expect(erroDePreferencia('pilares_visiveis', v)).toBe(
      'preferência: valor fora do tipo',
    );
  });

  it.each([
    ['zero', 0],
    ['um', 1],
    ['null', null],
    ['lista', []],
  ])('armazenamento_persistente recusa %s', (_n, v) => {
    expect(erroDePreferencia('armazenamento_persistente', v)).toBeDefined();
  });

  it('o erro não repete a chave recusada', () => {
    const chave = 'chave_com_texto_ficticio';
    expect(erroDePreferencia(chave, true)).not.toContain(chave);
  });

  it('copiaDoValor devolve outra lista', () => {
    const v = ['saude'];
    expect(copiaDoValor(v)).toEqual(v);
    expect(copiaDoValor(v)).not.toBe(v);
  });
});
