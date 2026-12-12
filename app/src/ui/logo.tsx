import { Text } from 'react-native';
import { useTema } from './tema';
import { familiaDeFonte, navegacao } from './tokens';

type Props = { altura: number; decorativa?: boolean };

// Fora da web (apps nativos, depois da fase 1) o desenho da logo ainda não
// existe: aqui só o nome. A versão da web é logo.web.tsx.
export function Logo({ altura, decorativa = false }: Props) {
  const { cores } = useTema();
  return (
    <Text
      {...(decorativa
        ? { 'aria-hidden': true }
        : { role: 'img' as const, 'aria-label': 'Livre Arbítrio' })}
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
