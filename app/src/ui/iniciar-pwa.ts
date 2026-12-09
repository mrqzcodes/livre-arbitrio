import { useEffect } from 'react';
import { Platform } from 'react-native';
import { pedirArmazenamentoPersistente } from '../dados/armazenamento-persistente';
import { registrarServiceWorker } from '../dados/registrar-service-worker';
import { repositorioDoApp } from '../dados/repositorio-do-app';
import type { RepositorioDoDiario } from '../dados/repositorio';

export type DependenciasDoPwa = {
  registrar: () => Promise<boolean>;
  pedir: () => Promise<void>;
  repositorio: Pick<RepositorioDoDiario, 'lerPreferencia'>;
};

const padrao: DependenciasDoPwa = {
  registrar: registrarServiceWorker,
  pedir: () => pedirArmazenamentoPersistente(),
  repositorio: repositorioDoApp,
};

/**
 * Início do PWA (F0-09, parte 2): registra o service worker e pede
 * armazenamento persistente só quando a preferência `armazenamento_persistente`
 * não existe ou vale `false` (decisão do Eli, 04/12/2026). Nunca lança; se a
 * leitura falhar, não pede. Sem log: o erro é descartado.
 */
export async function iniciarPwa(
  dependencias: DependenciasDoPwa = padrao,
): Promise<void> {
  try {
    await dependencias.registrar();
  } catch {
    // Sem log de propósito.
  }
  try {
    const valor = await dependencias.repositorio.lerPreferencia(
      'armazenamento_persistente',
    );
    if (valor !== true) await dependencias.pedir();
  } catch {
    // Sem log de propósito.
  }
}

/** Chama `iniciarPwa` uma vez ao abrir o app, só na web. */
export function useIniciarPwa(os: string = Platform.OS): void {
  useEffect(() => {
    if (os !== 'web') return;
    void iniciarPwa();
  }, [os]);
}
