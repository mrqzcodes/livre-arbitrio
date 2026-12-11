import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type ComponentRef,
} from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Aviso } from '../../ui/aviso';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { espaco } from '../../ui/tokens';

// O painel "Registro apagado." (D-03): fica no topo da lista de onde o registro
// foi aberto. Vive só na memória, e só enquanto a pessoa está na lista: some
// quando ela sai da tela. O texto nunca carrega conteúdo de registro.

let aviso: string | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((o) => o());

export function definirAvisoDeApagado(texto: string) {
  aviso = texto;
  avisar();
}

export function limparAvisoDeApagado() {
  if (aviso === null) return;
  aviso = null;
  avisar();
}

function useAvisoDeApagado() {
  return useSyncExternalStore(
    (ouvinte) => {
      ouvintes.add(ouvinte);
      return () => ouvintes.delete(ouvinte);
    },
    () => aviso,
    () => null,
  );
}

const useEstilos = criarEstilosDoTema(() =>
  StyleSheet.create({
    caixa: { paddingHorizontal: espaco.p16, paddingTop: espaco.p16 },
  }),
);

// Anunciado pelo leitor de tela (role="status"). Recebe o foco ao aparecer:
// é o ponto previsível de quem volta da confirmação.
export function AvisoDeApagado() {
  const estilos = useEstilos();
  const texto = useAvisoDeApagado();
  const ref = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!texto || Platform.OS !== 'web') return;
    (ref.current as unknown as HTMLElement | null)?.focus();
  }, [texto]);
  // Ao sair da lista, o painel some.
  useEffect(() => limparAvisoDeApagado, []);
  if (!texto) return null;
  return (
    <View
      ref={ref}
      accessible
      role="status"
      {...({ tabIndex: -1 } as object)}
      style={[estilos.caixa, { outlineWidth: 0 }]}
    >
      <Aviso icone="feito" texto={texto} />
    </View>
  );
}
