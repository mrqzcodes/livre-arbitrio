// QA-03: gera um diário fictício no formato exportado, só para medir desempenho
// em desenvolvimento. Sem Math.random e sem relógio: a mesma semente dá o mesmo
// arquivo. Nenhum import em tempo de execução, para o Node rodar este arquivo
// direto (remoção de tipos) e para o app nunca incluí-lo no build.
import type { ArquivoExportado, Catalogo } from '@livre-arbitrio/dominio';

export const DIA_FINAL = '2026-12-15';
const DIAS_NO_PERIODO = 730;
const PESO_POR_INTENSIDADE: Record<string, number> = {
  baixa: 1,
  media: 1.5,
  alta: 2,
};

type Sorteio = () => number;
type Registro = ArquivoExportado['dados']['registros'][number];

// mulberry32: pequeno, determinístico e suficiente para dados de teste.
function sorteioDaSemente(semente: number): Sorteio {
  let estado = semente >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let mistura = Math.imul(estado ^ (estado >>> 15), estado | 1);
    mistura ^= mistura + Math.imul(mistura ^ (mistura >>> 7), mistura | 61);
    return ((mistura ^ (mistura >>> 14)) >>> 0) / 4294967296;
  };
}

const somarDias = (dia: string, dias: number): string =>
  new Date(Date.parse(`${dia}T00:00:00Z`) + dias * 86_400_000)
    .toISOString()
    .slice(0, 10);

// shortcut: repete a regra de `dataDoRetorno` do domínio (o script não importa o
// domínio); o teste confere as duas, trocar junto se a regra mudar.
function dataDoRetorno(dia: string, prazo: Catalogo['prazos'][number]): string {
  if (prazo.unidade === 'dia') return somarDias(dia, prazo.quantidade);
  const [ano, mes, diaDoMes] = dia.split('-').map(Number) as [
    number,
    number,
    number,
  ];
  const alvo = new Date(Date.UTC(ano, mes - 1 + prazo.quantidade, 1));
  const ultimoDia = new Date(
    Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0),
  ).getUTCDate();
  alvo.setUTCDate(Math.min(diaDoMes, ultimoDia));
  return alvo.toISOString().slice(0, 10);
}

// shortcut: repete `notaDasEmocoes` do domínio; o teste confere contra ela.
function notaDasEmocoes(
  catalogo: Catalogo,
  emocoes: { emocao: string; intensidade?: string }[],
): number {
  let leve = 0;
  let total = 0;
  for (const { emocao, intensidade } of emocoes) {
    const peso = PESO_POR_INTENSIDADE[intensidade ?? 'media'] ?? 1.5;
    const grupo = catalogo.emocoes.find(
      (item) => item.codigo === emocao,
    )?.grupo;
    total += peso;
    if (grupo === 'leve') leve += peso;
    else if (grupo === 'neutro') leve += peso / 2;
  }
  return (leve / total) * 100;
}

const TAMANHOS_DE_TEXTO = [0, 40, 40, 120, 120, 400, 1500, 4900];
const FRASE = 'Texto de preenchimento para teste de desempenho. ';

function textoFicticio(numero: number, tamanho: number): string {
  if (tamanho === 0) return '';
  const inicio = `Registro fictício ${numero}. `;
  return (inicio + FRASE.repeat(Math.ceil(tamanho / FRASE.length)))
    .slice(0, tamanho)
    .trimEnd();
}

export type OpcoesDoGerador = { semente: number; quantidade: number };

