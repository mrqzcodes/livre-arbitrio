import { describe, expect, it } from '@jest/globals';
import { CATALOGO } from '../catalogo';
import {
  dataDoRetorno,
  idsParaApagar,
  listaDaArea,
  pedidoDeMeuDiario,
  podeReceberRetorno,
  selecaoInicialDoRetorno,
  situacaoDaEscolha,
  type MarcaDaEscolha,
  type RegistroMinimo,
} from '../escolhas-e-retornos';

describe('dataDoRetorno', () => {
  it.each([
    ['2026-11-30', '3_meses', '2027-02-28'],
    ['2027-11-30', '3_meses', '2028-02-29'],
    ['2028-02-29', '3_meses', '2028-05-29'],
    ['2026-01-31', '3_meses', '2026-04-30'],
    ['2026-11-15', '3_meses', '2027-02-15'],
    ['2026-08-31', '3_meses', '2026-11-30'],
    ['2026-12-31', '3_meses', '2027-03-31'],
    ['2026-09-30', '3_meses', '2026-12-30'],
    ['2026-12-31', '7_dias', '2027-01-07'],
    ['2026-12-31', '30_dias', '2027-01-30'],
    ['2028-02-29', '30_dias', '2028-03-30'],
    ['2028-02-29', '7_dias', '2028-03-07'],
    ['2026-02-28', '7_dias', '2026-03-07'],
    ['2028-02-28', '7_dias', '2028-03-06'],
  ])('%s + %s = %s', (dia, prazo, esperado) => {
    expect(dataDoRetorno(dia, prazo)).toBe(esperado);
  });

  it('rejeita entrada inválida', () => {
    expect(() => dataDoRetorno('2026-02-30', '7_dias')).toThrow(dataRuim);
    expect(() => dataDoRetorno('26-01-01', '7_dias')).toThrow(dataRuim);
    expect(() => dataDoRetorno('2026-01-01', '1_dia')).toThrow(
      /^prazo inválido$/,
    );
  });
});

const escolha: RegistroMinimo = {
  id: 'e1',
  tipo: 'escolha',
  dia_local: '2026-11-01',
  prazo_retorno: '7_dias',
};
const retorno: RegistroMinimo = {
  id: 'r1',
  tipo: 'retorno',
  dia_local: '2026-11-08',
  escolha_id: 'e1',
};
const vivencia: RegistroMinimo = {
  id: 'v1',
  tipo: 'vivencia',
  dia_local: '2026-11-01',
};

const semMarcas: MarcaDaEscolha[] = [];
const marca = (
  escolha_id: string,
  camposAlterados: Partial<MarcaDaEscolha> = {},
): MarcaDaEscolha => ({
  escolha_id,
  agora_nao: false,
  pedido_apagado: false,
  ...camposAlterados,
});
const situacaoDe = (
  escolhaAvaliada: RegistroMinimo,
  registros: RegistroMinimo[],
  hoje: string,
  marcas = semMarcas,
) => situacaoDaEscolha(escolhaAvaliada, registros, marcas, hoje);
const dataRuim = /^dia_local inválido: esperado AAAA-MM-DD$/;

