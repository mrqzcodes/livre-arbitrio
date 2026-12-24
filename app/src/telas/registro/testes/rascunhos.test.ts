import { rascunhoVazio } from '../fluxo-do-registro';
import {
  apagarRascunhos,
  apagarTodosOsRascunhos,
  chaveDoNovoRegistro,
  guardarRascunho,
  haNovoRegistroComecado,
  lerRascunho,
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
