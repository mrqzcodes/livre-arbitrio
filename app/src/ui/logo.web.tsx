import './logo.web.css';
import { navegacao } from './tokens';

// `decorativa`: sem nome acessível (alt vazio), quando o nome já está no texto
// ao lado (D-07).
type Props = { altura: number; decorativa?: boolean };

// Logo do D-01 (SVGs aprovados, em public/logo, só sem os metadados C2PA). As duas
// versões vão no HTML e o CSS mostra a do tema marcado no <html>: o tema certo
// aparece já no primeiro desenho. Tamanho por atributo, nunca por style (CSP).
export function Logo({ altura, decorativa = false }: Props) {
  const largura = Math.round(altura * navegacao.proporcaoDaLogo * 100) / 100;
  return (
    <>
      <img
        className="logo-claro"
        src="/logo/logo-claro.svg"
        alt={decorativa ? '' : 'Livre Arbítrio'}
        width={largura}
        height={altura}
      />
      <img
        className="logo-escuro"
        src="/logo/logo-escuro.svg"
        alt={decorativa ? '' : 'Livre Arbítrio'}
        width={largura}
        height={altura}
      />
    </>
  );
}
