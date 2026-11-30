import { Redirect } from 'expo-router';
import { CatalogoDeComponentes } from '../ui/catalogo-de-componentes';

// Catálogo só em desenvolvimento (F0-06). No build de produção, __DEV__ é
// falso e a rota leva de volta ao início.
export default function Catalogo() {
  if (!__DEV__) return <Redirect href="/meu-diario" />;
  return <CatalogoDeComponentes />;
}