describe('situacaoDaEscolha', () => {
  it('antes do prazo no dia anterior', () => {
    expect(situacaoDe(escolha, [escolha], '2026-11-07')).toBe('antes_do_prazo');
  });
  it('aguardando no dia exato', () => {
    expect(situacaoDe(escolha, [escolha], '2026-11-08')).toBe('aguardando');
  });
  it('aguardando depois, sem data para acabar', () => {
    expect(situacaoDe(escolha, [escolha], '2030-01-01')).toBe('aguardando');
  });
  it('com retorno depois do prazo', () => {
    expect(situacaoDe(escolha, [escolha, retorno], '2026-11-08')).toBe(
      'com_retorno',
    );
  });
  it('com retorno antes do prazo', () => {
    const antes = { ...retorno, dia_local: '2026-11-03' };
    expect(situacaoDe(escolha, [escolha, antes], '2026-11-03')).toBe(
      'com_retorno',
    );
  });
  it('pedido apagado: sem retorno', () => {
    const marcas = [marca('e1', { pedido_apagado: true })];
    expect(situacaoDe(escolha, [escolha], '2026-11-02', marcas)).toBe(
      'sem_retorno',
    );
    expect(situacaoDe(escolha, [escolha], '2026-12-02', marcas)).toBe(
      'sem_retorno',
    );
  });
  it('retorno ligado vence o pedido apagado', () => {
    const marcas = [marca('e1', { pedido_apagado: true })];
    expect(situacaoDe(escolha, [escolha, retorno], '2026-11-08', marcas)).toBe(
      'com_retorno',
    );
  });
  it('retorno apagado antes do prazo volta a antes_do_prazo', () => {
    const antes = { ...retorno, dia_local: '2026-11-05' };
    expect(situacaoDe(escolha, [escolha, antes], '2026-11-05')).toBe(
      'com_retorno',
    );
    expect(situacaoDe(escolha, [escolha], '2026-11-05')).toBe('antes_do_prazo');
  });
  it('retorno apagado depois do prazo volta a aguardando', () => {
    const depois = { ...retorno, dia_local: '2026-11-20' };
    expect(situacaoDe(escolha, [escolha, depois], '2026-11-20')).toBe(
      'com_retorno',
    );
    expect(situacaoDe(escolha, [escolha], '2026-11-20')).toBe('aguardando');
  });
  it('retorno de outra escolha não conta', () => {
    const outro = { ...retorno, escolha_id: 'e2' };
    expect(situacaoDe(escolha, [escolha, outro], '2026-11-08')).toBe(
      'aguardando',
    );
  });
  it('marca de outra escolha não conta', () => {
    const marcas = [marca('e2', { pedido_apagado: true })];
    expect(situacaoDe(escolha, [escolha], '2026-11-08', marcas)).toBe(
      'aguardando',
    );
  });
  it('"Agora não" não muda a situação', () => {
    const marcas = [marca('e1', { agora_nao: true })];
    expect(situacaoDe(escolha, [escolha], '2026-11-08', marcas)).toBe(
      'aguardando',
    );
  });
  it.each([
    ['7_dias', '2026-11-08', '2026-11-07'],
    ['30_dias', '2026-12-01', '2026-11-30'],
    ['3_meses', '2027-02-01', '2027-01-31'],
  ])('prazo %s: aguardando em %s, antes em %s', (prazo, data, antes) => {
    const escolhaComPrazo = { ...escolha, prazo_retorno: prazo };
    expect(situacaoDe(escolhaComPrazo, [escolhaComPrazo], antes)).toBe(
      'antes_do_prazo',
    );
    expect(situacaoDe(escolhaComPrazo, [escolhaComPrazo], data)).toBe(
      'aguardando',
    );
  });
  it('fim de mês e ano bissexto', () => {
    const escolhaNoFimDoMes = {
      ...escolha,
      dia_local: '2027-11-30',
      prazo_retorno: '3_meses',
    };
    expect(
      situacaoDe(escolhaNoFimDoMes, [escolhaNoFimDoMes], '2028-02-28'),
    ).toBe('antes_do_prazo');
    expect(
      situacaoDe(escolhaNoFimDoMes, [escolhaNoFimDoMes], '2028-02-29'),
    ).toBe('aguardando');
  });
  it('rejeita vivência, escolha sem prazo e datas inválidas', () => {
    expect(() => situacaoDe(vivencia, [vivencia], '2026-12-01')).toThrow(
      /^registro não é escolha$/,
    );
    const semPrazo = { ...escolha, prazo_retorno: null };
    expect(() => situacaoDe(semPrazo, [semPrazo], '2026-12-01')).toThrow(
      /^escolha sem prazo_retorno$/,
    );
    expect(() => situacaoDe(escolha, [escolha], '2026-1-5')).toThrow(dataRuim);
    const ruim = { ...escolha, dia_local: '2026-02-30' };
    expect(() => situacaoDe(ruim, [ruim], '2026-12-01')).toThrow(dataRuim);
  });
});

describe('podeReceberRetorno', () => {
  it.each([
    ['antes_do_prazo', true],
    ['aguardando', true],
    ['com_retorno', false],
    ['sem_retorno', false],
  ] as const)('%s: %s', (situacao, esperado) => {
    expect(podeReceberRetorno(situacao)).toBe(esperado);
  });
});

