/* eslint-disable @typescript-eslint/no-explicit-any -- o teste quebra o catálogo de propósito */
import { describe, expect, it } from '@jest/globals';
import {
  CATALOGO,
  VERSAO_CATALOGO,
  errosDoCatalogo,
  validarCatalogo,
} from './catalogo';

const copia = (): any => JSON.parse(JSON.stringify(CATALOGO));

describe('catalogo', () => {
  it('o arquivo compartilhado segue o esquema', () => {
    expect(errosDoCatalogo(CATALOGO)).toEqual([]);
  });

  it('expõe a versão', () => {
    expect(VERSAO_CATALOGO).toBe(CATALOGO.versao);
    expect(Number.isInteger(VERSAO_CATALOGO)).toBe(true);
  });

  it('tem 7 pilares com 3 partes, códigos sem acento e Fé fixa', () => {
    const codigos = CATALOGO.pilares.flatMap((p) => [
      p.codigo,
      ...p.partes.map((x) => x.codigo),
    ]);
    expect(CATALOGO.pilares).toHaveLength(7);
    expect(codigos).toHaveLength(28);
    expect(new Set(codigos).size).toBe(28);
    expect(codigos.every((c) => /^[a-z_]+(\.[a-z_]+)?$/.test(c))).toBe(true);
    expect(codigos).toEqual(
      expect.arrayContaining([
        'fe',
        'fe.crencas',
        'fe.pratica',
        'fe.comunidade',
        'trabalho.carreira',
        'estudos.carreira',
        'lazer.descanso',
      ]),
    );
  });

  it('tem 10 emoções leves, 11 pesadas e neutro', () => {
    const conta = (g: string) =>
      CATALOGO.emocoes.filter((e) => e.grupo === g).length;
    expect([conta('leve'), conta('pesada'), conta('neutro')]).toEqual([
      10, 11, 1,
    ]);
  });

  it('tem intensidades, régua, prazos e limites', () => {
    expect(CATALOGO.intensidades.map((i) => i.codigo)).toEqual([
      'baixa',
      'media',
      'alta',
    ]);
    expect(CATALOGO.regua.map((n) => n.percentual_leve)).toEqual([
      0, 25, 50, 75, 100,
    ]);
    expect(CATALOGO.prazos.map((p) => [p.unidade, p.quantidade])).toEqual([
      ['dia', 7],
      ['dia', 30],
      ['mes', 3],
    ]);
    expect(CATALOGO.limites_ia).toEqual({
      registros_com_ia_por_dia: 30,
      analises_do_dia_por_dia: 2,
      resumos_terapia_por_dia: 1,
      padroes_por_semana: 1,
      padroes_meses_olhados: 3,
    });
  });

  it('rejeita catálogo fora do esquema', () => {
    expect(errosDoCatalogo(null)).not.toEqual([]);
    const casos: Array<(c: any) => void> = [
      (c) => (c.versao = 0),
      (c) => c.pilares.pop(),
      (c) => c.pilares[0].partes.pop(),
      (c) => (c.pilares[0].partes[0].codigo = 'lazer.descanso'),
      (c) => (c.pilares[0].partes[0].ajuda = ''),
      (c) => (c.pilares[1].codigo = c.pilares[0].codigo),
      (c) => (c.emocoes[0].grupo = 'pesada'),
      (c) => c.emocoes.pop(),
      (c) => (c.regua[2].percentual_leve = 40),
      (c) => (c.prazos[2].unidade = 'ano'),
      (c) => (c.limites_ia.padroes_por_semana = 0),
      (c) => delete c.limites_ia,
    ];
    for (const quebra of casos) {
      const c = copia();
      quebra(c);
      expect(errosDoCatalogo(c).length).toBeGreaterThan(0);
      expect(() => validarCatalogo(c)).toThrow();
    }
  });
});
