// Passos repetidos dos fluxos (QA-01). Tudo pelo que a pessoa vê: papel e nome
// acessível. Os textos dos registros são sempre fictícios.
import { expect } from './apoio.mjs';

export const fusoDosTestes = {
  timezoneId: 'America/Sao_Paulo',
  locale: 'pt-BR',
};

// Fixa só a data e a hora lidas pelo app (Date); os temporizadores seguem reais.
export async function fixarDataEHora(contexto, instante) {
  await contexto.clock.setFixedTime(new Date(instante));
}

// Primeiro uso: das boas-vindas até Meu diário vazio.
export async function entrarPeloComecar(pagina) {
  await pagina.goto('/');
  await pagina.getByRole('button', { name: 'Começar' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Meu diário', level: 1 }),
  ).toBeVisible();
}

// Do Meu diário até a revisão: preenche o Novo registro com uma parte de
// pilar, uma emoção e, se pedido, o prazo da escolha.
// `registro.texto` pode ser vazio (anotação é opcional).
export async function preencherRegistro(pagina, registro) {
  const { texto, pilar, parte, emocao, prazo } = registro;
  await pagina.getByRole('button', { name: 'Novo registro' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Novo registro', level: 1 }),
  ).toBeVisible();
  if (texto) await pagina.getByRole('textbox').fill(texto);
  await pagina.getByRole('button', { name: /^Pilar e parte/ }).click();
  await pagina.getByRole('button', { name: pilar, exact: true }).click();
  await pagina.getByRole('checkbox', { name: new RegExp(`^${parte}`) }).click();
  await pagina.getByRole('button', { name: 'Confirmar' }).click();
  await pagina.getByRole('button', { name: /^Emoções/ }).click();
  await pagina.getByRole('button', { name: emocao, exact: true }).click();
  await pagina.getByRole('button', { name: 'Confirmar' }).click();
  if (prazo) {
    await pagina.getByRole('switch', { name: 'É uma escolha' }).click();
    await pagina.getByRole('radio', { name: prazo }).click();
  }
  await pagina.getByRole('button', { name: 'Revisar registro' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Revisar registro', level: 1 }),
  ).toBeVisible();
}

// Registro completo: preenche, guarda e volta ao Meu diário.
export async function guardarRegistro(pagina, registro) {
  await preencherRegistro(pagina, registro);
  await pagina.getByRole('button', { name: 'Guardar para sempre' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Registro guardado', level: 1 }),
  ).toBeVisible();
  await pagina.getByRole('button', { name: 'Voltar ao diário' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Meu diário', level: 1 }),
  ).toBeVisible();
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
