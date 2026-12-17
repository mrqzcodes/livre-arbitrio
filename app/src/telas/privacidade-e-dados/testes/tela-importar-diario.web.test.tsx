import 'fake-indexeddb/auto';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { CATALOGO } from '@livre-arbitrio/dominio';
import { RepositorioDexie } from '../../../dados/repositorio-dexie';
import { reiniciarPreferenciaEmMemoria } from '../../../ui/preferencia-de-tema';
import { ProvedorDeTema } from '../../../ui/tema';
import {
  escolherArquivoJson,
  type ArquivoEscolhido,
} from '../escolher-arquivo';
import { textos } from '../textos';
import {
  LIMITE_DE_BYTES_DO_ARQUIVO,
  TelaImportarDiario,
} from '../tela-importar-diario';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// O jsdom não traz `structuredClone`, que o Dexie usa nos testes.
globalThis.structuredClone ??= <Tipo,>(valor: Tipo): Tipo =>
  JSON.parse(JSON.stringify(valor)) as Tipo;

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
const contagemZerada = { entraram: 0, ja_existiam: 0, recusados: 0 };
const importarArquivo = jest.fn(async () => contagemZerada);
const lerIdentificadorDoDiario = jest.fn(
  async (): Promise<string | null> => null,
);
const escolher = jest.fn<Promise<ArquivoEscolhido | null>, []>();

function arquivoCom(conteudo: string, tamanho?: number): ArquivoEscolhido {
  return {
    size: tamanho ?? conteudo.length,
    text: async () => conteudo,
  };
}

async function montar(
  esquema: 'light' | 'dark' = 'light',
  extra: Partial<Parameters<typeof TelaImportarDiario>[0]> = {},
) {
  simularEsquema(esquema);
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <TelaImportarDiario
          repositorio={{ importarArquivo, lerIdentificadorDoDiario }}
          escolher={escolher}
          {...extra}
        />
      </ProvedorDeTema>,
    );
  });
}

beforeEach(() => {
  localStorage.clear();
  reiniciarPreferenciaEmMemoria();
  importarArquivo.mockReset();
  lerIdentificadorDoDiario.mockReset();
  lerIdentificadorDoDiario.mockResolvedValue('diario-visto');
  importarArquivo.mockImplementation(async () => contagemZerada);
  escolher.mockReset();
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
});
afterEach(async () => {
  await act(async () => react.unmount());
  raiz.remove();
});

const botao = () =>
  Array.from(raiz.querySelectorAll('[role="button"]')).find(
    (elemento) =>
      elemento.getAttribute('aria-label')?.startsWith('Escolher') ||
      elemento.getAttribute('aria-label')?.startsWith('Conferindo'),
  ) as HTMLElement;
const tocar = () => act(async () => userEvent.click(botao()));
// Com o Dexie de verdade a gravação leva alguns instantes reais.
const esperarOResultado = () =>
  act(async () => {
    for (let tentativa = 0; tentativa < 100; tentativa++) {
      const conferindo =
        botao().getAttribute('aria-label') === textos.conferindoOArquivo;
      if (!conferindo && raiz.querySelector('[role="status"]')?.textContent)
        return;
      await new Promise((resolver) => setTimeout(resolver, 20));
    }
  });

