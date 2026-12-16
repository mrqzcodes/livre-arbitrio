import catalogoJson from '../../../compartilhado/catalogo.json';

export type Parte = { codigo: string; nome: string; ajuda: string };
export type Pilar = { codigo: string; nome: string; partes: Parte[] };
export type Emocao = {
  codigo: string;
  nome: string;
  grupo: 'leve' | 'pesada' | 'neutro';
};
export type Intensidade = { codigo: string; nome: string };
export type NivelRegua = {
  nivel: number;
  percentual_leve: number;
  nome: string;
  descricao: string;
};
export type Prazo = {
  codigo: string;
  unidade: 'dia' | 'mes';
  quantidade: number;
};
export type LimitesIa = {
  registros_com_ia_por_dia: number;
  analises_do_dia_por_dia: number;
  resumos_terapia_por_dia: number;
  padroes_por_semana: number;
  padroes_meses_olhados: number;
};

/** Número da versão do catálogo; o registro guarda este valor. */
export type VersaoCatalogo = number;

export type Catalogo = {
  versao: VersaoCatalogo;
  pilares: Pilar[];
  emocoes: Emocao[];
  intensidades: Intensidade[];
  regua: NivelRegua[];
  prazos: Prazo[];
  limites_ia: LimitesIa;
};

const ehObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);
const texto = (valor: unknown): valor is string =>
  typeof valor === 'string' && valor.trim() !== '';
const inteiro = (valor: unknown, minimo: number): valor is number =>
  Number.isInteger(valor) && (valor as number) >= minimo;
const lista = (valor: unknown): unknown[] =>
  Array.isArray(valor) ? valor : [];

