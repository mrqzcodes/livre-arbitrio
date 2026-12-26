import { SEM_VALOR } from '../../../dados/bateria-principal';
import {
  avisarRegistroApagado,
  avisarRegistroGuardado,
  descartarAVolta,
  descartarOJaVisto,
  esquecerAVolta,
  lerVolta,
  marcarComoVistas,
  semVolta,
} from '../volta-ao-diario';
import { registroEm } from './fixtures';

const antigo = registroEm(2026, 11, 20, 8, 0, { id: 'antigo' });
const novo = registroEm(2026, 11, 20, 9, 0, { id: 'novo' });
const outro = registroEm(2026, 11, 20, 10, 0, { id: 'outro' });
const antes = { leve: 80, pesado: 20 };

beforeEach(esquecerAVolta);

describe('volta ao diário', () => {
  it('sem guardar nem apagar, não há o que mostrar, nem com o valor diferente', () => {
    expect(lerVolta([antigo])).toBe(semVolta);
    marcarComoVistas(antes);
    expect(lerVolta([antigo, novo])).toBe(semVolta);
  });

  it('guardado: sai do que a pessoa viu, e as baterias esperam a folha e o espaço', () => {
    marcarComoVistas(antes);
    avisarRegistroGuardado('novo');
    expect(lerVolta([novo, antigo])).toEqual({
      partida: antes,
      novos: ['novo'],
      espera: 360 + 650,
    });
  });

  it('sem valor antigo, não inventa um', () => {
    avisarRegistroGuardado('novo');
    expect(lerVolta([novo])).toEqual({ novos: ['novo'], espera: 0 });
    marcarComoVistas(SEM_VALOR);
    expect(lerVolta([novo]).partida).toBe(SEM_VALOR);
  });

  it('apagado: sai do valor antigo na hora, sem registro novo', () => {
    marcarComoVistas(antes);
    avisarRegistroApagado(['novo']);
    expect(lerVolta([antigo])).toEqual({
      partida: antes,
      novos: [],
      espera: 0,
    });
  });

  it('vários guardados em seguida chegam juntos; o apagado antes de aparecer não', () => {
    marcarComoVistas(antes);
    avisarRegistroGuardado('novo');
    avisarRegistroGuardado('outro');
    expect(lerVolta([outro, novo, antigo]).novos).toEqual(['novo', 'outro']);
    avisarRegistroApagado(['outro']);
    expect(lerVolta([novo, antigo]).novos).toEqual(['novo']);
  });

  it('no Calendário, as baterias esperam só a folha', () => {
    marcarComoVistas(antes);
    avisarRegistroGuardado('novo');
    expect(lerVolta([novo, antigo], false).espera).toBe(360);
  });

  it('o já visto não se repete, nem o que foi apagado em outra aba e voltou por importação', () => {
    marcarComoVistas(antes);
    avisarRegistroGuardado('novo');
    descartarOJaVisto([novo, antigo]);
    expect(lerVolta([novo, antigo])).toBe(semVolta);
    avisarRegistroGuardado('outro');
    descartarOJaVisto([novo, antigo]);
    descartarAVolta();
    expect(lerVolta([outro, novo, antigo])).toBe(semVolta);
  });

  it('o guardado que a leitura ainda não trouxe chega com a próxima', () => {
    marcarComoVistas(antes);
    avisarRegistroGuardado('novo');
    descartarOJaVisto([antigo]);
    // Sem ele, não há o que mostrar.
    expect(lerVolta([antigo])).toBe(semVolta);
    expect(lerVolta([novo, antigo])).toEqual({
      partida: antes,
      novos: ['novo'],
      espera: 360 + 650,
    });
  });

  it('com o diário apagado, nada fica na memória', () => {
    marcarComoVistas(antes);
    avisarRegistroGuardado('novo');
    esquecerAVolta();
    expect(lerVolta([novo])).toBe(semVolta);
    avisarRegistroGuardado('novo');
    expect(lerVolta([novo]).partida).toBeUndefined();
  });
});