async function violacoes() {
  const resultado = await axe.run(raiz, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return resultado.violations.map(
    (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
  );
}

// Um diário válido de verdade: o que o próprio app exporta, vazio.
let diarioVazioValido = '';
beforeAll(async () => {
  const vazio = new RepositorioDexie('vazio-pd03', () => new Date());
  diarioVazioValido = JSON.stringify(
    await vazio.exportarDiario('2026-02-01T12:00:00.000Z'),
  );
  vazio.fechar();
});

describe('textos', () => {
  it('batem com o D-06 e com a decisão do Eli sobre recusados', () => {
    expect(textos.textoDeImportar).toBe(
      'Escolha um arquivo baixado em Exportar diário. Entram só os registros que ainda não estão neste aparelho; os que já estão não mudam.',
    );
    expect(textos.conferindoOArquivo).toBe('Conferindo o arquivo…');
    expect(textos.explicacaoDosRecusados).toBe(
      'Recusados são itens com dados que o app não reconhece ou retornos de uma escolha que já tem retorno; eles ficaram de fora.',
    );
    expect(textos.nadaDoQueEstavaMudou).toBe(
      'Nada do que já estava no diário mudou.',
    );
    expect(textos.precisaSerDiarioExportado).toBe(
      'O arquivo precisa ser um diário baixado em Exportar diário, sem alterações. Nada mudou no diário.',
    );
  });
});

describe.each(['light', 'dark'] as const)('Importar no tema %s', (esquema) => {
  it('sem resultado, com sucesso, com recusados e com erro: sem violações do axe', async () => {
    await montar(esquema);
    expect(await violacoes()).toEqual([]);
    escolher.mockResolvedValueOnce(arquivoCom(diarioVazioValido));
    importarArquivo.mockResolvedValueOnce({
      entraram: 2,
      ja_existiam: 1,
      recusados: 3,
    });
    await tocar();
    expect(raiz.querySelector('[role="status"]')?.textContent).toContain(
      textos.importacaoConcluida,
    );
    expect(await violacoes()).toEqual([]);
    escolher.mockResolvedValueOnce(arquivoCom('isto não é json'));
    await tocar();
    expect(raiz.querySelector('[role="alert"]')).not.toBeNull();
    expect(await violacoes()).toEqual([]);
  });
});

describe('Importar diário', () => {
  it('abre com o texto e o botão, sem resultado', async () => {
    await montar();
    expect(raiz.textContent).toContain(textos.textoDeImportar);
    expect(botao().getAttribute('aria-label')).toBe(textos.escolherArquivo);
    expect(raiz.querySelector('[role="alert"]')).toBeNull();
    expect(raiz.querySelector('[role="status"]')?.textContent).toBe('');
  });

  it('arquivo válido: mostra as contagens na ordem e a frase de sempre, sem a de recusados', async () => {
    await montar();
    escolher.mockResolvedValueOnce(arquivoCom(diarioVazioValido));
    importarArquivo.mockResolvedValueOnce({
      entraram: 4,
      ja_existiam: 2,
      recusados: 0,
    });
    await tocar();
    const status = raiz.querySelector('[role="status"]')?.textContent as string;
    expect(status).toBe(
      'Importação concluídaEntraram4Já estavam no diário2Recusados0Nada do que já estava no diário mudou.',
    );
    expect(raiz.querySelector('[role="alert"]')).toBeNull();
    expect(importarArquivo).toHaveBeenCalledTimes(1);
  });

  it('com recusados mostra a explicação; sem recusados, não', async () => {
    await montar();
    escolher.mockResolvedValueOnce(arquivoCom(diarioVazioValido));
    importarArquivo.mockResolvedValueOnce({
      entraram: 0,
      ja_existiam: 0,
      recusados: 1,
    });
    await tocar();
    expect(raiz.querySelector('[role="status"]')?.textContent).toContain(
      textos.explicacaoDosRecusados,
    );
    escolher.mockResolvedValueOnce(arquivoCom(diarioVazioValido));
    await tocar();
    expect(raiz.querySelector('[role="status"]')?.textContent).not.toContain(
      textos.explicacaoDosRecusados,
    );
  });

  it.each([
    ['não é JSON', arquivoCom('{ isto não é json')],
    ['não passa na validação', arquivoCom('{"formato":"outro"}')],
    [
      'versão de formato desconhecida',
      arquivoCom(
        diarioVazioValido.replace(
          /"versao_formato":\d+/,
          '"versao_formato":99',
        ),
      ),
    ],
    [
      'acima do limite de tamanho',
      {
        size: LIMITE_DE_BYTES_DO_ARQUIVO + 1,
        text: jest.fn(async () => diarioVazioValido),
      },
    ],
  ])(
    'arquivo inválido (%s): alerta, nada gravado, botão vira "Escolher outro arquivo"',
    async (_nome, arquivo) => {
      await montar();
      escolher.mockResolvedValueOnce(arquivo);
      await tocar();
      const alerta = raiz.querySelector('[role="alert"]') as HTMLElement;
      expect(alerta.textContent).toBe(
        `${textos.arquivoNaoReconhecido}${textos.precisaSerDiarioExportado}`,
      );
      expect(importarArquivo).not.toHaveBeenCalled();
      expect(botao().getAttribute('aria-label')).toBe(
        textos.escolherOutroArquivo,
      );
      expect(raiz.querySelector('[role="status"]')?.textContent).toBe('');
    },
  );

  it('o tamanho é conferido antes de ler o arquivo', async () => {
    await montar();
    const lerTexto = jest.fn(async () => '');
    escolher.mockResolvedValueOnce({
      size: LIMITE_DE_BYTES_DO_ARQUIVO + 1,
      text: lerTexto,
    });
    await tocar();
    expect(lerTexto).not.toHaveBeenCalled();
  });

  it('tamanho igual ao limite é lido e importado uma vez', async () => {
    await montar();
    const lerTexto = jest.fn(async () => diarioVazioValido);
    escolher.mockResolvedValueOnce({
      size: LIMITE_DE_BYTES_DO_ARQUIVO,
      text: lerTexto,
    });
    await tocar();
    expect(lerTexto).toHaveBeenCalledTimes(1);
    expect(importarArquivo).toHaveBeenCalledTimes(1);
    expect(raiz.querySelector('[role="alert"]')).toBeNull();
  });

  it('seletor que nunca resolve não impede uma nova tentativa', async () => {
    await montar();
    escolher.mockReturnValueOnce(new Promise(() => {}));
    await tocar();
    escolher.mockResolvedValueOnce(arquivoCom(diarioVazioValido));
    await tocar();
    expect(importarArquivo).toHaveBeenCalledTimes(1);
    expect(raiz.querySelector('[role="status"]')?.textContent).toContain(
      textos.importacaoConcluida,
    );
  });

  it('dois seletores que devolvem arquivo geram uma só importação enquanto a primeira não termina', async () => {
    await montar();
    let concluirPrimeira: (contagens: typeof contagemZerada) => void = () => {};
    importarArquivo.mockImplementationOnce(
      () => new Promise((resolver) => (concluirPrimeira = resolver)),
    );
    let entregarPrimeiroArquivo: (arquivo: ArquivoEscolhido) => void = () => {};
    let entregarSegundoArquivo: (arquivo: ArquivoEscolhido) => void = () => {};
    escolher.mockReturnValueOnce(
      new Promise((resolver) => (entregarPrimeiroArquivo = resolver)),
    );
    escolher.mockReturnValueOnce(
      new Promise((resolver) => (entregarSegundoArquivo = resolver)),
    );
    // Os dois seletores abrem antes de qualquer arquivo chegar.
    await tocar();
    await tocar();
    expect(escolher).toHaveBeenCalledTimes(2);
    await act(async () =>
      entregarPrimeiroArquivo(arquivoCom(diarioVazioValido)),
    );
    await act(async () =>
      entregarSegundoArquivo(arquivoCom(diarioVazioValido)),
    );
    expect(importarArquivo).toHaveBeenCalledTimes(1);
    await act(async () => concluirPrimeira(contagemZerada));
    expect(importarArquivo).toHaveBeenCalledTimes(1);
  });

  it('arquivo inválido não muda o diário (Dexie de verdade)', async () => {
    const repositorio = new RepositorioDexie('invalido-pd03', () => new Date());
    try {
      const pilar = CATALOGO.pilares[0]!;
      await repositorio.guardarRegistro({
        tipo: 'vivencia',
        texto: 'texto ficticio',
        pilares: [{ pilar: pilar.codigo, parte: pilar.partes[0]!.codigo }],
        emocoes: [{ emocao: CATALOGO.emocoes[0]!.codigo }],
      });
      const antes = JSON.stringify(
        await repositorio.exportarDiario('2026-02-01T12:00:00.000Z'),
      );
      await montar('light', { repositorio });
      escolher.mockResolvedValueOnce(arquivoCom('{"formato":"outro"}'));
      await tocar();
      expect(raiz.querySelector('[role="alert"]')).not.toBeNull();
      const depois = JSON.stringify(
        await repositorio.exportarDiario('2026-02-01T12:00:00.000Z'),
      );
      expect(depois).toBe(antes);
    } finally {
      repositorio.fechar();
    }
  });

  it('lê o identificador do diário antes do arquivo e o passa à importação', async () => {
    await montar();
    const ordem: string[] = [];
    lerIdentificadorDoDiario.mockImplementationOnce(async () => {
      ordem.push('identificador');
      return 'diario-visto';
    });
    escolher.mockResolvedValueOnce({
      size: 10,
      text: async () => {
        ordem.push('arquivo');
        return diarioVazioValido;
      },
    });
    await tocar();
    expect(ordem).toEqual(['identificador', 'arquivo']);
    expect(importarArquivo).toHaveBeenCalledWith(
      expect.anything(),
      'diario-visto',
    );
  });

  it('falha ao ler o identificador é falha da importação, sem conferência desligada', async () => {
    await montar();
    lerIdentificadorDoDiario.mockRejectedValueOnce(new Error('falha'));
    escolher.mockResolvedValueOnce(arquivoCom(diarioVazioValido));
    await tocar();
    expect(importarArquivo).not.toHaveBeenCalled();
    expect(raiz.querySelector('[role="alert"]')?.textContent).toContain(
      textos.falhaAoImportar,
    );
  });

  it('diário apagado durante a leitura do arquivo: mostra a falha e nada é gravado (Dexie de verdade)', async () => {
    const repositorio = new RepositorioDexie(
      'cancelada-pd06',
      () => new Date(),
    );
    const origem = new RepositorioDexie(
      'cancelada-pd06-origem',
      () => new Date(),
    );
    try {
      const pilar = CATALOGO.pilares[0]!;
      await origem.guardarRegistro({
        tipo: 'vivencia',
        texto: 'texto ficticio',
        pilares: [{ pilar: pilar.codigo, parte: pilar.partes[0]!.codigo }],
        emocoes: [{ emocao: CATALOGO.emocoes[0]!.codigo }],
      });
      const conteudo = JSON.stringify(
        await origem.exportarDiario('2026-02-01T12:00:00.000Z'),
      );
      await montar('light', { repositorio });
      escolher.mockResolvedValueOnce({
        size: conteudo.length,
        text: async () => {
          await repositorio.apagarDiario(); // outra aba apaga durante a leitura
          return conteudo;
        },
      });
      await tocar();
      await esperarOResultado();
      expect(raiz.querySelector('[role="alert"]')?.textContent).toContain(
        textos.falhaAoImportar,
      );
      expect((await repositorio.lerDadosDoDiario()).registros).toHaveLength(0);
      // De novo, sem apagamento no meio: entra.
      escolher.mockResolvedValueOnce(arquivoCom(conteudo));
      await tocar();
      await esperarOResultado();
      expect((await repositorio.lerDadosDoDiario()).registros).toHaveLength(1);
    } finally {
      repositorio.fechar();
      origem.fechar();
    }
  });

  it('cancelar o seletor não muda nada na tela', async () => {
    await montar();
    escolher.mockResolvedValueOnce(null);
    await tocar();
    expect(raiz.querySelector('[role="alert"]')).toBeNull();
    expect(raiz.querySelector('[role="status"]')?.textContent).toBe('');
    expect(botao().getAttribute('aria-label')).toBe(textos.escolherArquivo);
  });

  it('enquanto confere, o botão mostra "Conferindo o arquivo…" e uma segunda importação não começa', async () => {
    await montar();
    let concluirImportacao: (
      contagens: typeof contagemZerada,
    ) => void = () => {};
    importarArquivo.mockImplementationOnce(
      () => new Promise((resolver) => (concluirImportacao = resolver)),
    );
    escolher.mockResolvedValue(arquivoCom(diarioVazioValido));
    await tocar();
    expect(botao().getAttribute('aria-label')).toBe(textos.conferindoOArquivo);
    await tocar();
    expect(escolher).toHaveBeenCalledTimes(1);
    expect(importarArquivo).toHaveBeenCalledTimes(1);
    await act(async () => concluirImportacao(contagemZerada));
    expect(botao().getAttribute('aria-label')).toBe(textos.escolherArquivo);
    await tocar();
    expect(escolher).toHaveBeenCalledTimes(2);
  });

  it('falha de leitura ou de gravação de arquivo válido: alerta próprio, sem texto do arquivo', async () => {
    await montar();
    escolher.mockResolvedValue(arquivoCom(diarioVazioValido));
    importarArquivo.mockRejectedValueOnce(new Error('conteudo-secreto'));
    await tocar();
    const alerta = raiz.querySelector('[role="alert"]') as HTMLElement;
    expect(alerta.textContent).toContain(textos.falhaAoImportar);
    expect(alerta.textContent).not.toContain('conteudo-secreto');
    expect(alerta.textContent).not.toContain(textos.arquivoNaoReconhecido);
    escolher.mockResolvedValueOnce({
      size: 10,
      text: async () => {
        throw new Error('falha de leitura');
      },
    });
    await tocar();
    expect(raiz.querySelector('[role="alert"]')?.textContent).toContain(
      textos.falhaAoImportar,
    );
  });
});

describe('arquivo exportado pelo app', () => {
  it('importa em outro aparelho e importar de novo não duplica', async () => {
    const origem = new RepositorioDexie('origem-pd03', () => new Date());
    const destino = new RepositorioDexie('destino-pd03', () => new Date());
    try {
      const pilar = CATALOGO.pilares[0]!;
      const emocao = CATALOGO.emocoes[0]!.codigo;
      await origem.guardarRegistro({
        tipo: 'vivencia',
        texto: 'texto ficticio',
        pilares: [{ pilar: pilar.codigo, parte: pilar.partes[0]!.codigo }],
        emocoes: [{ emocao }],
      });
      const exportado = JSON.stringify(
        await origem.exportarDiario('2026-02-01T12:00:00.000Z'),
      );
      await montar('light', { repositorio: destino });
      escolher.mockImplementation(async () => arquivoCom(exportado));
      await tocar();
      await esperarOResultado();
      expect(raiz.querySelector('[role="status"]')?.textContent).toContain(
        'Entraram1Já estavam no diário0Recusados0',
      );
      await tocar();
      await esperarOResultado();
      expect(raiz.querySelector('[role="status"]')?.textContent).toContain(
        'Entraram0Já estavam no diário1Recusados0',
      );
    } finally {
      origem.fechar();
      destino.fechar();
    }
  });
});

describe('seletor de arquivo', () => {
  it('remove a entrada anterior que sobrou antes de criar outra', () => {
    const clique = jest
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => {});
    void escolherArquivoJson();
    const primeira = document.querySelector('input[type="file"]');
    void escolherArquivoJson();
    expect(document.body.contains(primeira)).toBe(false);
    expect(document.querySelectorAll('input[type="file"]')).toHaveLength(1);
    clique.mockRestore();
  });

  it('abre só com .json, devolve o arquivo escolhido e some do documento', async () => {
    const entradas: HTMLInputElement[] = [];
    const clique = jest
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(function (this: HTMLInputElement) {
        entradas.push(this);
      });
    const promessa = escolherArquivoJson();
    const entrada = entradas[0]!;
    expect(entrada.type).toBe('file');
    expect(entrada.accept).toBe('.json');
    expect(document.body.contains(entrada)).toBe(true);
    const arquivo = new File(['{}'], 'diario.json');
    Object.defineProperty(entrada, 'files', { value: [arquivo] });
    entrada.dispatchEvent(new Event('change'));
    await expect(promessa).resolves.toBe(arquivo);
    expect(document.body.contains(entrada)).toBe(false);
    clique.mockRestore();
  });

  it('cancelar devolve nulo e escolher o mesmo arquivo de novo funciona', async () => {
    const entradas: HTMLInputElement[] = [];
    const clique = jest
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(function (this: HTMLInputElement) {
        entradas.push(this);
      });
    const primeira = escolherArquivoJson();
    entradas[0]!.dispatchEvent(new Event('cancel'));
    await expect(primeira).resolves.toBeNull();
    const arquivo = new File(['{}'], 'diario.json');
    for (let vez = 0; vez < 2; vez++) {
      const promessa = escolherArquivoJson();
      Object.defineProperty(entradas.at(-1)!, 'files', { value: [arquivo] });
      entradas.at(-1)!.dispatchEvent(new Event('change'));
      await expect(promessa).resolves.toBe(arquivo);
    }
    clique.mockRestore();
  });
});
