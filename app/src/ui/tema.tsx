import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useColorScheme, View } from 'react-native';
import {
  assinarPreferencia,
  gravarPreferencia,
  lerPreferencia,
  type PreferenciaDeTema,
} from './preferencia-de-tema';
import { cores, type Cores, type NomeDoTema } from './tokens';

type Tema = {
  nome: NomeDoTema;
  cores: Cores;
  preferencia: PreferenciaDeTema;
  definirPreferencia: (preferencia: PreferenciaDeTema) => void;
};

const ContextoDeTema = createContext<Tema | null>(null);

const semAssinatura = () => () => {};

export function ProvedorDeTema({ children }: { children: ReactNode }) {
  // No HTML estático (sem acesso ao aparelho) nada é desenhado; o conteúdo só
  // aparece no cliente, já com o tema certo. O fundo vem do script do <head>.
  const noCliente = useSyncExternalStore(
    semAssinatura,
    () => true,
    () => false,
  );
  const preferencia = useSyncExternalStore(
    assinarPreferencia,
    lerPreferencia,
    () => 'automatico' as const,
  );
  const esquemaDoAparelho = useColorScheme();
  const nome: NomeDoTema =
    preferencia === 'automatico'
      ? esquemaDoAparelho === 'dark'
        ? 'escuro'
        : 'claro'
      : preferencia;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-tema', nome);
    document.documentElement.style.colorScheme =
      nome === 'escuro' ? 'dark' : 'light';
  }, [nome]);

  const definirPreferencia = useCallback(gravarPreferencia, []);
  const tema = useMemo<Tema>(
    () => ({ nome, cores: cores[nome], preferencia, definirPreferencia }),
    [nome, preferencia, definirPreferencia],
  );

  if (!noCliente) return null;
  return (
    <ContextoDeTema.Provider value={tema}>
      <View style={{ flex: 1, backgroundColor: tema.cores.fundo }}>
        {children}
      </View>
    </ContextoDeTema.Provider>
  );
}

// Só para o catálogo de desenvolvimento: mostra os filhos num tema fixo,
// sem mexer na preferência da pessoa.
export function TemaFixo({
  nome,
  children,
}: {
  nome: NomeDoTema;
  children: ReactNode;
}) {
  const pai = useTema();
  const tema = useMemo<Tema>(
    () => ({
      ...pai,
      nome,
      cores: cores[nome],
      // O catálogo não mexe na preferência da pessoa.
      definirPreferencia: () => {},
    }),
    [pai, nome],
  );
  return (
    <ContextoDeTema.Provider value={tema}>
      <View style={{ backgroundColor: tema.cores.fundo }}>{children}</View>
    </ContextoDeTema.Provider>
  );
}

export function useTema(): Tema {
  const tema = useContext(ContextoDeTema);
  if (!tema) throw new Error('useTema fora do ProvedorDeTema');
  return tema;
}
