import { rascunhoVazio } from '../fluxo-do-registro';
import {
  apagarRascunhos,
  apagarTodosOsRascunhos,
  chaveDoNovoRegistro,
  desligarContinuacao,
  encerrarGravacao,
  guardarRascunho,
  haNovoRegistroComecado,
  lerRascunho,
  receberContinuacaoDoRetorno,
  retirarRascunho,
} from '../rascunhos';

const comTexto = (texto: string) => ({
  rascunho: { ...rascunhoVazio, texto },
  continuacaoDe: null,
  diarioEsperado: async () => null,
});
const textoDe = (chave: string) => lerRascunho(chave)?.rascunho.texto;

beforeEach(() => apagarTodosOsRascunhos());

it('o Novo registro e cada escolha têm o seu rascunho', () => {
  guardarRascunho(chaveDoNovoRegistro, comTexto('novo'));
  guardarRascunho('escolha-a', comTexto('a'));
  guardarRascunho('escolha-b', comTexto('b'));
  expect(textoDe(chaveDoNovoRegistro)).toBe('novo');
  expect(textoDe('escolha-a')).toBe('a');
  apagarRascunhos(['escolha-a']);
  expect(textoDe('escolha-a')).toBeUndefined();
  expect(textoDe('escolha-b')).toBe('b');
  apagarTodosOsRascunhos();
  expect(textoDe('escolha-b')).toBeUndefined();
  expect(textoDe(chaveDoNovoRegistro)).toBeUndefined();
});

describe('Novo registro começado', () => {
  it.each([
    ['com texto', { texto: 'a' }, null],
    [
      'com parte marcada',
      { pilares: [{ pilar: 'lazer', parte: 'lazer.descanso' }] },
      null,
    ],
    ['com emoção marcada', { emocoes: [{ emocao: 'calma' }] }, null],
    ['com "É uma escolha"', { escolha: true }, null],
    ['ligado a outro registro', {}, 'registro-a'],
  ])('%s, conta', (_caso, mudanca, continuacaoDe) => {
    guardarRascunho(chaveDoNovoRegistro, {
      ...comTexto(''),
      rascunho: { ...rascunhoVazio, ...mudanca },
      continuacaoDe,
    });
    expect(haNovoRegistroComecado()).toBe(true);
  });

  it('sem rascunho, vazio ou só com rascunho de retorno, não conta', () => {
    expect(haNovoRegistroComecado()).toBe(false);
    guardarRascunho(chaveDoNovoRegistro, comTexto(''));
    guardarRascunho('escolha-a', comTexto('a'));
    expect(haNovoRegistroComecado()).toBe(false);
  });
});

describe('retirado enquanto grava', () => {
  it('sai da memória e volta se a gravação falhar', () => {
    guardarRascunho('novo', comTexto('a'));
    const devolver = retirarRascunho('novo');
    expect(textoDe('novo')).toBeUndefined();
    devolver();
    expect(textoDe('novo')).toBe('a');
  });

  it('não volta se o diário ou a escolha foram apagados nesse tempo', () => {
    guardarRascunho('novo', comTexto('a'));
    const devolver = retirarRascunho('novo');
    apagarTodosOsRascunhos();
    devolver();
    expect(textoDe('novo')).toBeUndefined();
    guardarRascunho('escolha-a', comTexto('a'));
    const devolverAEscolha = retirarRascunho('escolha-a');
    apagarRascunhos(['escolha-a']);
    devolverAEscolha();
    expect(textoDe('escolha-a')).toBeUndefined();
  });

  it('não cobre um rascunho começado nesse tempo', () => {
    guardarRascunho('novo', comTexto('a'));
    const devolver = retirarRascunho('novo');
    guardarRascunho('novo', comTexto('outro'));
    devolver();
    expect(textoDe('novo')).toBe('outro');
  });
});

