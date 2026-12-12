import {
  hrefDaConfirmacao,
  hrefDaConfirmacaoDoPedido,
  hrefDoRegistro,
  hrefDoRetorno,
  lerId,
  lerOrigem,
  origemPadrao,
} from '../rotas';

describe('lerOrigem', () => {
  it.each([
    '/meu-diario',
    '/meu-diario/linha-do-tempo',
    '/meu-diario/calendario',
    '/escolhas-e-retornos',
  ])('aceita %s', (rota) => {
    expect(lerOrigem(rota)).toBe(rota);
  });

  it.each([
    undefined,
    '',
    ['/meu-diario/calendario'],
    [],
    'https://evil.com',
    '//evil.com',
    '/\\evil.com',
    'javascript:alert(1)',
    '/meu-diario/../x',
    '/meu-diario?x=1',
    '/MEU-DIARIO',
    '/meu-diario/',
    ' /meu-diario',
  ])('cai em Meu diário com %j', (entrada) => {
    expect(lerOrigem(entrada as string | string[] | undefined)).toBe(
      origemPadrao,
    );
    expect(origemPadrao).toBe('/meu-diario');
  });
});

describe('lerId', () => {
  const uuid = '0192f3a4-7b1c-7d2e-8f3a-5b6c7d8e9f01';

  it('aceita UUID, em maiúsculas também', () => {
    expect(lerId(uuid)).toBe(uuid);
    expect(lerId(uuid.toUpperCase())).toBe(uuid.toUpperCase());
  });

  it.each([
    undefined,
    '',
    'abc',
    [uuid],
    `${uuid}x`,
    ` ${uuid}`,
    `${uuid}\n`,
    '../etc/passwd',
    '<script>',
    '0192f3a4-7b1c-7d2e-8f3a-5b6c7d8e9f0',
  ])('devolve undefined com %j', (entrada) => {
    expect(lerId(entrada as string | string[] | undefined)).toBeUndefined();
  });
});

describe('hrefs', () => {
  it('só levam id, origem e, se houver, via', () => {
    expect(hrefDoRegistro({ id: 'a', origem: '/meu-diario' })).toEqual({
      pathname: '/registro',
      params: { id: 'a', origem: '/meu-diario' },
    });
    expect(
      hrefDaConfirmacao({ id: 'a', origem: '/meu-diario', via: 'b' }),
    ).toEqual({
      pathname: '/registro/apagar',
      params: { id: 'a', origem: '/meu-diario', via: 'b' },
    });
  });
});

describe('hrefDoRetorno', () => {
  it('leva só o id da escolha', () => {
    expect(hrefDoRetorno('abc')).toEqual({
      pathname: '/registro/retorno',
      params: { id: 'abc' },
    });
  });
});

describe('hrefDaConfirmacaoDoPedido', () => {
  it('leva só id, origem e via', () => {
    expect(
      hrefDaConfirmacaoDoPedido({ id: 'x', origem: '/escolhas-e-retornos' }),
    ).toEqual({
      pathname: '/registro/apagar-pedido',
      params: { id: 'x', origem: '/escolhas-e-retornos' },
    });
  });
});