/** Lista os problemas do catálogo (caminhos, nunca valores). Vazia = válido. */
export function errosDoCatalogo(catalogo: unknown): string[] {
  const erros: string[] = [];
  const verificar = (condicao: boolean, mensagem: string): void => {
    if (!condicao) erros.push(mensagem);
  };
  if (!ehObjeto(catalogo)) return ['catalogo: não é objeto'];
  const codigos = new Set<string>();
  const unico = (codigo: unknown, onde: string): void => {
    verificar(
      texto(codigo) && /^[a-z0-9_]+(\.[a-z0-9_]+)?$/.test(codigo),
      `${onde}: código inválido`,
    );
    verificar(!codigos.has(String(codigo)), `${onde}: código repetido`);
    codigos.add(String(codigo));
  };

  const chaves = (
    objeto: Record<string, unknown>,
    permitidas: string[],
    onde: string,
  ): void => {
    for (const campo of Object.keys(objeto))
      verificar(
        permitidas.includes(campo),
        `${onde}: campo não permitido ${campo}`,
      );
  };
  chaves(
    catalogo,
    [
      'versao',
      'pilares',
      'emocoes',
      'intensidades',
      'regua',
      'prazos',
      'limites_ia',
    ],
    'catalogo',
  );

  verificar(inteiro(catalogo.versao, 1), 'versao: inteiro >= 1');

  const pilares = lista(catalogo.pilares);
  verificar(pilares.length === 7, 'pilares: devem ser 7');
  pilares.forEach((pilar, posicao) => {
    const onde = `pilares[${posicao}]`;
    if (!ehObjeto(pilar)) return void erros.push(`${onde}: não é objeto`);
    chaves(pilar, ['codigo', 'nome', 'partes'], onde);
    unico(pilar.codigo, onde);
    verificar(texto(pilar.nome), `${onde}.nome`);
    const partes = lista(pilar.partes);
    verificar(partes.length === 3, `${onde}.partes: devem ser 3`);
    partes.forEach((parte, posicaoDaParte) => {
      const ondeDaParte = `${onde}.partes[${posicaoDaParte}]`;
      if (!ehObjeto(parte))
        return void erros.push(`${ondeDaParte}: não é objeto`);
      chaves(parte, ['codigo', 'nome', 'ajuda'], ondeDaParte);
      unico(parte.codigo, ondeDaParte);
      verificar(
        typeof parte.codigo === 'string' &&
          typeof pilar.codigo === 'string' &&
          parte.codigo.startsWith(`${pilar.codigo}.`),
        `${ondeDaParte}.codigo: deve começar com o código do pilar`,
      );
      verificar(texto(parte.nome), `${ondeDaParte}.nome`);
      verificar(texto(parte.ajuda), `${ondeDaParte}.ajuda`);
    });
  });

  const emocoes = lista(catalogo.emocoes);
  verificar(emocoes.length === 22, 'emocoes: devem ser 22');
  const grupos = { leve: 0, pesada: 0, neutro: 0 };
  emocoes.forEach((emocao, posicao) => {
    const onde = `emocoes[${posicao}]`;
    if (!ehObjeto(emocao)) return void erros.push(`${onde}: não é objeto`);
    chaves(emocao, ['codigo', 'nome', 'grupo'], onde);
    unico(emocao.codigo, onde);
    verificar(texto(emocao.nome), `${onde}.nome`);
    if (
      emocao.grupo === 'leve' ||
      emocao.grupo === 'pesada' ||
      emocao.grupo === 'neutro'
    )
      grupos[emocao.grupo]++;
    else erros.push(`${onde}.grupo: inválido`);
  });
  verificar(
    grupos.leve === 10 && grupos.pesada === 11 && grupos.neutro === 1,
    'emocoes: 10 leves, 11 pesadas, 1 neutro',
  );

  const intensidades = lista(catalogo.intensidades);
  verificar(intensidades.length === 3, 'intensidades: devem ser 3');
  intensidades.forEach((intensidade, posicao) => {
    const onde = `intensidades[${posicao}]`;
    if (!ehObjeto(intensidade)) return void erros.push(`${onde}: não é objeto`);
    chaves(intensidade, ['codigo', 'nome'], onde);
    unico(intensidade.codigo, onde);
    verificar(
      intensidade.codigo === ['baixa', 'media', 'alta'][posicao],
      `${onde}.codigo: esperado ${['baixa', 'media', 'alta'][posicao]}`,
    );
    verificar(texto(intensidade.nome), `${onde}.nome`);
  });

  const regua = lista(catalogo.regua);
  const nomes = new Set<string>();
  verificar(regua.length === 5, 'regua: deve ter 5 níveis');
  regua.forEach((nivel, posicao) => {
    const onde = `regua[${posicao}]`;
    if (!ehObjeto(nivel)) return void erros.push(`${onde}: não é objeto`);
    chaves(nivel, ['nivel', 'percentual_leve', 'nome', 'descricao'], onde);
    verificar(
      texto(nivel.nome) && !nomes.has(nivel.nome),
      `${onde}.nome: repetido`,
    );
    nomes.add(String(nivel.nome));
    verificar(
      nivel.nivel === posicao + 1,
      `${onde}.nivel: esperado ${posicao + 1}`,
    );
    verificar(
      nivel.percentual_leve === posicao * 25,
      `${onde}.percentual_leve: esperado ${posicao * 25}`,
    );
    verificar(texto(nivel.nome), `${onde}.nome`);
    verificar(texto(nivel.descricao), `${onde}.descricao`);
  });

  const prazos = lista(catalogo.prazos);
  const codigosPrazo = new Set<string>();
  const PRAZOS = [
    ['7_dias', 'dia', 7],
    ['30_dias', 'dia', 30],
    ['3_meses', 'mes', 3],
  ];
  verificar(prazos.length === 3, 'prazos: devem ser 3');
  prazos.forEach((prazo, posicao) => {
    const onde = `prazos[${posicao}]`;
    if (!ehObjeto(prazo)) return void erros.push(`${onde}: não é objeto`);
    chaves(prazo, ['codigo', 'unidade', 'quantidade'], onde);
    verificar(
      texto(prazo.codigo) && !codigosPrazo.has(prazo.codigo),
      `${onde}.codigo: inválido ou repetido`,
    );
    codigosPrazo.add(String(prazo.codigo));
    const esperado = PRAZOS[posicao];
    verificar(
      esperado !== undefined &&
        prazo.codigo === esperado[0] &&
        prazo.unidade === esperado[1] &&
        prazo.quantidade === esperado[2],
      `${onde}: esperado ${esperado?.join(' ')}`,
    );
  });

  const limites = catalogo.limites_ia;
  if (!ehObjeto(limites)) erros.push('limites_ia: não é objeto');
  else {
    const camposDosLimites = [
      'registros_com_ia_por_dia',
      'analises_do_dia_por_dia',
      'resumos_terapia_por_dia',
      'padroes_por_semana',
      'padroes_meses_olhados',
    ];
    chaves(limites, camposDosLimites, 'limites_ia');
    for (const campo of camposDosLimites) {
      verificar(inteiro(limites[campo], 1), `limites_ia.${campo}`);
    }
  }
  return erros;
}

export function validarCatalogo(catalogo: unknown): Catalogo {
  const erros = errosDoCatalogo(catalogo);
  if (erros.length > 0)
    throw new Error(`Catálogo inválido: ${erros.join('; ')}`);
  return catalogo as Catalogo;
}

export const CATALOGO: Catalogo = validarCatalogo(catalogoJson);
export const VERSAO_CATALOGO: VersaoCatalogo = CATALOGO.versao;
