import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { TituloDaArea } from '../ui/titulo-da-area';

// A raiz leva a Meu diário. O redirecionamento roda no cliente, depois do
// primeiro desenho: o HTML estático precisa trazer conteúdo (verificar-dist).
export default function Inicio() {
  const roteador = useRouter();
  useEffect(() => {
    roteador.replace('/meu-diario');
  }, [roteador]);
  return <TituloDaArea titulo="Meu diário" />;
}
