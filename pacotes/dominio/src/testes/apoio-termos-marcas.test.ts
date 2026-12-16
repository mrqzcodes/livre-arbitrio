import { describe, expect, it, jest } from '@jest/globals';
import { avisaApoio } from '../apoio-termos';

describe('marcas combinantes (DA-11)', () => {
  it('o texto chega ao normalize já sem as marcas', () => {
    const entradas: string[] = [];
    const normalizeOriginal = String.prototype.normalize;
    const espiao = jest
      .spyOn(String.prototype, 'normalize')
      .mockImplementation(function (this: string, forma?: string) {
        entradas.push(String(this));
        return normalizeOriginal.call(this, forma);
      });
    const marcas = '̖́'.repeat(1000);
    const resultado = avisaApoio(
      `Se eu reprovar de novo, eu me mato${marcas}.`,
    );
    espiao.mockRestore();
    expect(resultado).toBe(true);
    expect(entradas.length).toBeGreaterThan(0);
    for (const entrada of entradas) expect(entrada).not.toMatch(/\p{M}/u);
  });
});
