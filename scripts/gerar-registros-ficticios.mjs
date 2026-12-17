/* eslint-disable no-console -- script de linha de comando */
// QA-03: grava um diário fictício para entrar pela tela de importar (só em desenvolvimento).
// Uso: node scripts/gerar-registros-ficticios.mjs [saida.json] [quantidade] [semente]
// Padrões: registros-ficticios.json (ignorado pelo git), 5000, 1.
// O Node remove os tipos de .ts sozinho (22.18 ou mais; .nvmrc está na 22.22).
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gerarArquivo } from './registros-ficticios.ts';

const raiz = resolve(fileURLToPath(import.meta.url), '..', '..');
const [saida = 'registros-ficticios.json', quantidade = '5000', semente = '1'] =
  process.argv.slice(2);
const catalogo = JSON.parse(
  readFileSync(resolve(raiz, 'compartilhado/catalogo.json'), 'utf8'),
);
const arquivo = gerarArquivo(catalogo, {
  quantidade: Number(quantidade),
  semente: Number(semente),
});
writeFileSync(saida, JSON.stringify(arquivo));
console.log(`${arquivo.dados.registros.length} registros em ${saida}`);
