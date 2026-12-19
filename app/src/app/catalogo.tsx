import { Redirect } from 'expo-router';

// Catálogo só em desenvolvimento (F0-06) e no build da prova de movimento
// (RD-01, `npm run prova-de-movimento`), que nunca é publicado. O require fica
// DENTRO do ramo: o Metro só descarta a dependência quando o ramo inteiro é
// falso no build. Depois de um `return`, ela iria para o bundle de produção.
export default function Catalogo() {
  if (__DEV__ || process.env.EXPO_PUBLIC_PROVA_DE_MOVIMENTO === '1') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { CatalogoDeComponentes } = require('../ui/catalogo-de-componentes');
    return <CatalogoDeComponentes />;
  }
  return <Redirect href="/meu-diario" />;
}
