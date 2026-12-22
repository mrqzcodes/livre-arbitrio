import { Redirect } from 'expo-router';

// Endereço antigo da Evolução, quando era aba de Meu diário (N2): leva ao novo.
export default function EvolucaoAntiga() {
  return <Redirect href="/evolucao" />;
}
