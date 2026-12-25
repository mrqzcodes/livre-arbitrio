import { diarioDaRota, registroDaRota } from '../rotas-do-diario';

const id = '0192f3a4-7b1c-7d2e-8f3a-5b6c7d8e9f01';
const via = '0192f3a4-7b1c-7d2e-8f3a-5b6c7d8e9f02';
const registro = (origem?: string, params: object = { id }) => ({
  name: 'registro/index',
  params: { ...params, origem },
});

describe('diarioDaRota', () => {
  it.each([
    ['meu-diario/index', 'lista', '/meu-diario'],
    ['meu-diario/linha-do-tempo', 'lista', '/meu-diario/linha-do-tempo'],
    ['meu-diario/calendario', 'calendario', '/meu-diario/calendario'],
  ])('%s é o diário em qualquer largura', (name, vista, origem) => {
    for (const tresColunas of [false, true])
      expect(diarioDaRota({ name }, tresColunas)).toEqual({ vista, origem });
  });

  it.each(['/meu-diario', '/meu-diario/linha-do-tempo'])(
    'com três colunas, o registro aberto por %s fica ao lado da lista',
    (origem) => {
      const rota = registro(origem, { id, via });
      expect(diarioDaRota(rota, true)).toEqual({
        vista: 'lista',
        origem,
        aoLado: { id, via },
      });
      expect(diarioDaRota(rota, false)).toBeUndefined();
    },
  );

  it.each(['/meu-diario/calendario', '/escolhas-e-retornos'])(
    'o registro aberto por %s tem tela própria em qualquer largura',
    (origem) => {
      expect(diarioDaRota(registro(origem), true)).toBeUndefined();
    },
  );

  it('só aceita id de registro, e origem desconhecida é a Lista', () => {
    expect(
      diarioDaRota(registro('https://evil.com', { id: 'texto' }), true),
    ).toEqual({
      vista: 'lista',
      origem: '/meu-diario',
      aoLado: { id: undefined, via: undefined },
    });
  });

  it('as confirmações e as outras áreas não são o diário', () => {
    for (const name of ['registro/apagar', 'registro/apagar-pedido', 'mais'])
      expect(diarioDaRota({ name }, true)).toBeUndefined();
  });
});

describe('registroDaRota', () => {
  const lista = { name: 'meu-diario/index' };

  it('conta os registros da pilha: o que abre a partir de outro fica acima', () => {
    const daLista = registro('/meu-diario');
    expect(registroDaRota([lista, daLista])).toEqual({
      origem: '/meu-diario',
      altura: 1,
    });
    expect(registroDaRota([lista, daLista, daLista])?.altura).toBe(2);
  });

  it('só vale com o registro na tela', () => {
    expect(registroDaRota([lista])).toBeUndefined();
    expect(
      registroDaRota([lista, registro(), { name: 'registro/apagar' }]),
    ).toBeUndefined();
    expect(registroDaRota([])).toBeUndefined();
  });
});
