import { CATALOGO } from '../catalogo';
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
  ])('pilares_visiveis aceita %s', (_nome, valor) => {
    expect(erroDePreferencia('pilares_visiveis', valor)).toBeUndefined();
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
  ])('pilares_visiveis recusa %s', (_nome, valor) => {
    expect(erroDePreferencia('pilares_visiveis', valor)).toBe(
      'preferência: valor fora do tipo',
    );
  });

  it('pilares_visiveis maior que o catálogo é recusada pelo tamanho, sem ler os itens', () => {
    const itensLidos: string[] = [];
    const listaEnorme = new Proxy(new Array(10_000_000), {
      get: (alvo, propriedade) => {
        if (propriedade !== 'length') itensLidos.push(String(propriedade));
        return Reflect.get(alvo, propriedade);
      },
      ownKeys: (alvo) => {
        itensLidos.push('ownKeys');
        return Reflect.ownKeys(alvo);
      },
    });
    expect(erroDePreferencia('pilares_visiveis', listaEnorme)).toBe(
      'preferência: valor fora do tipo',
    );
    expect(itensLidos).toEqual([]);
  });

  it('pilares_visiveis com todos os pilares do catálogo é aceita', () => {
    const todos = CATALOGO.pilares.map((pilar) => pilar.codigo);
    expect(erroDePreferencia('pilares_visiveis', todos)).toBeUndefined();
    expect(erroDePreferencia('pilares_visiveis', [...todos, todos[0]])).toBe(
      'preferência: valor fora do tipo',
    );
  });

  it.each([
    ['zero', 0],
    ['um', 1],
    ['null', null],
    ['lista', []],
  ])('armazenamento_persistente recusa %s', (_nome, valor) => {
    expect(erroDePreferencia('armazenamento_persistente', valor)).toBeDefined();
  });

  it('o erro não repete a chave recusada', () => {
    const chave = 'chave_com_texto_ficticio';
    expect(erroDePreferencia(chave, true)).not.toContain(chave);
  });

  it('copiaDoValor devolve outra lista', () => {
    const lista = ['saude'];
    expect(copiaDoValor(lista)).toEqual(lista);
    expect(copiaDoValor(lista)).not.toBe(lista);
  });
});