const criarEscolha = (
  id: string,
  dia_local: string,
  criado_em: string,
): RegistroMinimo => ({
  id,
  tipo: 'escolha',
  dia_local,
  prazo_retorno: '7_dias',
  criado_em,
});
const criarRetorno = (id: string, escolha_id: string): RegistroMinimo => ({
  id,
  tipo: 'retorno',
  dia_local: '2026-12-01',
  escolha_id,
});
const ids = (registros: RegistroMinimo[]) =>
  registros.map((registro) => registro.id);

describe('listaDaArea', () => {
  it('agrupa e ordena cada seção', () => {
    const registros = [
      vivencia,
      // aguardando: retorno em 11-08 (a), 11-08 (b, criada depois), 11-05 (c)
      criarEscolha('a', '2026-11-01', '2026-11-01T10:00:00Z'),
      criarEscolha('b', '2026-11-01', '2026-11-01T11:00:00Z'),
      criarEscolha('c', '2026-10-29', '2026-10-29T10:00:00Z'),
      // antes do prazo: 12-20 (d), 12-10 (e), 12-10 (f, criada depois)
      criarEscolha('d', '2026-12-13', '2026-12-13T10:00:00Z'),
      criarEscolha('e', '2026-12-03', '2026-12-03T10:00:00Z'),
      criarEscolha('f', '2026-12-03', '2026-12-03T12:00:00Z'),
      // com retorno
      criarEscolha('g', '2026-10-01', '2026-10-01T10:00:00Z'),
      criarEscolha('h', '2026-10-05', '2026-10-05T10:00:00Z'),
      criarEscolha('i', '2026-10-05', '2026-10-05T12:00:00Z'),
      criarRetorno('r1', 'g'),
      criarRetorno('r2', 'h'),
      criarRetorno('r3', 'i'),
      // sem retorno
      criarEscolha('j', '2026-09-01', '2026-09-01T10:00:00Z'),
      criarEscolha('k', '2026-09-20', '2026-09-20T10:00:00Z'),
    ];
    const marcas = [
      marca('j', { pedido_apagado: true }),
      marca('k', { pedido_apagado: true }),
    ];
    const lista = listaDaArea(registros, marcas, '2026-12-05');
    expect(ids(lista.aguardando)).toEqual(['c', 'a', 'b']);
    expect(ids(lista.antes_do_prazo)).toEqual(['e', 'f', 'd']);
    expect(ids(lista.com_retorno)).toEqual(['i', 'h', 'g']);
    expect(ids(lista.sem_retorno)).toEqual(['k', 'j']);
  });
  it('escolha sem prazo e sem retorno é ignorada', () => {
    const semPrazo = { ...escolha, prazo_retorno: null };
    const lista = listaDaArea([semPrazo], semMarcas, '2026-12-05');
    expect(Object.values(lista).flat()).toEqual([]);
  });
  it('escolha com retorno e sem prazo entra em com_retorno', () => {
    const semPrazo = { ...escolha, prazo_retorno: null };
    const lista = listaDaArea([semPrazo, retorno], semMarcas, '2026-12-05');
    expect(ids(lista.com_retorno)).toEqual(['e1']);
  });
  it('área vazia', () => {
    expect(listaDaArea([vivencia], semMarcas, '2026-12-05')).toEqual({
      aguardando: [],
      antes_do_prazo: [],
      com_retorno: [],
      sem_retorno: [],
    });
  });
});

