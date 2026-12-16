// QA-03: medição em Node com 5.000 registros fictícios. Não roda no `check`:
//   MEDIR_5000=1 npx jest --selectProjects dados desempenho-5000   (em app/)
// Mede o código de verdade, mas sobre IndexedDB simulado (fake-indexeddb) e sem
// navegador: os números do banco e da lista valem como ordem de grandeza.
// Sai só tempo e contagem, nunca conteúdo.
import 'fake-indexeddb/auto';
import {
  bateriaDoDia,
  bateriaDoPilar,
  CATALOGO,
  validarArquivo,
} from '@livre-arbitrio/dominio';
import {
  DIA_FINAL,
  gerarArquivo,
} from '../../../../scripts/registros-ficticios';
import { calcularBateriaPrincipal } from '../bateria-principal';
import { RepositorioDexie } from '../repositorio-dexie';
import { agruparPorDia } from '../../telas/diario/agrupar';

const REPETICOES = 5;
const medir = async <T>(
  nome: string,
  trabalho: () => T | Promise<T>,
): Promise<T> => {
  const duracoes: number[] = [];
  let resultado!: T;
  for (let vez = 0; vez < REPETICOES; vez++) {
    const inicio = performance.now();
    resultado = await trabalho();
    duracoes.push(performance.now() - inicio);
  }
  duracoes.sort((primeira, segunda) => primeira - segunda);
  process.stdout.write(
    `QA-03 ${nome}: mediana ${duracoes[2]!.toFixed(1)} ms, minimo ${duracoes[0]!.toFixed(1)} ms, maximo ${duracoes.at(-1)!.toFixed(1)} ms (${REPETICOES} vezes)\n`,
  );
  return resultado;
};

(process.env.MEDIR_5000 ? describe : describe.skip)(
  'desempenho com 5.000 registros',
  () => {
    it('mede gerar, validar, gravar, ler, agrupar, baterias e exportar', async () => {
      const arquivo = await medir('gerar arquivo', () =>
        gerarArquivo(CATALOGO, { semente: 1, quantidade: 5000 }),
      );
      const texto = await medir('JSON.stringify do arquivo', () =>
        JSON.stringify(arquivo),
      );
      process.stdout.write(`QA-03 tamanho do arquivo: ${texto.length} bytes\n`);
      const validacao = await medir('JSON.parse + validarArquivo', () =>
        validarArquivo(JSON.parse(texto)),
      );
      if (!validacao.valido) throw new Error('arquivo recusado');

      let contador = 0;
      const abertos: RepositorioDexie[] = [];
      const importar = await medir(
        'importarArquivo (banco vazio)',
        async () => {
          const repositorio = new RepositorioDexie(`medida-${contador++}`);
          abertos.push(repositorio);
          return repositorio.importarArquivo(validacao.arquivo);
        },
      );
      expect(importar.entraram).toBe(5000);

      const repositorio = abertos[0]!;
      const registros = await medir('listarRegistros', () =>
        repositorio.listarRegistros(),
      );
      expect(registros).toHaveLength(5000);
      const itens = await medir('agruparPorDia (montar a lista)', () =>
        agruparPorDia(registros, DIA_FINAL),
      );
      process.stdout.write(`QA-03 itens da lista: ${itens.length}\n`);

      await medir('bateria principal', () =>
        calcularBateriaPrincipal(registros, DIA_FINAL),
      );
      const paraBateria = registros.map(({ registro, pilares }) => ({
        dia_local: registro.dia_local,
        peso_final: registro.peso_final!,
        pilares: pilares.map(({ pilar, parte }) => ({ pilar, parte })),
      }));
      await medir('bateria de cada pilar (7) e do dia', () => {
        for (const pilar of CATALOGO.pilares)
          bateriaDoPilar(paraBateria, pilar.codigo, DIA_FINAL);
        bateriaDoDia(paraBateria, DIA_FINAL);
      });

      await medir('exportarDiario + JSON.stringify', async () =>
        JSON.stringify(
          await repositorio.exportarDiario(`${DIA_FINAL}T23:00:00.000Z`),
        ),
      );
      for (const aberto of abertos) aberto.fechar();
    }, 600_000);
  },
);
