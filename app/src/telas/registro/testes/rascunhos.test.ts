import { rascunhoVazio } from '../fluxo-do-registro';
import {
  apagarRascunhos,
  apagarTodosOsRascunhos,
  chaveDoNovoRegistro,
  guardarRascunho,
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
