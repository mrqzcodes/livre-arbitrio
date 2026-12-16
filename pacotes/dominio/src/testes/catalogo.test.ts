/* eslint-disable @typescript-eslint/no-explicit-any -- o teste quebra o catálogo de propósito */
import { describe, expect, it } from '@jest/globals';
import {
  CATALOGO,
  VERSAO_CATALOGO,
  errosDoCatalogo,
  validarCatalogo,
} from '../catalogo';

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
    const codigos = CATALOGO.pilares.flatMap((pilar) => [
      pilar.codigo,
      ...pilar.partes.map((parte) => parte.codigo),
    ]);
    expect(CATALOGO.pilares).toHaveLength(7);
    expect(codigos).toHaveLength(28);
    expect(new Set(codigos).size).toBe(28);
    expect(
      codigos.every((codigo) => /^[a-z_]+(\.[a-z_]+)?$/.test(codigo)),
    ).toBe(true);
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
    const conta = (grupo: string) =>
      CATALOGO.emocoes.filter((emocao) => emocao.grupo === grupo).length;
    expect([conta('leve'), conta('pesada'), conta('neutro')]).toEqual([
      10, 11, 1,
    ]);
  });

  it('tem intensidades, régua, prazos e limites', () => {
    expect(
      CATALOGO.intensidades.map((intensidade) => intensidade.codigo),
    ).toEqual(['baixa', 'media', 'alta']);
    expect(CATALOGO.regua.map((nivel) => nivel.percentual_leve)).toEqual([
      0, 25, 50, 75, 100,
    ]);
    expect(
      CATALOGO.prazos.map((prazo) => [prazo.unidade, prazo.quantidade]),
    ).toEqual([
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

  it('rejeita o que não é objeto', () => {
    expect(errosDoCatalogo(null)).toEqual(['catalogo: não é objeto']);
  });

  const casos: Array<[string, (catalogo: any) => void, string[]]> = [
    ['versao 0', (catalogo) => (catalogo.versao = 0), ['versao: inteiro >= 1']],
    [
      'versao texto',
      (catalogo) => (catalogo.versao = '1'),
      ['versao: inteiro >= 1'],
    ],
    [
      '6 pilares',
      (catalogo) => catalogo.pilares.pop(),
      ['pilares: devem ser 7'],
    ],
    [
      '2 partes',
      (catalogo) => catalogo.pilares[0].partes.pop(),
      ['pilares[0].partes: devem ser 3'],
    ],
    [
      'parte fora do prefixo do pilar',
      (catalogo) => (catalogo.pilares[0].partes[0].codigo = 'trabalho.x'),
      ['pilares[0].partes[0].codigo: deve começar com o código do pilar'],
    ],
    [
      'ajuda vazia',
      (catalogo) => (catalogo.pilares[0].partes[0].ajuda = ''),
      ['pilares[0].partes[0].ajuda'],
    ],
    [
      'código de emoção repetido',
      (catalogo) => (catalogo.emocoes[1].codigo = catalogo.emocoes[0].codigo),
      ['emocoes[1]: código repetido'],
    ],
    [
      'código com acento',
      (catalogo) => (catalogo.emocoes[2].codigo = 'gratidão'),
      ['emocoes[2]: código inválido'],
    ],
    [
      'nome numérico',
      (catalogo) => (catalogo.emocoes[0].nome = 123),
      ['emocoes[0].nome'],
    ],
    [
      'grupo inválido',
      (catalogo) => (catalogo.emocoes[0].grupo = 'x'),
      ['emocoes[0].grupo: inválido', 'emocoes: 10 leves, 11 pesadas, 1 neutro'],
    ],
    [
      'grupo trocado',
      (catalogo) => (catalogo.emocoes[0].grupo = 'pesada'),
      ['emocoes: 10 leves, 11 pesadas, 1 neutro'],
    ],
    [
      '21 emoções',
      (catalogo) => catalogo.emocoes.pop(),
      ['emocoes: devem ser 22', 'emocoes: 10 leves, 11 pesadas, 1 neutro'],
    ],
    [
      'intensidade com outro código',
      (catalogo) => (catalogo.intensidades[0].codigo = 'x'),
      ['intensidades[0].codigo: esperado baixa'],
    ],
    [
      'régua com percentual errado',
      (catalogo) => (catalogo.regua[2].percentual_leve = 40),
      ['regua[2].percentual_leve: esperado 50'],
    ],
    [
      'régua com nome repetido',
      (catalogo) => (catalogo.regua[1].nome = catalogo.regua[0].nome),
      ['regua[1].nome: repetido'],
    ],
    [
      'prazo com unidade errada',
      (catalogo) => (catalogo.prazos[2].unidade = 'ano'),
      ['prazos[2]: esperado 3_meses mes 3'],
    ],
    [
      'limite zero',
      (catalogo) => (catalogo.limites_ia.padroes_por_semana = 0),
      ['limites_ia.padroes_por_semana'],
    ],
    [
      'sem limites',
      (catalogo) => delete catalogo.limites_ia,
      ['limites_ia: não é objeto'],
    ],
    [
      'campo extra no topo',
      (catalogo) => (catalogo.extra = 1),
      ['catalogo: campo não permitido extra'],
    ],
    [
      'campo extra no pilar',
      (catalogo) => (catalogo.pilares[0].extra = 1),
      ['pilares[0]: campo não permitido extra'],
    ],
    [
      'campo extra na parte',
      (catalogo) => (catalogo.pilares[0].partes[0].extra = 1),
      ['pilares[0].partes[0]: campo não permitido extra'],
    ],
    [
      'campo extra na emoção',
      (catalogo) => (catalogo.emocoes[0].extra = 1),
      ['emocoes[0]: campo não permitido extra'],
    ],
    [
      'campo extra na intensidade',
      (catalogo) => (catalogo.intensidades[0].extra = 1),
      ['intensidades[0]: campo não permitido extra'],
    ],
    [
      'campo extra na régua',
      (catalogo) => (catalogo.regua[0].extra = 1),
      ['regua[0]: campo não permitido extra'],
    ],
    [
      'campo extra no prazo',
      (catalogo) => (catalogo.prazos[0].extra = 1),
      ['prazos[0]: campo não permitido extra'],
    ],
    [
      'campo extra nos limites',
      (catalogo) => (catalogo.limites_ia.extra = 1),
      ['limites_ia: campo não permitido extra'],
    ],
  ];

  it.each(casos)('rejeita: %s', (_nome, quebra, esperado) => {
    const catalogo = copia();
    quebra(catalogo);
    expect(errosDoCatalogo(catalogo)).toEqual(esperado);
    expect(() => validarCatalogo(catalogo)).toThrow('Catálogo inválido');
  });
});
