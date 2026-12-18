import 'fake-indexeddb/auto';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  CATALOGO,
  validarArquivo,
  type ArquivoExportado,
} from '@livre-arbitrio/dominio';
import { RepositorioDexie } from '../../../dados/repositorio-dexie';
import { reiniciarPreferenciaEmMemoria } from '../../../ui/preferencia-de-tema';
import { ProvedorDeTema } from '../../../ui/tema';
import { textos } from '../textos';
import { nomeDoArquivo, TelaExportarDiario } from '../tela-exportar-diario';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
  }),
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
}));

function simularEsquema(esquema: 'light' | 'dark') {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (consulta: string) => ({
      matches: consulta.includes(esquema),
      media: consulta,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

let raiz: HTMLElement;
let react: Root;
const baixar = jest.fn<void, [string, string]>();
const arquivoFalso = {
  formato: 'x',
  dados: {},
} as unknown as ArquivoExportado;
const exportarDiario = jest.fn(async () => arquivoFalso);

async function montar(
  esquema: 'light' | 'dark',
  extra: Partial<Parameters<typeof TelaExportarDiario>[0]> = {},
) {
  simularEsquema(esquema);
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <TelaExportarDiario
          repositorio={{ exportarDiario }}
          baixar={baixar}
          {...extra}
        />
      </ProvedorDeTema>,
    );
  });
}

beforeEach(() => {
  localStorage.clear();
  reiniciarPreferenciaEmMemoria();
  baixar.mockReset();
  exportarDiario.mockReset();
  exportarDiario.mockImplementation(async () => arquivoFalso);
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
});
afterEach(async () => {
  jest.useRealTimers();
  await act(async () => react.unmount());
  raiz.remove();
});

const botao = () =>
  Array.from(raiz.querySelectorAll('[role="button"]')).find((elemento) =>
    elemento.textContent?.includes(textos.baixarArquivo),
  ) as HTMLElement;
const tocar = () => act(async () => userEvent.click(botao()));

