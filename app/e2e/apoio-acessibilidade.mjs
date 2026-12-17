// Verificações de acessibilidade no Chromium real (QA-02): axe com contraste,
// alvos de 44 px, rolagem horizontal, texto cortado e controles sobrepostos.
// O jsdom não mede cor renderizada nem geometria; aqui o navegador mede.
import { createRequire } from 'node:module';
import { expect } from './apoio.mjs';

const caminhoDoAxe = createRequire(import.meta.url).resolve(
  'axe-core/axe.min.js',
);

// Injeta o axe em todo documento novo do contexto. O addInitScript passa pelo
// protocolo do navegador, então a CSP do app (sem script de fora) não o barra.
export async function prepararAxe(contexto) {
  await contexto.addInitScript({ path: caminhoDoAxe });
}

const etiquetasDoAxe = [
  'wcag2a',
  'wcag2aa',
  'wcag21a',
  'wcag21aa',
  'best-practice',
];

// Roda dentro da página. Devolve achados {regra, alvo, detalhe}.
function medirNaPagina({ alvoMinimo, conferirAlvos }) {
  const achados = [];
  const descrever = (elemento) => {
    const nome =
      elemento.getAttribute('aria-label') ||
      (elemento.innerText || elemento.textContent || '').trim().slice(0, 50) ||
      elemento.getAttribute('title') ||
      '';
    const papel =
      elemento.getAttribute('role') || elemento.tagName.toLowerCase();
    return `${papel} "${nome.replace(/\s+/g, ' ')}"`;
  };
  const visivel = (elemento) =>
    elemento.checkVisibility({
      checkOpacity: true,
      checkVisibilityCSS: true,
    }) && !elemento.closest('[inert]');

  const larguraDaJanela = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > larguraDaJanela + 1) {
    achados.push({
      regra: 'rolagem-horizontal',
      alvo: 'página',
      detalhe: `scrollWidth ${document.documentElement.scrollWidth} > ${larguraDaJanela}`,
    });
  }

  const interativos = [
    ...document.querySelectorAll(
      'a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=link], [role=checkbox], [role=radio], [role=switch], [role=tab], [role=menuitem], [tabindex="0"]',
    ),
  ].filter(visivel);

  if (conferirAlvos) {
    for (const elemento of interativos) {
      if (getComputedStyle(elemento).display === 'inline') continue;
      const caixa = elemento.getBoundingClientRect();
      if (caixa.width === 0 || caixa.height === 0) continue;
      if (caixa.width < alvoMinimo - 0.5 || caixa.height < alvoMinimo - 0.5) {
        achados.push({
          regra: 'alvo-44px',
          alvo: descrever(elemento),
          detalhe: `${Math.round(caixa.width)}x${Math.round(caixa.height)}`,
        });
      }
    }
  }

  // Controles sobrepostos. Só os expostos: o centro da parte visível (cortada
  // pelos contêineres com rolagem) recebe o clique do próprio controle, o que
  // descarta o que está sob um diálogo ou rolou para baixo de um rodapé. Quem
  // está num cabeçalho fixo também fica de fora (a rolagem passa por baixo).
  const parteVisivel = (elemento) => {
    let { left, top, right, bottom } = elemento.getBoundingClientRect();
    for (let pai = elemento.parentElement; pai; pai = pai.parentElement) {
      const estilo = getComputedStyle(pai);
      if (estilo.position === 'fixed' || estilo.position === 'sticky')
        return null;
      if (estilo.overflowX !== 'visible' || estilo.overflowY !== 'visible') {
        const corte = pai.getBoundingClientRect();
        left = Math.max(left, corte.left);
        top = Math.max(top, corte.top);
        right = Math.min(right, corte.right);
        bottom = Math.min(bottom, corte.bottom);
      }
    }
    if (right - left <= 0 || bottom - top <= 0) return null;
    const meioX = (left + right) / 2;
    const meioY = (top + bottom) / 2;
    const topo = document.elementFromPoint(meioX, meioY);
    if (!topo || !(elemento.contains(topo) || topo.contains(elemento)))
      return null;
    return { left, top, right, bottom };
  };
  const expostos = interativos
    .map((elemento) => ({ elemento, caixa: parteVisivel(elemento) }))
    .filter(({ caixa }) => caixa);
  for (let indice = 0; indice < expostos.length; indice += 1) {
    for (let outro = indice + 1; outro < expostos.length; outro += 1) {
      const a = expostos[indice];
      const b = expostos[outro];
      if (a.elemento.contains(b.elemento) || b.elemento.contains(a.elemento))
        continue;
      const largura =
        Math.min(a.caixa.right, b.caixa.right) -
        Math.max(a.caixa.left, b.caixa.left);
      const altura =
        Math.min(a.caixa.bottom, b.caixa.bottom) -
        Math.max(a.caixa.top, b.caixa.top);
      if (largura > 2 && altura > 2) {
        achados.push({
          regra: 'controles-sobrepostos',
          alvo: `${descrever(a.elemento)} + ${descrever(b.elemento)}`,
          detalhe: `${Math.round(largura)}x${Math.round(altura)}`,
        });
      }
    }
  }

  // Texto fora da janela ou cortado por overflow.
  const rolavelNaHorizontal = (elemento) => {
    for (let pai = elemento.parentElement; pai; pai = pai.parentElement) {
      const { overflowX } = getComputedStyle(pai);
      if (
        (overflowX === 'auto' || overflowX === 'scroll') &&
        pai.scrollWidth > pai.clientWidth
      )
        return true;
    }
    return false;
  };
  for (const elemento of document.body.querySelectorAll('*')) {
    if (!elemento.childNodes.length) continue;
    const temTexto = [...elemento.childNodes].some(
      (no) => no.nodeType === 3 && no.textContent.trim(),
    );
    if (!temTexto || !visivel(elemento)) continue;
    const caixa = elemento.getBoundingClientRect();
    if (
      caixa.width > 0 &&
      caixa.left < larguraDaJanela &&
      caixa.right > larguraDaJanela + 1 &&
      !rolavelNaHorizontal(elemento)
    ) {
      achados.push({
        regra: 'texto-fora-da-janela',
        alvo: descrever(elemento),
        detalhe: `direita em ${Math.round(caixa.right)} > ${larguraDaJanela}`,
      });
    }
    const estilo = getComputedStyle(elemento);
    const corta = estilo.overflowX === 'hidden' || estilo.overflowX === 'clip';
    const reticencias =
      estilo.textOverflow === 'ellipsis' ||
      estilo.webkitLineClamp !== 'none' ||
      estilo.display === '-webkit-box';
    if (
      corta &&
      !reticencias &&
      elemento.scrollWidth > elemento.clientWidth + 1
    ) {
      achados.push({
        regra: 'texto-cortado',
        alvo: descrever(elemento),
        detalhe: `scrollWidth ${elemento.scrollWidth} > clientWidth ${elemento.clientWidth}`,
      });
    }
  }
  return achados;
}

