import { Text } from 'react-native';
import { useTema } from './tema';
import { familiaDeFonte, navegacao } from './tokens';

type Props = { altura: number };

// Fora da web (apps nativos, depois da fase 1) o desenho da logo ainda não
// existe: aqui só o nome. A versão da web é logo.web.tsx.
export function Logo({ altura }: Props) {
  const { cores } = useTema();
  return (
    <Text
      role="img"
      aria-label="Livre Arbítrio"
      style={{
        width: altura * navegacao.proporcaoDaLogo,
        color: cores.texto,
        fontFamily: familiaDeFonte.serifada,
      }}
    >
      L.A
    </Text>
  );
}