export function gerarArquivo(
  catalogo: Catalogo,
  { semente, quantidade }: OpcoesDoGerador,
): ArquivoExportado {
  const sortear = sorteioDaSemente(semente);
  const inteiro = (limite: number): number => Math.floor(sortear() * limite);
  const escolher = <T>(lista: readonly T[]): T => lista[inteiro(lista.length)]!;
  const algunsDe = <T>(lista: readonly T[], maximo: number): T[] => {
    const restantes = [...lista];
    const escolhidos: T[] = [];
    for (let vez = 1 + inteiro(maximo); vez > 0; vez--)
      escolhidos.push(...restantes.splice(inteiro(restantes.length), 1));
    return escolhidos;
  };
  const idsGerados = new Set<string>();
  const novoId = (milissegundos: number): string => {
    // UUID v7: 48 bits de tempo e o resto sorteado; repete o sorteio se colidir.
    for (;;) {
      const hexadecimal =
        milissegundos.toString(16).padStart(12, '0') +
        '7' +
        inteiro(4096).toString(16).padStart(3, '0') +
        (8 + inteiro(4)).toString(16) +
        inteiro(4096).toString(16).padStart(3, '0') +
        inteiro(2 ** 24)
          .toString(16)
          .padStart(6, '0') +
        inteiro(2 ** 24)
          .toString(16)
          .padStart(6, '0');
      const id = `${hexadecimal.slice(0, 8)}-${hexadecimal.slice(8, 12)}-${hexadecimal.slice(12, 16)}-${hexadecimal.slice(16, 20)}-${hexadecimal.slice(20)}`;
      if (!idsGerados.has(id)) {
        idsGerados.add(id);
        return id;
      }
    }
  };
  const todasAsPartes = catalogo.pilares.flatMap((pilar) =>
    pilar.partes.map((parte) => ({ pilar: pilar.codigo, parte: parte.codigo })),
  );

  const novoRegistro = (
    tipo: Registro['tipo'],
    dia: string,
    numero: number,
    extra: Partial<Registro> = {},
  ) => {
    const criadoEm = `${dia}T${String(12 + inteiro(9)).padStart(2, '0')}:${String(inteiro(60)).padStart(2, '0')}:${String(inteiro(60)).padStart(2, '0')}.000Z`;
    const id = novoId(Date.parse(criadoEm));
    const pilares = algunsDe(todasAsPartes, 3).map((item) => ({
      registro_id: id,
      ...item,
    }));
    const emocoes = algunsDe(catalogo.emocoes, 4).map((emocao) => ({
      registro_id: id,
      emocao: emocao.codigo,
      ...(sortear() < 0.8
        ? { intensidade: escolher(catalogo.intensidades).codigo }
        : {}),
    }));
    const texto = textoFicticio(numero, escolher(TAMANHOS_DE_TEXTO));
    const nota = notaDasEmocoes(catalogo, emocoes);
    const registro: Registro = {
      id,
      criado_em: criadoEm,
      dia_local: dia,
      tipo,
      texto,
      escolha_id: null,
      prazo_retorno: null,
      data_retorno: null,
      continuacao_de: null,
      nota_emocoes: nota,
      nivel_ia: null,
      nota_ia: null,
      peso_final: nota,
      descricao_ia: null,
      status_ia: texto === '' ? 'sem_texto' : 'pendente',
      versao_catalogo: catalogo.versao,
      versao_prompt: null,
      ...extra,
    };
    return { registro, pilares, emocoes };
  };

  const itens: ReturnType<typeof novoRegistro>[] = [];
  const quantidadeDeEscolhas = Math.round(quantidade * 0.25);
  const quantidadeDeRetornos = Math.round(quantidade * 0.12);
  const diaAleatorio = (): string =>
    somarDias(DIA_FINAL, -inteiro(DIAS_NO_PERIODO));
  for (let posicao = 0; posicao < quantidadeDeEscolhas; posicao++) {
    const prazo = escolher(catalogo.prazos);
    const dia = diaAleatorio();
    itens.push(
      novoRegistro('escolha', dia, itens.length + 1, {
        prazo_retorno: prazo.codigo,
        data_retorno: dataDoRetorno(dia, prazo),
      }),
    );
  }
  // Retorno só para escolha anterior ao dia final, de 1 a 120 dias depois da escolha, sem passar do dia final.
  const semRetorno = itens.filter(
    ({ registro }) => registro.dia_local < DIA_FINAL,
  );
  for (
    let posicao = 0;
    posicao < quantidadeDeRetornos && semRetorno.length > 0;
    posicao++
  ) {
    const { registro: escolha } = semRetorno.splice(
      inteiro(semRetorno.length),
      1,
    )[0]!;
    const dias = Math.floor(
      (Date.parse(DIA_FINAL) - Date.parse(escolha.dia_local)) / 86_400_000,
    );
    itens.push(
      novoRegistro(
        'retorno',
        somarDias(escolha.dia_local, 1 + inteiro(Math.min(dias, 120))),
        itens.length + 1,
        { escolha_id: escolha.id },
      ),
    );
  }
  while (itens.length < quantidade)
    itens.push(novoRegistro('vivencia', diaAleatorio(), itens.length + 1));

  itens.sort((primeiro, segundo) =>
    primeiro.registro.criado_em.localeCompare(segundo.registro.criado_em),
  );
  // Cerca de 10% das vivências continuam um registro anterior.
  itens.forEach(({ registro }, posicao) => {
    if (registro.tipo === 'vivencia' && posicao > 0 && sortear() < 0.1)
      registro.continuacao_de = itens[inteiro(posicao)]!.registro.id;
  });

  return {
    formato: 'livre-arbitrio-diario',
    versao_formato: 2,
    versao_catalogo: catalogo.versao,
    exportado_em: `${DIA_FINAL}T23:00:00.000Z`,
    dados: {
      registros: itens.map((item) => item.registro),
      registro_pilares: itens.flatMap((item) => item.pilares),
      registro_emocoes: itens.flatMap((item) => item.emocoes),
      analises: [],
      consentimentos: [],
      preferencias: [],
      pedidos_retorno: [],
    },
  };
}
