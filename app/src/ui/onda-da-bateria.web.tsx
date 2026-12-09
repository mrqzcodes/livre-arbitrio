import './onda-da-bateria.web.css';
import type { PropsDaOnda } from './onda-da-bateria.tipos';

// Onda da bateria no web (Eli, 02/12/2026). SVG do DOM, animado só pelo CSS
// importado acima: o JavaScript não roda a cada quadro e o React não renderiza
// de novo para mover a onda. Parar é pausar (animation-play-state); nunca se
// remove a animação, nem se troca o SVG ou a key.
//
// Estrutura: o líquido tem a altura do percentual; o SVG da onda fica sobre o
// topo dele (top vem da bateria: -altura/2 põe a média da onda no topo do
// líquido), com o dobro da largura do líquido, e o recorte da bateria
// (overflow hidden) corta o que passa.
const caminhoDaCrista = 'M0 4 q6 -4 12 0 t12 0 t12 0 t12 0';

export function OndaDaBateria({
  nivel,
  cor,
  crista,
  ciclo,
  altura,
  topo,
  emMovimento,
}: PropsDaOnda) {
  return (
    <div
      data-testid="liquido"
      style={{
        position: 'absolute',
        left: 0,
        bottom: 0,
        width: '100%',
        height: `${nivel}%`,
        backgroundColor: cor,
      }}
    >
      <svg
        data-testid="onda"
        className="onda-da-bateria"
        viewBox="0 0 48 8"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
        style={{
          position: 'absolute',
          left: 0,
          top: `${topo}px`,
          width: '200%',
          height: `${altura}px`,
          overflow: 'visible',
          animationDuration: `${ciclo}ms`,
          animationPlayState: emMovimento ? 'running' : 'paused',
        }}
      >
        <path d={`${caminhoDaCrista} V9 H0 Z`} fill={cor} />
        <path
          d={caminhoDaCrista}
          fill="none"
          stroke={crista}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}