describe('pedidoDeMeuDiario', () => {
  const primeiraEscolha = criarEscolha(
    'a',
    '2026-11-01',
    '2026-11-01T10:00:00Z',
  );
  const segundaEscolha = criarEscolha(
    'b',
    '2026-11-05',
    '2026-11-05T10:00:00Z',
  );
  const terceiraEscolha = criarEscolha(
    'c',
    '2026-11-10',
    '2026-11-10T10:00:00Z',
  );
  const hoje = '2026-12-01';
  const agoraNao = (...codigos: string[]) =>
    codigos.map((id) => marca(id, { agora_nao: true }));

  it('sem escolha aguardando, sem cartão', () => {
    expect(pedidoDeMeuDiario([vivencia], semMarcas, hoje)).toBeNull();
    expect(
      pedidoDeMeuDiario([primeiraEscolha], semMarcas, '2026-11-07'),
    ).toBeNull();
    expect(
      pedidoDeMeuDiario(
        [primeiraEscolha, criarRetorno('r', 'a')],
        semMarcas,
        hoje,
      ),
    ).toBeNull();
  });
  it('uma aguardando', () => {
    expect(pedidoDeMeuDiario([primeiraEscolha], semMarcas, hoje)).toEqual({
      escolha: primeiraEscolha,
      outras: 0,
    });
  });
  it('uma aguardando com "Agora não": sem cartão', () => {
    expect(
      pedidoDeMeuDiario([primeiraEscolha], agoraNao('a'), hoje),
    ).toBeNull();
  });
  it('duas: a mais antiga aparece; "Agora não" mostra a outra', () => {
    expect(
      pedidoDeMeuDiario([segundaEscolha, primeiraEscolha], semMarcas, hoje),
    ).toEqual({
      escolha: primeiraEscolha,
      outras: 1,
    });
    expect(
      pedidoDeMeuDiario([segundaEscolha, primeiraEscolha], agoraNao('a'), hoje),
    ).toEqual({
      escolha: segundaEscolha,
      outras: 1,
    });
  });
  it('três: "Agora não" avança e a contagem inclui as marcadas', () => {
    const registros = [terceiraEscolha, segundaEscolha, primeiraEscolha];
    expect(pedidoDeMeuDiario(registros, semMarcas, hoje)).toEqual({
      escolha: primeiraEscolha,
      outras: 2,
    });
    expect(pedidoDeMeuDiario(registros, agoraNao('a'), hoje)).toEqual({
      escolha: segundaEscolha,
      outras: 2,
    });
    expect(pedidoDeMeuDiario(registros, agoraNao('a', 'b'), hoje)).toEqual({
      escolha: terceiraEscolha,
      outras: 2,
    });
    expect(
      pedidoDeMeuDiario(registros, agoraNao('a', 'b', 'c'), hoje),
    ).toBeNull();
  });
  it('pedido apagado e antes do prazo não entram', () => {
    const marcas = [marca('a', { pedido_apagado: true })];
    expect(
      pedidoDeMeuDiario([primeiraEscolha, segundaEscolha], marcas, hoje),
    ).toEqual({
      escolha: segundaEscolha,
      outras: 0,
    });
    expect(
      pedidoDeMeuDiario(
        [primeiraEscolha, segundaEscolha],
        semMarcas,
        '2026-11-08',
      ),
    ).toEqual({
      escolha: primeiraEscolha,
      outras: 0,
    });
  });
  it('retorno apagado: sem retorno e sem marca, o cartão volta', () => {
    expect(
      pedidoDeMeuDiario(
        [primeiraEscolha, criarRetorno('r', 'a')],
        semMarcas,
        hoje,
      ),
    ).toBeNull();
    expect(pedidoDeMeuDiario([primeiraEscolha], semMarcas, hoje)?.escolha).toBe(
      primeiraEscolha,
    );
  });
});

describe('selecaoInicialDoRetorno', () => {
  it('copia sem compartilhar referência', () => {
    const origem = {
      pilares: [{ pilar: 'a', parte: 'b' }],
      emocoes: [{ emocao: 'c', intensidade: 'd' }, { emocao: 'e' }],
    };
    const copia = selecaoInicialDoRetorno(origem);
    expect(copia).toEqual(origem);
    expect(copia).not.toBe(origem);
    expect(copia.pilares).not.toBe(origem.pilares);
    expect(copia.pilares[0]).not.toBe(origem.pilares[0]);
    expect(copia.emocoes[0]).not.toBe(origem.emocoes[0]);
    copia.pilares[0]!.parte = 'x';
    copia.emocoes[0]!.intensidade = 'z';
    copia.emocoes.push({ emocao: 'y' });
    expect(origem.emocoes[0]!.intensidade).toBe('d');
    expect(origem.pilares[0]!.parte).toBe('b');
    expect(origem.emocoes).toHaveLength(2);
  });
  it('sai na ordem do catálogo', () => {
    const [primeiroPilar, segundoPilar] = CATALOGO.pilares;
    const [primeiraEmocao, segundaEmocao] = CATALOGO.emocoes;
    const selecao = selecaoInicialDoRetorno({
      pilares: [
        { pilar: segundoPilar!.codigo, parte: segundoPilar!.partes[0]!.codigo },
        {
          pilar: primeiroPilar!.codigo,
          parte: primeiroPilar!.partes[0]!.codigo,
        },
      ],
      emocoes: [
        { emocao: segundaEmocao!.codigo },
        { emocao: primeiraEmocao!.codigo, intensidade: 'x' },
      ],
    });
    expect(selecao.pilares.map((pilar) => pilar.pilar)).toEqual([
      primeiroPilar!.codigo,
      segundoPilar!.codigo,
    ]);
    expect(selecao.emocoes.map((emocao) => emocao.emocao)).toEqual([
      primeiraEmocao!.codigo,
      segundaEmocao!.codigo,
    ]);
  });
});

