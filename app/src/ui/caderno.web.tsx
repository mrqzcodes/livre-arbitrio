import './caderno.web.css';

type Props = { largura: number };

// Proporção do desenho (viewBox 972 por 386, D-01).
const proporcao = 386 / 972;

// Caderno do D-01 (SVGs aprovados, em public/caderno, só sem os metadados
// C2PA). As duas versões vão no HTML e o CSS mostra a do tema: o tema certo
// aparece no primeiro desenho. Decorativo (alt vazio). Tamanho por atributo,
// nunca por style (CSP).
export function Caderno({ largura }: Props) {
  const altura = Math.round(largura * proporcao * 100) / 100;
  return (
    <>
      <img
        className="caderno-claro"
        src="/caderno/caderno-claro.svg"
        alt=""
        width={largura}
        height={altura}
      />
      <img
        className="caderno-escuro"
        src="/caderno/caderno-escuro.svg"
        alt=""
        width={largura}
        height={altura}
      />
    </>
  );
}
