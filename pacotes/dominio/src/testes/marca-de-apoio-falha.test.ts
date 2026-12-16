import { describe, expect, it, jest } from '@jest/globals';

// Detector que falha de forma inesperada, com o conteúdo na mensagem.
jest.mock('../apoio-termos', () => ({
  ...jest.requireActual<object>('../apoio-termos'),
  avisaApoio: () => {
    throw new Error('falha-fictícia');
  },
}));

import { marcaDeApoio } from '../marca-de-apoio';

describe('falha do detector (DA-11)', () => {
  it('a marca fica false', () => {
    expect(marcaDeApoio('Se eu reprovar de novo, eu me mato.')).toBe(false);
  });
});
