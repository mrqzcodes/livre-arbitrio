import { act, render, screen } from '@testing-library/react-native';
import {
  calcularBateriaPrincipal,
  type FonteDeRegistros,
} from '../../dados/bateria-principal';
import { diaLocalDe } from '../../dados/dia-local';
import type { RegistroCompleto } from '../../dados/repositorio';
import { FaixaLigada } from '../faixa-ligada';
import { ProvedorDeTema, TemaFixo } from '../tema';

jest.mock('../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
}));

type Ouvinte = (r: RegistroCompleto[]) => void;

function registro(peso_final: number) {
  return {
    registro: { dia_local: diaLocalDe(new Date()), peso_final },
    pilares: [],
    emocoes: [],
  } as unknown as RegistroCompleto;
}

function fonteFalsa() {
  let ouvinte: Ouvinte = () => {};
  let falhar: (e: unknown) => void = () => {};
  const fonte: FonteDeRegistros = {
    observarRegistros: (ouvinteRecebido, aoFalhar) => {
      ouvinte = ouvinteRecebido;
      falhar = aoFalhar ?? (() => {});
      return () => {};
    },
  };
  return {
    fonte,
    emitir: (registros: RegistroCompleto[]) => act(() => ouvinte(registros)),
    falhar: () => act(() => falhar(new Error('texto do registro'))),
  };
}

function montar(fonte: FonteDeRegistros, tema: 'claro' | 'escuro' = 'claro') {
  return render(
    <ProvedorDeTema>
      <TemaFixo nome={tema}>
        <FaixaLigada fonte={fonte} />
      </TemaFixo>
    </ProvedorDeTema>,
  );
}

function esperado(registros: RegistroCompleto[]) {
  const valor = calcularBateriaPrincipal(registros, diaLocalDe(new Date()));
  if (valor === 'sem-valor') throw new Error('esperava valor');
  return valor;
}

const nomeLeve = (percentual: number) => ({ name: `Leve ${percentual}%` });

describe('faixa ligada aos dados', () => {
  it('mostra os percentuais das regras da R-04 para os mesmos registros', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    const registros = [registro(100), registro(40), registro(20)];
    await emitir(registros);
    const { leve, pesado } = esperado(registros);
    expect(screen.getByRole('img', nomeLeve(leve))).toBeTruthy();
    expect(screen.getByRole('img', { name: `Pesado ${pesado}%` })).toBeTruthy();
  });

  it.each(['claro', 'escuro'] as const)(
    'atualiza quando a fonte emite de novo, no tema %s',
    async (tema) => {
      const { fonte, emitir } = fonteFalsa();
      await montar(fonte, tema);
      const antes = [registro(100)];
      const depois = [registro(100), registro(0), registro(0)];
      await emitir(antes);
      expect(
        screen.getByRole('img', nomeLeve(esperado(antes).leve)),
      ).toBeTruthy();
      await emitir(depois);
      expect(esperado(depois).leve).not.toBe(esperado(antes).leve);
      expect(
        screen.getByRole('img', nomeLeve(esperado(depois).leve)),
      ).toBeTruthy();
      expect(
        screen.queryByRole('img', nomeLeve(esperado(antes).leve)),
      ).toBeNull();
    },
  );

  it('sem registros mostra o estado sem valor', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    await emitir([]);
    expect(screen.getByRole('img', { name: /^Leve/ })).toBeTruthy();
    expect(screen.getByRole('img', { name: /^Pesado/ })).toBeTruthy();
    expect(screen.queryByRole('img', { name: /%/ })).toBeNull();
  });

  it('carregando: nada aparece', async () => {
    const { fonte } = fonteFalsa();
    await montar(fonte);
    expect(screen.queryAllByRole('img')).toHaveLength(0);
  });

  it('falha: nada aparece e nada vai ao console', async () => {
    const espioes = (['log', 'warn', 'error', 'info', 'debug'] as const).map(
      (metodo) => jest.spyOn(console, metodo).mockImplementation(() => {}),
    );
    const { fonte, falhar } = fonteFalsa();
    await montar(fonte);
    await falhar();
    expect(screen.queryAllByRole('img')).toHaveLength(0);
    for (const espiao of espioes) expect(espiao).not.toHaveBeenCalled();
    espioes.forEach((espiao) => espiao.mockRestore());
  });
});
