import { describe, expect, it } from 'vitest';
import * as dominio from './index';

describe('dominio', () => {
  it('carrega o pacote', () => {
    expect(dominio).toBeDefined();
  });
});