async function violacoes() {
  const resultado = await axe.run(raiz, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return resultado.violations.map(
    (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
  );
}

describe('nome do arquivo', () => {
  it('usa o dia local, não o UTC, perto da meia-noite', () => {
    // 23:30 em São Paulo (UTC-3) já é o dia seguinte em UTC.
    expect(nomeDoArquivo(new Date(2026, 11, 2, 23, 30))).toBe(
      'livre-arbitrio-diario-2026-12-02.json',
    );
    expect(nomeDoArquivo(new Date(2026, 11, 3, 0, 5))).toBe(
      'livre-arbitrio-diario-2026-12-03.json',
    );
    expect(nomeDoArquivo(new Date(2026, 0, 5, 9))).toBe(
      'livre-arbitrio-diario-2026-01-05.json',
    );
  });
});

describe.each(['light', 'dark'] as const)('Exportar no tema %s', (tema) => {
  it('sem resultado, com sucesso e com falha: sem violações do axe', async () => {
    await montar(tema, { agora: () => new Date(2026, 11, 2, 10) });
    expect(await violacoes()).toEqual([]);
    await tocar();
    expect(raiz.querySelector('[role="status"]')?.textContent).toContain(
      textos.arquivoGerado,
    );
    expect(await violacoes()).toEqual([]);
    exportarDiario.mockRejectedValueOnce(new Error('x'));
    await tocar();
    expect(raiz.querySelector('[role="alert"]')).not.toBeNull();
    expect(await violacoes()).toEqual([]);
  });
});

describe('Exportar diário', () => {
  it('mostra os textos aprovados, na ordem, com o nome do arquivo', async () => {
    await montar('light', { agora: () => new Date(2026, 11, 2, 10) });
    const texto = raiz.textContent as string;
    const ordem = [
      textos.exportar,
      textos.textoDeExportar,
      textos.avisoDaSenha,
      textos.rotuloDoNomeDoArquivo,
      'livre-arbitrio-diario-2026-12-02.json',
      textos.baixarArquivo,
    ].map((trecho) => texto.indexOf(trecho));
    expect(ordem.every((posicao) => posicao >= 0)).toBe(true);
    expect([...ordem].sort((primeiro, segundo) => primeiro - segundo)).toEqual(
      ordem,
    );
    expect(raiz.querySelector('[role="alert"]')).toBeNull();
    expect(raiz.querySelector('[role="status"]')?.textContent).toBe('');
  });

  it('os textos batem com o D-06', () => {
    expect(textos.textoDeExportar).toBe(
      'O arquivo traz o diário inteiro deste aparelho. Serve como cópia de segurança e para levar o diário a outro aparelho, pelo Importar diário.',
    );
    expect(textos.avisoDaSenha).toBe(
      'O arquivo não tem senha: quem tiver o arquivo consegue ler os seus registros. Guarde em um lugar seguro.',
    );
    expect(textos.arquivoGerado).toBe('Arquivo gerado');
    expect(textos.procure('a.json')).toBe(
      'Procure a.json nos downloads do aparelho.',
    );
    expect(textos.arquivoNaoGerado).toBe('O arquivo não foi gerado');
    expect(textos.nadaMudou).toBe('Nada mudou no diário. Tente de novo.');
  });

  it('sucesso: baixa com o nome local e mostra o painel de status', async () => {
    await montar('light', { agora: () => new Date(2026, 11, 2, 23, 30) });
    await tocar();
    expect(baixar).toHaveBeenCalledTimes(1);
    expect(baixar.mock.calls[0]![1]).toBe(
      'livre-arbitrio-diario-2026-12-02.json',
    );
    const status = raiz.querySelector('[role="status"]') as HTMLElement;
    expect(status.textContent).toBe(
      'Arquivo geradoProcure livre-arbitrio-diario-2026-12-02.json nos downloads do aparelho.',
    );
    expect(raiz.querySelector('[role="alert"]')).toBeNull();
  });

  it('o instante do toque vale para nome, arquivo e mensagem, mesmo na virada do dia', async () => {
    let agoraFalso = new Date(2026, 11, 2, 23, 59, 59);
    await montar('light', { agora: () => agoraFalso });
    expect(raiz.textContent).toContain('2026-12-02.json');
    agoraFalso = new Date(2026, 11, 3, 0, 0, 1);
    await tocar();
    expect(exportarDiario).toHaveBeenCalledWith(agoraFalso.toISOString());
    expect(baixar.mock.calls[0]![1]).toBe(
      'livre-arbitrio-diario-2026-12-03.json',
    );
    const texto = raiz.textContent as string;
    expect(texto).not.toContain('2026-12-02');
    expect(texto.split('livre-arbitrio-diario-2026-12-03.json').length).toBe(3);
  });

  it('o nome mostrado muda sozinho na virada do dia', async () => {
    jest.useFakeTimers();
    let agoraFalso = new Date(2026, 11, 2, 23, 59, 0);
    await montar('light', { agora: () => agoraFalso });
    expect(raiz.textContent).toContain('2026-12-02.json');
    agoraFalso = new Date(2026, 11, 3, 0, 0, 5);
    await act(async () => {
      jest.advanceTimersByTime(62_000);
    });
    expect(raiz.textContent).toContain('2026-12-03.json');
  });

  it('falha: alerta, nada baixado, erro fora da tela; nova tentativa dá certo', async () => {
    const espiao = jest.spyOn(console, 'error').mockImplementation(() => {});
    exportarDiario.mockRejectedValueOnce(new Error('conteudo secreto'));
    await montar('light', { agora: () => new Date(2026, 11, 2, 10) });
    await tocar();
    const alerta = raiz.querySelector('[role="alert"]') as HTMLElement;
    expect(alerta.textContent).toBe(
      `${textos.arquivoNaoGerado}${textos.nadaMudou}`,
    );
    expect(raiz.textContent).not.toContain('conteudo secreto');
    expect(espiao).not.toHaveBeenCalled();
    expect(baixar).not.toHaveBeenCalled();
    await tocar();
    expect(raiz.querySelector('[role="alert"]')).toBeNull();
    expect(raiz.querySelector('[role="status"]')?.textContent).toContain(
      textos.arquivoGerado,
    );
    espiao.mockRestore();
  });

  it('falha no download também vira o erro', async () => {
    baixar.mockImplementationOnce(() => {
      throw new Error('x');
    });
    await montar('light');
    await tocar();
    expect(raiz.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('toque duplo: um só arquivo', async () => {
    let liberar: (a: ArquivoExportado) => void = () => {};
    exportarDiario.mockImplementation(
      () =>
        new Promise<ArquivoExportado>(
          (resolverPromessa) => (liberar = resolverPromessa),
        ),
    );
    await montar('light');
    await act(async () => {
      botao().click();
      botao().click();
    });
    expect(exportarDiario).toHaveBeenCalledTimes(1);
    await act(async () => liberar(arquivoFalso));
    expect(baixar).toHaveBeenCalledTimes(1);
  });

  it('o resultado repetido é inserido de novo, para o leitor de tela anunciar', async () => {
    await montar('light');
    await tocar();
    const primeiro = raiz.querySelector('[role="status"] > *');
    await tocar();
    const segundo = raiz.querySelector('[role="status"] > *');
    expect(segundo).not.toBeNull();
    expect(segundo).not.toBe(primeiro);
    expect(raiz.querySelectorAll('[role="status"]').length).toBe(1);

    exportarDiario.mockRejectedValue(new Error('x'));
    await tocar();
    const alerta1 = raiz.querySelector('[role="alert"]');
    await tocar();
    const alerta2 = raiz.querySelector('[role="alert"]');
    expect(alerta2).not.toBe(alerta1);
    expect(raiz.querySelectorAll('[role="alert"]').length).toBe(1);
  });

  it('o botão tem papel e nome, e é alcançável pelo teclado', async () => {
    await montar('light');
    expect(botao().getAttribute('role')).toBe('button');
    await act(async () => botao().focus());
    expect(document.activeElement).toBe(botao());
  });
});

// O jsdom do jest-expo não traz structuredClone, que o fake-indexeddb usa; os
// dados do diário são JSON puro.
beforeAll(() => {
  (globalThis as { structuredClone?: unknown }).structuredClone = (
    violacao: unknown,
  ) => JSON.parse(JSON.stringify(violacao));
});

describe('ida e volta com o banco de verdade', () => {
  it('o arquivo baixado é validado e importado num banco vazio com os mesmos registros', async () => {
    let ms = Date.UTC(2026, 0, 10, 15);
    const origem = new RepositorioDexie(
      'exportar-origem',
      () => new Date((ms += 1000)),
    );
    const destino = new RepositorioDexie(
      'exportar-destino',
      () => new Date((ms += 1000)),
    );
    const pilar = CATALOGO.pilares[0]!;
    const emocao = CATALOGO.emocoes[0]!.codigo;
    for (const texto of ['texto ficticio um', 'texto ficticio dois']) {
      await origem.guardarRegistro({
        tipo: 'vivencia',
        texto,
        pilares: [{ pilar: pilar.codigo, parte: pilar.partes[0]!.codigo }],
        emocoes: [{ emocao }],
      });
    }
    let baixado = '';
    let nomeBaixado = '';
    await montar('light', {
      repositorio: origem,
      baixar: (conteudo, nomeDoDownload) => {
        baixado = conteudo;
        nomeBaixado = nomeDoDownload;
      },
      agora: () => new Date(2026, 11, 2, 23, 30),
    });
    await tocar();
    // O banco simulado responde fora do ciclo do React: espera o download.
    for (let contador = 0; contador < 100 && !baixado; contador++)
      await act(
        async () =>
          new Promise((resolverPromessa) => setTimeout(resolverPromessa, 20)),
      );
    expect(nomeBaixado).toBe('livre-arbitrio-diario-2026-12-02.json');
    const validacao = validarArquivo(JSON.parse(baixado));
    if (!validacao.valido) throw new Error('arquivo baixado inválido');
    const resumo = await destino.importarArquivo(validacao.arquivo);
    expect(resumo).toEqual({ entraram: 2, ja_existiam: 0, recusados: 0 });
    const dadosDaOrigem = await origem.lerDadosDoDiario();
    const dadosDoDestino = await destino.lerDadosDoDiario();
    expect(dadosDoDestino.registros).toEqual(dadosDaOrigem.registros);
    expect(dadosDoDestino.registro_pilares).toEqual(
      dadosDaOrigem.registro_pilares,
    );
    expect(dadosDoDestino.registro_emocoes).toEqual(
      dadosDaOrigem.registro_emocoes,
    );
    expect(dadosDoDestino.registros.length).toBe(2);
    origem.fechar();
    destino.fechar();
  });
});