describe('Novo registro começado, à espera da continuação do retorno (ER-04)', () => {
  const doisRetornos = ['retorno-a', 'retorno-b'];
  const antigo = () => ({
    rascunho: {
      texto: 'antigo',
      pilares: [{ pilar: 'lazer' as const, parte: 'lazer.descanso' }],
      emocoes: [{ emocao: 'calma', intensidade: 'media' as const }],
      escolha: true,
      prazo_retorno: '30_dias',
    },
    continuacaoDe: 'registro-a',
    diarioEsperado: async () => 'diario-a',
  });
  // Sem texto nem marcação: só a ligação ao retorno.
  const chegarContinuacao = (idDoRetorno: string) =>
    receberContinuacaoDoRetorno({
      ...comTexto(''),
      continuacaoDe: idDoRetorno,
    });
  const ligacaoDoNovo = () => lerRascunho(chaveDoNovoRegistro)?.continuacaoDe;
  const descartar = () => apagarRascunhos([chaveDoNovoRegistro]);
  // Guarda o Novo registro com sucesso.
  const guardarComSucesso = () => {
    encerrarGravacao(retirarRascunho(chaveDoNovoRegistro));
  };

  it.each([
    ['descartada', descartar],
    ['guardada', guardarComSucesso],
  ])(
    'a continuação abre, também ao reabrir; %s, ele volta inteiro',
    async (_caso, terminar) => {
      const comecado = antigo();
      guardarRascunho(chaveDoNovoRegistro, comecado);
      chegarContinuacao('retorno-a');
      expect(ligacaoDoNovo()).toBe('retorno-a');
      guardarRascunho(chaveDoNovoRegistro, {
        ...comTexto('segue'),
        continuacaoDe: 'retorno-a',
      });
      expect(textoDe(chaveDoNovoRegistro)).toBe('segue');
      terminar();
      const deVolta = lerRascunho(chaveDoNovoRegistro)!;
      expect(deVolta).toEqual({
        ...antigo(),
        diarioEsperado: expect.any(Function),
      });
      expect(await deVolta.diarioEsperado()).toBe('diario-a');
      descartar();
      expect(lerRascunho(chaveDoNovoRegistro)).toBeUndefined();
    },
  );

  it('enquanto a continuação é gravada, ele não volta; se a gravação falha, ela continua lá', () => {
    guardarRascunho(chaveDoNovoRegistro, antigo());
    chegarContinuacao('retorno-a');
    expect(ligacaoDoNovo()).toBe('retorno-a');
    const devolver = retirarRascunho(chaveDoNovoRegistro);
    expect(lerRascunho(chaveDoNovoRegistro)).toBeUndefined();
    devolver();
    encerrarGravacao(devolver);
    expect(ligacaoDoNovo()).toBe('retorno-a');
    descartar();
    expect(textoDe(chaveDoNovoRegistro)).toBe('antigo');
  });

  it('enquanto ele mesmo é gravado, a continuação que chegou espera; se a gravação falha, os dois ficam', () => {
    guardarRascunho(chaveDoNovoRegistro, antigo());
    chegarContinuacao('retorno-a');
    const devolver = retirarRascunho(chaveDoNovoRegistro);
    expect(lerRascunho(chaveDoNovoRegistro)).toBeUndefined();
    devolver();
    encerrarGravacao(devolver);
    expect(ligacaoDoNovo()).toBe('retorno-a');
    descartar();
    expect(textoDe(chaveDoNovoRegistro)).toBe('antigo');
  });

  it('com duas gravações do Novo registro, o fim da primeira não o traz de volta: a segunda ainda pode falhar', () => {
    guardarRascunho(chaveDoNovoRegistro, antigo());
    chegarContinuacao('retorno-a');
    expect(ligacaoDoNovo()).toBe('retorno-a');
    const daContinuacao = retirarRascunho(chaveDoNovoRegistro);
    guardarRascunho(chaveDoNovoRegistro, comTexto('segundo'));
    const doSegundo = retirarRascunho(chaveDoNovoRegistro);
    encerrarGravacao(daContinuacao);
    expect(lerRascunho(chaveDoNovoRegistro)).toBeUndefined();
    doSegundo();
    encerrarGravacao(doSegundo);
    expect(textoDe(chaveDoNovoRegistro)).toBe('segundo');
    descartar();
    expect(textoDe(chaveDoNovoRegistro)).toBe('antigo');
  });

  it.each([
    ['abertas uma a uma', true],
    ['que chegaram antes de abrir', false],
  ])(
    'duas continuações %s: nenhuma se perde, e a última volta primeiro',
    (_caso, abreEntreAsDuas) => {
      guardarRascunho(chaveDoNovoRegistro, antigo());
      for (const idDoRetorno of doisRetornos) {
        chegarContinuacao(idDoRetorno);
        if (abreEntreAsDuas) expect(ligacaoDoNovo()).toBe(idDoRetorno);
      }
      expect(ligacaoDoNovo()).toBe('retorno-b');
      guardarComSucesso();
      expect(ligacaoDoNovo()).toBe('retorno-a');
      guardarComSucesso();
      expect(textoDe(chaveDoNovoRegistro)).toBe('antigo');
    },
  );

  it('com a folha dele aberta, o que a pessoa ainda escreve não cobre a continuação nem se repete', () => {
    guardarRascunho(chaveDoNovoRegistro, comTexto('antigo'));
    chegarContinuacao('retorno-a');
    guardarRascunho(chaveDoNovoRegistro, comTexto('antigo, e mais'));
    expect(ligacaoDoNovo()).toBe('retorno-a');
    descartar();
    expect(textoDe(chaveDoNovoRegistro)).toBe('antigo, e mais');
    descartar();
    expect(lerRascunho(chaveDoNovoRegistro)).toBeUndefined();
  });

  it('vazio, não é guardado à parte', () => {
    guardarRascunho(chaveDoNovoRegistro, comTexto(''));
    chegarContinuacao('retorno-a');
    expect(ligacaoDoNovo()).toBe('retorno-a');
    descartar();
    expect(lerRascunho(chaveDoNovoRegistro)).toBeUndefined();
  });

  it('diário apagado: nem ele nem a continuação ainda não aberta ficam', () => {
    guardarRascunho(chaveDoNovoRegistro, antigo());
    chegarContinuacao('retorno-a');
    expect(ligacaoDoNovo()).toBe('retorno-a');
    chegarContinuacao('retorno-b');
    apagarTodosOsRascunhos();
    expect(lerRascunho(chaveDoNovoRegistro)).toBeUndefined();
  });

  it('registro apagado: a ligação sai dele, da continuação aberta e da que ainda não abriu', () => {
    guardarRascunho(chaveDoNovoRegistro, antigo());
    receberContinuacaoDoRetorno({
      ...comTexto('segue a'),
      continuacaoDe: 'retorno-a',
    });
    expect(ligacaoDoNovo()).toBe('retorno-a');
    receberContinuacaoDoRetorno({
      ...comTexto('segue b'),
      continuacaoDe: 'retorno-b',
    });
    desligarContinuacao(['registro-a', ...doisRetornos]);
    for (const texto of ['segue b', 'segue a', 'antigo']) {
      expect(lerRascunho(chaveDoNovoRegistro)).toMatchObject({
        rascunho: { texto },
        continuacaoDe: null,
      });
      descartar();
    }
    expect(lerRascunho(chaveDoNovoRegistro)).toBeUndefined();
  });

  it('a continuação que perde a ligação e fica vazia dá lugar a ele', () => {
    guardarRascunho(chaveDoNovoRegistro, comTexto('antigo'));
    chegarContinuacao('retorno-a');
    expect(ligacaoDoNovo()).toBe('retorno-a');
    desligarContinuacao(['retorno-a']);
    expect(textoDe(chaveDoNovoRegistro)).toBe('antigo');
  });
});