// Auditoria de uma tela já carregada. `excecoes`: {regra, alvo, defeito}; vale
// só para o elemento cujo seletor, HTML ou descrição contém `alvo`, e para a
// regra citada. Nunca desliga uma regra para o app todo.
// Opções: `axe` (padrão true), `alvos` (padrão true).
export async function auditar(
  pagina,
  nomeDaTela,
  excecoes = [],
  { axe = true, alvos = true } = {},
) {
  const achados = await pagina.evaluate(medirNaPagina, {
    alvoMinimo: 44,
    conferirAlvos: alvos,
  });
  if (axe) {
    const violacoes = await pagina.evaluate(async (etiquetas) => {
      const resultado = await window.axe.run(document, {
        runOnly: { type: 'tag', values: etiquetas },
      });
      return resultado.violations.flatMap((violacao) =>
        violacao.nodes.map((no) => ({
          regra: violacao.id,
          alvo: `${no.target.join(' ')} ${no.html.slice(0, 200)}`,
          detalhe: `${violacao.impact}: ${(no.failureSummary ?? '').replace(/\s+/g, ' ').slice(0, 220)}`,
        })),
      );
    }, etiquetasDoAxe);
    achados.push(...violacoes);
  }
  const restantes = achados.filter(
    (achado) =>
      !excecoes.some(
        (excecao) =>
          excecao.regra === achado.regra && achado.alvo.includes(excecao.alvo),
      ),
  );
  expect
    .soft(
      restantes.map(
        (achado) => `${achado.regra} | ${achado.alvo} | ${achado.detalhe}`,
      ),
      `${nomeDaTela}`,
    )
    .toEqual([]);
}
