import { RepositorioDexie } from './repositorio-dexie';

/**
 * Instância única do repositório para o app. Módulo carregado uma vez: a
 * referência é estável entre renderizações. Nos testes, passe uma fonte falsa
 * ao hook em vez de usar esta.
 */
export const repositorioDoApp = new RepositorioDexie();
