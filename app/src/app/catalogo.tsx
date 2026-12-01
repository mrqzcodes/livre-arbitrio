import { Redirect } from 'expo-router';

// Catálogo só em desenvolvimento (F0-06). O require fica dentro do ramo
// __DEV__ para o código do catálogo não ir para o bundle de produção; lá a
// rota leva de volta ao início.
export default function Catalogo() {
  if (!__DEV__) return <Redirect href="/meu-diario" />;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { CatalogoDeComponentes } = require('../ui/catalogo-de-componentes');
  return <CatalogoDeComponentes />;
}
