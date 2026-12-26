// Passos repetidos dos fluxos (QA-01). Tudo pelo que a pessoa vê: papel e nome
// acessível. Os textos dos registros são sempre fictícios.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect } from './apoio.mjs';

export const fusoDosTestes = {
  timezoneId: 'America/Sao_Paulo',
  locale: 'pt-BR',
};

// Fixa só a data e a hora lidas pelo app (Date), nas páginas abertas e nas próximas;
// chamada de novo, muda o instante. Não usa `clock.setFixedTime`: ele troca também o
// requestAnimationFrame do app por um simulado, fora do passo dos quadros reais, que
// são os que o Playwright compara para dizer que um elemento parou. Com a folha
// ainda subindo, dois quadros reais iguais bastavam, e o clique se perdia (QA-05).
export async function fixarDataEHora(contexto, instante) {
  const fixar = (agora) => {
    globalThis.Date = new Proxy(Date, {
      construct: (DataReal, partes) =>
        new DataReal(...(partes.length ? partes : [agora])),
      get: (DataReal, nome) => (nome === 'now' ? () => agora : DataReal[nome]),
    });
  };
  const milissegundos = new Date(instante).getTime();
  await contexto.addInitScript(fixar, milissegundos);
  for (const pagina of contexto.pages())
    await pagina.evaluate(fixar, milissegundos);
}

// Primeiro uso: das boas-vindas até Meu diário vazio.
export async function entrarPeloComecar(pagina) {
  await pagina.goto('/');
  await pagina.getByRole('button', { name: 'Começar' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Meu diário', level: 1 }),
  ).toBeVisible();
}

// Segura a leitura dos registros, em toda página aberta daqui em diante, até a
// função devolvida soltá-la: uma transação de escrita fica aberta na tabela
// `registro`, e a leitura da faixa espera por ela. A leitura das boas-vindas
// (tabela `preferencia`) não espera. Outra tabela: `pedido_retorno`, das marcas
// de que o pedido de retorno depende.
export async function segurarALeitura(pagina, tabelaPresa = 'registro') {
  await pagina.addInitScript((nomeDaTabela) => {
    window.__soltar = false;
    const abrir = indexedDB.open('livre-arbitrio');
    abrir.onsuccess = () => {
      const tabela = abrir.result
        .transaction(nomeDaTabela, 'readwrite')
        .objectStore(nomeDaTabela);
      const manter = () => {
        if (!window.__soltar) tabela.get('inexistente').onsuccess = manter;
      };
      manter();
    };
  }, tabelaPresa);
  return () =>
    pagina.evaluate(() => {
      window.__soltar = true;
    });
}

// Segura a leitura dos registros que a próxima gravação provoca, até a função devolvida
// soltá-la: outra transação de escrita entra na fila atrás da que grava. O Dexie guarda
// a função que abre transações; por isso o desvio é no primeiro uso da tabela.
export async function segurarALeituraDepoisDeGravar(pagina) {
  await pagina.evaluate(() => {
    window.__soltar = false;
    const { objectStore: abrirTabela } = IDBTransaction.prototype;
    IDBTransaction.prototype.objectStore = function (nome) {
      if (nome === 'registro' && this.mode === 'readwrite') {
        IDBTransaction.prototype.objectStore = abrirTabela;
        const tabela = this.db
          .transaction('registro', 'readwrite')
          .objectStore('registro');
        const manter = () => {
          if (!window.__soltar) tabela.get('inexistente').onsuccess = manter;
        };
        manter();
      }
      return abrirTabela.call(this, nome);
    };
  });
  return () =>
    pagina.evaluate(() => {
      window.__soltar = true;
    });
}

// Do Meu diário até a revisão, pelos passos Escrever e Marcar: uma parte de
// pilar, uma emoção e, se pedido, o prazo da escolha.
// `registro.texto` pode ser vazio (anotação é opcional).
export async function preencherRegistro(pagina, registro) {
  const { texto, pilar, parte, emocao, prazo } = registro;
  await pagina.getByRole('button', { name: 'Novo registro' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Novo registro', level: 1 }),
  ).toBeAttached();
  if (texto) await pagina.getByRole('textbox').fill(texto);
  await pagina.getByRole('button', { name: 'Continuar', exact: true }).click();
  await pagina.getByRole('button', { name: pilar, exact: true }).click();
  await pagina.getByRole('checkbox', { name: new RegExp(`^${parte}`) }).click();
  await pagina.getByRole('button', { name: emocao, exact: true }).click();
  if (prazo) {
    await pagina.getByRole('switch', { name: 'É uma escolha' }).click();
    await pagina.getByRole('radio', { name: prazo }).click();
  }
  await pagina.getByRole('button', { name: 'Revisar registro' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Revisar registro', level: 1 }),
  ).toBeVisible();
}

// Preenche, guarda e fica em Registro guardado.
export async function guardarSemVoltar(pagina, registro) {
  await preencherRegistro(pagina, registro);
  await pagina.getByRole('button', { name: 'Guardar para sempre' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Registro guardado', level: 1 }),
  ).toBeVisible();
}

// Registro completo: preenche, guarda e volta ao Meu diário.
export async function guardarRegistro(pagina, registro) {
  await guardarSemVoltar(pagina, registro);
  await pagina.getByRole('button', { name: 'Voltar ao diário' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Meu diário', level: 1 }),
  ).toBeVisible();
}

// Gera e importa registros fictícios (200, se não pedir outra quantidade): semente
// 1, dia final 2026-12-15, com escolhas que já pedem o retorno e outras antes do
// prazo.
export async function importarFicticios(pagina, quantidade = 200) {
  const raiz = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
  const pasta = mkdtempSync(join(tmpdir(), 'livre-arbitrio-'));
  try {
    const arquivo = join(pasta, 'registros.json');
    execFileSync(
      process.execPath,
      [
        join(raiz, 'scripts', 'gerar-registros-ficticios.mjs'),
        arquivo,
        String(quantidade),
        '1',
      ],
      { stdio: 'pipe' },
    );
    await pagina.goto('/privacidade-e-dados/importar');
    const [seletor] = await Promise.all([
      pagina.waitForEvent('filechooser'),
      pagina.getByRole('button', { name: 'Escolher arquivo' }).click(),
    ]);
    await seletor.setFiles(arquivo);
    await expect(pagina.getByText('Importação concluída')).toBeVisible();
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

export const baterias = (pagina) => ({
  leve: pagina.getByRole('img', { name: /^Leve/ }).first(),
  pesado: pagina.getByRole('img', { name: /^Pesado/ }).first(),
});

// Privacidade e dados > Apagar o diário inteiro, com a confirmação digitada.
export async function apagarODiarioInteiro(pagina) {
  await pagina.getByRole('link', { name: 'Privacidade e dados' }).click();
  await pagina.getByRole('button', { name: 'Apagar o diário inteiro' }).click();
  await pagina
    .getByRole('textbox', { name: 'Para confirmar, digite APAGAR' })
    .fill('APAGAR');
  await pagina
    .getByRole('button', { name: 'Apagar o diário', exact: true })
    .click();
}

// Escolhas e retornos só tem o que está perto da tela (RD-08): rola até o
// elemento existir.
export async function rolarEscolhasAte(pagina, alvo) {
  await expect(async () => {
    await pagina.getByTestId('lista-de-escolhas').evaluate((elemento) => {
      elemento.scrollTop += 600;
    });
    await expect(alvo).toBeVisible({ timeout: 200 });
  }).toPass({ intervals: [100], timeout: 20_000 });
}
