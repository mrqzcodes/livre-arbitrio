import { levarOTab } from '../tab-entre-lista-e-registro';

const linhas = (atual?: number) =>
  [1, 2, 3]
    .map(
      (numero) =>
        `<a id="linha-${numero}" href="/registro?id=${numero}"${numero === atual ? ' aria-current="true"' : ''}>${numero}</a>`,
    )
    .join('');

// A lista com o topo do diário (a troca de vista) e, ao lado, o registro aberto.
function montar(atual?: number, controlesDoRegistro = true) {
  document.body.innerHTML = `
    <div id="lista"><button id="troca">Lista</button>${linhas(atual)}</div>
    <div id="registro">${
      controlesDoRegistro
        ? '<div tabindex="-1" id="titulo">Escolha</div><a id="ligado" href="/registro?id=9">9</a><button id="apagar">Apagar</button>'
        : ''
    }</div>`;
}

// Aperta Tab em um controle; devolve o id de quem ficou com o foco, ou `null`
// quando a ordem é a do navegador.
function apertar(partida: string, teclas: Partial<KeyboardEvent> = {}) {
  document.getElementById(partida)!.focus();
  const preventDefault = jest.fn();
  levarOTab(
    {
      key: 'Tab',
      shiftKey: false,
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      ...teclas,
      preventDefault,
    },
    document.getElementById('lista'),
    document.getElementById('registro'),
  );
  if (!preventDefault.mock.calls.length) {
    expect(document.activeElement?.id).toBe(partida);
    return null;
  }
  return document.activeElement?.id;
}
const comShift = { shiftKey: true };

describe('Tab entre a lista e o registro ao lado', () => {
  it('do registro atual vai ao que está aberto e volta ao seguinte da lista', () => {
    montar(2);
    expect(apertar('linha-2')).toBe('ligado');
    expect(apertar('apagar')).toBe('linha-3');
  });

  it('com Shift, faz o caminho de volta', () => {
    montar(2);
    expect(apertar('linha-3', comShift)).toBe('apagar');
    expect(apertar('ligado', comShift)).toBe('linha-2');
  });

  it('do título, que recebe o foco quando o registro troca, volta ao atual e segue pelo navegador', () => {
    montar(2);
    expect(apertar('titulo', comShift)).toBe('linha-2');
    expect(apertar('titulo')).toBeNull();
  });

  it('nos outros controles, vale a ordem do navegador', () => {
    montar(2);
    for (const partida of ['troca', 'linha-1', 'linha-3', 'ligado'])
      expect(apertar(partida)).toBeNull();
    for (const partida of ['linha-1', 'linha-2', 'apagar'])
      expect(apertar(partida, comShift)).toBeNull();
  });

  it('com o atual fora das linhas desenhadas, o registro vem antes da primeira', () => {
    montar();
    expect(apertar('troca')).toBe('ligado');
    expect(apertar('apagar')).toBe('linha-1');
    expect(apertar('linha-1', comShift)).toBe('apagar');
    expect(apertar('ligado', comShift)).toBe('troca');
  });

  it('com o atual no fim da lista, o Tab sai do registro pelo navegador', () => {
    montar(3);
    expect(apertar('linha-3')).toBe('ligado');
    expect(apertar('apagar')).toBeNull();
  });

  it('o registro que ainda está chegando fica fora do caminho', () => {
    montar(1);
    const chegando = document.createElement('div');
    chegando.setAttribute('inert', '');
    document.getElementById('linha-1')!.before(chegando);
    chegando.append(document.getElementById('linha-1')!);
    expect(apertar('troca')).toBe('ligado');
    expect(apertar('apagar')).toBe('linha-2');
    expect(apertar('linha-2', comShift)).toBe('apagar');
    expect(apertar('ligado', comShift)).toBe('troca');
  });

  it('outra tecla, atalho com Tab ou registro sem controle: nada muda', () => {
    montar(2);
    expect(apertar('linha-2', { key: 'Enter' })).toBeNull();
    for (const tecla of ['altKey', 'ctrlKey', 'metaKey'])
      expect(apertar('linha-2', { [tecla]: true })).toBeNull();
    montar(2, false);
    expect(apertar('linha-2')).toBeNull();
  });
});