describe('idsParaApagar', () => {
  const todos = [vivencia, escolha, retorno];
  it('escolha com retorno', () => {
    expect(idsParaApagar(escolha, todos)).toEqual(['e1', 'r1']);
  });
  it('escolha sem retorno', () => {
    expect(idsParaApagar(escolha, [vivencia, escolha])).toEqual(['e1']);
  });
  it('retornos de duas escolhas: só o ligado', () => {
    const outraEscolha = { ...escolha, id: 'e2' };
    const outroRetorno = { ...retorno, id: 'r2', escolha_id: 'e2' };
    expect(
      idsParaApagar(escolha, [escolha, outraEscolha, retorno, outroRetorno]),
    ).toEqual(['e1', 'r1']);
    expect(
      idsParaApagar(outraEscolha, [
        escolha,
        outraEscolha,
        retorno,
        outroRetorno,
      ]),
    ).toEqual(['e2', 'r2']);
  });
  it('registro comum', () => {
    expect(idsParaApagar(vivencia, todos)).toEqual(['v1']);
  });
  it('retorno apaga só ele', () => {
    expect(idsParaApagar(retorno, todos)).toEqual(['r1']);
  });
});

describe('leitura única dos registros e das marcas', () => {
  const contarLeituras = <Item>(
    itens: Item[],
  ): { itens: Item[]; leituras: () => number } => {
    let total = 0;
    const itensObservados = new Proxy(itens, {
      get(alvo, propriedade, receptor) {
        if (typeof propriedade === 'string' && /^\d+$/.test(propriedade))
          total += 1;
        return Reflect.get(alvo, propriedade, receptor);
      },
    });
    return { itens: itensObservados, leituras: () => total };
  };
  const quantidade = 300;
  const registros: RegistroMinimo[] = Array.from(
    { length: quantidade },
    (valorVazio, posicao) => ({
      id: `e${posicao}`,
      tipo: 'escolha',
      dia_local: '2026-01-10',
      prazo_retorno: '7_dias',
    }),
  );
  const marcas: MarcaDaEscolha[] = registros.map((escolha) => ({
    escolha_id: escolha.id,
    agora_nao: true,
    pedido_apagado: false,
  }));

  it('listaDaArea lê cada lista um número constante de vezes por registro', () => {
    const observados = contarLeituras(registros);
    const marcasObservadas = contarLeituras(marcas);
    listaDaArea(observados.itens, marcasObservadas.itens, '2026-06-01');
    expect(observados.leituras()).toBeLessThanOrEqual(4 * quantidade);
    expect(marcasObservadas.leituras()).toBeLessThanOrEqual(2 * quantidade);
  });

  it('pedidoDeMeuDiario lê as marcas um número constante de vezes por registro', () => {
    const observados = contarLeituras(registros);
    const marcasObservadas = contarLeituras(marcas);
    expect(
      pedidoDeMeuDiario(observados.itens, marcasObservadas.itens, '2026-06-01'),
    ).toBeNull();
    expect(observados.leituras()).toBeLessThanOrEqual(4 * quantidade);
    expect(marcasObservadas.leituras()).toBeLessThanOrEqual(4 * quantidade);
  });

  it('marca repetida: vale se qualquer uma tiver pedido_apagado', () => {
    const lista = listaDaArea(
      registros.slice(0, 1),
      [
        { escolha_id: 'e0', agora_nao: false, pedido_apagado: false },
        { escolha_id: 'e0', agora_nao: false, pedido_apagado: true },
      ],
      '2026-06-01',
    );
    expect(lista.sem_retorno.map((escolha) => escolha.id)).toEqual(['e0']);
  });
});
