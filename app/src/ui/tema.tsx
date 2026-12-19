import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { Platform, StyleSheet, useColorScheme, View } from 'react-native';
import {
  assinarPreferencia,
  gravarPreferencia,
  lerPreferencia,
  type PreferenciaDeTema,
} from './preferencia-de-tema';
import { coresPorVariavel } from './tema-inicial';
import { cores, type Cores, type NomeDoTema } from './tokens';

type Tema = {
  nome: NomeDoTema;
  cores: Cores;
  preferencia: PreferenciaDeTema;
  definirPreferencia: (preferencia: PreferenciaDeTema) => void;
};

const ContextoDeTema = createContext<Tema | null>(null);

// Na web o fundo vem de classe (StyleSheet.create) com a variável CSS do tema:
// atributo style no HTML estático seria bloqueado pela CSP.
const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: coresPorVariavel.fundo },
});

const semAssinatura = () => () => {};

export function ProvedorDeTema({ children }: { children: ReactNode }) {
  // No HTML estático e na primeira renderização do cliente (a que hidrata) o
  // tema não é conhecido: as cores vão como variáveis CSS, que o data-tema
  // marcado pelo script do <head> já resolve no primeiro desenho. Depois da
  // hidratação entram os valores dos tokens, iguais aos das variáveis.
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
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
      meta.setAttribute('content', cores[nome].fundo);
    }
  }, [nome]);

  const definirPreferencia = useCallback(gravarPreferencia, []);
  const tema = useMemo<Tema>(
    () => ({
      nome,
      cores: noCliente ? cores[nome] : coresPorVariavel,
      preferencia,
      definirPreferencia,
    }),
    [nome, noCliente, preferencia, definirPreferencia],
  );

  return (
    <ContextoDeTema.Provider value={tema}>
      <View
        style={
          Platform.OS === 'web'
            ? estilos.raiz
            : { flex: 1, backgroundColor: tema.cores.fundo }
        }
      >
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
