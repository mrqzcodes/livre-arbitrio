import 'fake-indexeddb/auto';
import {
  CATALOGO,
  dataDoRetorno,
  marcaDeApoio,
  pesoFinal,
  validarArquivo,
} from '@livre-arbitrio/dominio';
import {
  DIA_FINAL,
  gerarArquivo,
} from '../../../../scripts/registros-ficticios';
import { RepositorioDexie } from '../repositorio-dexie';

// 500 bastam para cobrir todas as formas; a medição com 5.000 fica no desempenho-5000.
const QUANTIDADE = 500;
const arquivo = gerarArquivo(CATALOGO, { semente: 1, quantidade: QUANTIDADE });
const { registros, registro_pilares, registro_emocoes } = arquivo.dados;

describe('registros fictícios (QA-03)', () => {
  it('a mesma semente dá o mesmo arquivo; outra semente dá outro', () => {
    const repetido = gerarArquivo(CATALOGO, {
      semente: 1,
      quantidade: QUANTIDADE,
    });
    expect(JSON.stringify(repetido)).toBe(JSON.stringify(arquivo));
    const outraSemente = gerarArquivo(CATALOGO, {
      semente: 2,
      quantidade: QUANTIDADE,
    });
    expect(JSON.stringify(outraSemente)).not.toBe(JSON.stringify(arquivo));
  });

  it('validarArquivo aceita e a importação não recusa nenhum registro', async () => {
    const validacao = validarArquivo(JSON.parse(JSON.stringify(arquivo)));
    if (!validacao.valido) throw new Error('arquivo fictício recusado');
    const repositorio = new RepositorioDexie('qa-03');
    try {
      expect(await repositorio.importarArquivo(validacao.arquivo)).toEqual({
        entraram: QUANTIDADE,
        ja_existiam: 0,
        recusados: 0,
      });
      expect(await repositorio.listarRegistros()).toHaveLength(QUANTIDADE);
    } finally {
      repositorio.fechar();
    }
  });

  it('cobre tipos, prazos, retornos ligados, continuações e dois anos', () => {
    const porTipo = (tipo: string) =>
      registros.filter((registro) => registro.tipo === tipo);
    const idsDeEscolhas = new Set(porTipo('escolha').map(({ id }) => id));
    expect(registros).toHaveLength(QUANTIDADE);
    expect(porTipo('vivencia').length).toBeGreaterThan(0);
    expect(porTipo('escolha').length).toBeGreaterThan(0);
    expect(
      new Set(porTipo('escolha').map((escolha) => escolha.prazo_retorno)),
    ).toEqual(new Set(CATALOGO.prazos.map((prazo) => prazo.codigo)));
    const alvosDosRetornos = porTipo('retorno').map(
      (retorno) => retorno.escolha_id!,
    );
    expect(alvosDosRetornos.length).toBeGreaterThan(0);
    expect(alvosDosRetornos.every((id) => idsDeEscolhas.has(id))).toBe(true);
    expect(new Set(alvosDosRetornos).size).toBe(alvosDosRetornos.length);
    expect(
      registros.filter((registro) => registro.continuacao_de).length,
    ).toBeGreaterThan(0);
    const porId = new Map(registros.map((registro) => [registro.id, registro]));
    for (const retorno of porTipo('retorno'))
      expect(
        retorno.dia_local > porId.get(retorno.escolha_id!)!.dia_local,
      ).toBe(true);
    for (const continuada of registros.filter(
      ({ continuacao_de }) => continuacao_de,
    )) {
      const anterior = porId.get(continuada.continuacao_de!);
      expect(anterior).toBeDefined();
      expect(anterior!.criado_em < continuada.criado_em).toBe(true);
    }
    const pilarDaParte = new Map(
      CATALOGO.pilares.flatMap((pilar) =>
        pilar.partes.map((parte) => [parte.codigo, pilar.codigo] as const),
      ),
    );
    for (const { pilar, parte } of registro_pilares)
      expect(pilarDaParte.get(parte)).toBe(pilar);
    // Prazo de meses cortado pelo fim do mês: o dia do retorno é menor que o da
    // escolha. Com 500 registros isso é raro; gera 5.000 só para conferir (sem gravar).
    const maiorArquivo = gerarArquivo(CATALOGO, {
      semente: 1,
      quantidade: 5000,
    });
    expect(
      maiorArquivo.dados.registros.some(
        (escolha) =>
          escolha.prazo_retorno === '3_meses' &&
          Number(escolha.data_retorno!.slice(8)) <
            Number(escolha.dia_local.slice(8)),
      ),
    ).toBe(true);
    const dias = registros.map((registro) => registro.dia_local).sort();
    const diasDeDiferenca =
      (Date.parse(dias.at(-1)!) - Date.parse(dias[0]!)) / 86_400_000;
    expect(diasDeDiferenca).toBeGreaterThan(700);
    expect(dias.at(-1)! <= DIA_FINAL).toBe(true);
  });

  it('anotações de tamanhos variados, neutras e sem aviso de apoio', () => {
    const tamanhos = registros.map((registro) => registro.texto!.length);
    expect(Math.min(...tamanhos)).toBe(0);
    expect(Math.max(...tamanhos)).toBeGreaterThan(4000);
    expect(Math.max(...tamanhos)).toBeLessThanOrEqual(5000);
    expect(new Set(tamanhos).size).toBeGreaterThan(5);
    expect(registros.some((registro) => marcaDeApoio(registro.texto))).toBe(
      false,
    );
    // Só o prefixo "Registro fictício N. " e a frase fixa de preenchimento repetida.
    const frase = 'Texto de preenchimento para teste de desempenho. ';
    for (const registro of registros.filter(({ texto }) => texto)) {
      const resto = registro.texto!.replace(/^Registro fictício \d+\. ?/, '');
      expect(frase.repeat(120).startsWith(resto)).toBe(true);
    }
  });

  it('pilares, partes, emoções e intensidades vêm do catálogo; mais de um por registro', () => {
    const intensidades = new Set(
      CATALOGO.intensidades.map((intensidade) => intensidade.codigo),
    );
    expect(new Set(registro_pilares.map(({ pilar }) => pilar))).toEqual(
      new Set(CATALOGO.pilares.map((pilar) => pilar.codigo)),
    );
    expect(
      new Set(registro_emocoes.map(({ intensidade }) => intensidade)),
    ).toEqual(new Set([...intensidades, undefined]));
    expect(registro_pilares.length).toBeGreaterThan(QUANTIDADE);
    expect(registro_emocoes.length).toBeGreaterThan(QUANTIDADE);
  });

  it('peso e data de retorno batem com as regras do domínio', () => {
    const emocoesPorRegistro = new Map<
      string,
      { codigo: string; intensidade?: string | null }[]
    >();
    for (const { registro_id, emocao, intensidade } of registro_emocoes)
      emocoesPorRegistro.set(registro_id, [
        ...(emocoesPorRegistro.get(registro_id) ?? []),
        { codigo: emocao, intensidade },
      ]);
    for (const registro of registros) {
      const esperado = pesoFinal(emocoesPorRegistro.get(registro.id)!);
      expect(registro.peso_final).toBeCloseTo(esperado.peso_final, 9);
      expect(registro.nota_emocoes).toBeCloseTo(esperado.nota_emocoes, 9);
      if (registro.tipo === 'escolha')
        expect(registro.data_retorno).toBe(
          dataDoRetorno(registro.dia_local, registro.prazo_retorno!),
        );
    }
  });
});
