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

// Roda dentro da página. Devolve os achados {regra, alvo, detalhe} e quantos
// controles mediu (uma tela sem controle medido é medição vazia).
function medirNaPagina({ alvoMinimo, conferirAlvos, conferirMarcos }) {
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

  // Contêiner que rola (ou corta) na horizontal e tem conteúdo mais largo que
  // ele: o app rola dentro dos próprios contêineres, não no documento.
  for (const elemento of document.body.querySelectorAll('*')) {
    const estilo = getComputedStyle(elemento);
    const rolaNaHorizontal =
      estilo.overflowX === 'auto' ||
      estilo.overflowX === 'scroll' ||
      ((estilo.overflowX === 'hidden' || estilo.overflowX === 'clip') &&
        (estilo.overflowY === 'auto' || estilo.overflowY === 'scroll'));
    if (
      rolaNaHorizontal &&
      elemento.clientWidth > 0 &&
      elemento.scrollWidth > elemento.clientWidth + 1 &&
      visivel(elemento)
    ) {
      achados.push({
        regra: 'rolagem-horizontal',
        alvo: `contêiner ${descrever(elemento)}`,
        detalhe: `scrollWidth ${elemento.scrollWidth} > clientWidth ${elemento.clientWidth}`,
      });
    }
  }

  if (conferirMarcos) {
    // No celular (abaixo de 960 px, redesenho N1) não há cabeçalho: a logo saiu
    // e a barra inferior é navegação. O main continua um por tela: o da área
    // atrás da folha do registro está inerte, fora do leitor de tela.
    const esperados = {
      banner: larguraDaJanela >= 960 ? 1 : 0,
      main: 1,
    };
    for (const [marco, esperado] of Object.entries(esperados)) {
      const quantos = document.querySelectorAll(
        `[role="${marco}"]:not([inert], [inert] *)`,
      ).length;
      if (quantos !== esperado) {
        achados.push({
          regra: 'marcos',
          alvo: `role="${marco}"`,
          detalhe: `esperado ${esperado} por tela, achei ${quantos}`,
        });
      }
    }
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
      const primeiro = expostos[indice];
      const segundo = expostos[outro];
      if (
        primeiro.elemento.contains(segundo.elemento) ||
        segundo.elemento.contains(primeiro.elemento)
      )
        continue;
      const largura =
        Math.min(primeiro.caixa.right, segundo.caixa.right) -
        Math.max(primeiro.caixa.left, segundo.caixa.left);
      const altura =
        Math.min(primeiro.caixa.bottom, segundo.caixa.bottom) -
        Math.max(primeiro.caixa.top, segundo.caixa.top);
      if (largura > 2 && altura > 2) {
        achados.push({
          regra: 'controles-sobrepostos',
          alvo: `${descrever(primeiro.elemento)} + ${descrever(segundo.elemento)}`,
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
    const reticencias =
      estilo.textOverflow === 'ellipsis' ||
      estilo.webkitLineClamp !== 'none' ||
      estilo.display === '-webkit-box';
    const cortaNaHorizontal =
      estilo.overflowX === 'hidden' || estilo.overflowX === 'clip';
    const cortaNaVertical =
      estilo.overflowY === 'hidden' || estilo.overflowY === 'clip';
    if (
      !reticencias &&
      ((cortaNaHorizontal && elemento.scrollWidth > elemento.clientWidth + 1) ||
        (cortaNaVertical && elemento.scrollHeight > elemento.clientHeight + 1))
    ) {
      achados.push({
        regra: 'texto-cortado',
        alvo: descrever(elemento),
        detalhe: `scroll ${elemento.scrollWidth}x${elemento.scrollHeight} > client ${elemento.clientWidth}x${elemento.clientHeight}`,
      });
    }
  }
  return { achados, controles: interativos.length };
}

// Mede a geometria da página aberta (sem axe). Usado pela auditoria e pelo
// teste de controle, que prova que cada checagem acusa um defeito de verdade.
export function medirGeometria(pagina, { alvos = true, marcos = false } = {}) {
  return pagina.evaluate(medirNaPagina, {
    alvoMinimo: 44,
    conferirAlvos: alvos,
    conferirMarcos: marcos,
  });
}

function bate(excecao, achado, tela, largura) {
  const alvoConfere =
    excecao.alvo instanceof RegExp
      ? excecao.alvo.test(achado.alvo)
      : achado.alvo.includes(excecao.alvo);
  return (
    excecao.regra === achado.regra &&
    alvoConfere &&
    excecao.larguras.includes(largura) &&
    (excecao.telas === 'todas' || excecao.telas.includes(tela))
  );
}

// Auditor de uma configuração (tema e largura). Uma exceção vale só para a
// regra, o elemento, as telas e as larguras que ela cita, e `concluir` falha
// se alguma exceção que vale nesta largura não foi usada: defeito corrigido,
// exceção apagada. Cada exceção traz `issue` e `defeito`.
export function criarAuditor({ pagina, configuracao, largura, excecoes }) {
  const usadas = new Set();
  return {
    // Opções: `axe`, `alvos` e `marcos` (um main por tela; um banner no
    // computador, nenhum no celular).
    async auditar(tela, { axe = true, alvos = true, marcos = true } = {}) {
      const { achados, controles } = await medirGeometria(pagina, {
        alvos,
        marcos,
      });
      expect
        .soft(controles, `${configuracao} · ${tela}: controles medidos`)
        .toBeGreaterThan(0);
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
      const restantes = achados.filter((achado) => {
        const excecao = excecoes.find((candidata) =>
          bate(candidata, achado, tela, largura),
        );
        if (excecao) usadas.add(excecao);
        return !excecao;
      });
      expect
        .soft(
          restantes.map(
            (achado) => `${achado.regra} | ${achado.alvo} | ${achado.detalhe}`,
          ),
          `${configuracao} · ${tela}`,
        )
        .toEqual([]);
    },
    concluir() {
      const semUso = excecoes
        .filter(
          (excecao) =>
            excecao.larguras.includes(largura) && !usadas.has(excecao),
        )
        .map((excecao) => `${excecao.regra} (${excecao.issue})`);
      expect(
        semUso,
        `${configuracao}: exceção sem uso; o defeito foi corrigido? apague a exceção`,
      ).toEqual([]);
    },
  };
}

// Esperas de "tela carregada": com registros, um elemento que só existe com
// dados; vazia, o texto do estado vazio. O título e o main não bastam, porque
// aparecem antes da leitura do diário.
export const bateriaComValor = (pagina) =>
  pagina.getByRole('img', { name: /^Leve \d+%/ }).first();
const bateriaSemValor = (pagina) =>
  pagina.getByRole('img', { name: 'Leve: sem registros' }).first();
export const registroNaLista = (pagina) =>
  pagina
    .getByRole('link', {
      name: /^(Vivência|Escolha|Retorno( da escolha de [^·]+)?) · /,
    })
    .first();

// No celular Pilares não tem a faixa e, com os pilares desligados (o padrão), a
// tela carregada é igual à da leitura em curso: espera os interruptores.
const pilaresNaTela = (bateria) => (pagina) =>
  pagina.viewportSize().width < 960
    ? expect(pagina.getByLabel(/^Mostrar baterias de /).first()).toBeVisible()
    : expect(bateria(pagina)).toBeVisible();

export const aguardar = {
  comRegistros: {
    '/meu-diario': (pagina) => expect(registroNaLista(pagina)).toBeVisible(),
    '/meu-diario/linha-do-tempo': (pagina) =>
      expect(registroNaLista(pagina)).toBeVisible(),
    '/meu-diario/calendario': (pagina) =>
      expect(
        pagina.getByRole('button', { name: /: Leve \d+%/ }).first(),
      ).toBeVisible(),
    // No celular a Evolução não tem a faixa, e a semana pode não ter registro:
    // as estatísticas só aparecem com a leitura terminada.
    '/evolucao': (pagina) =>
      expect(
        pagina.getByRole('region', { name: 'Estatísticas' }),
      ).toBeVisible(),
    '/pilares': pilaresNaTela(bateriaComValor),
    // Só as seções perto da tela existem: espera a primeira que houver.
    '/escolhas-e-retornos': (pagina) =>
      expect(pagina.getByRole('heading', { level: 2 }).first()).toBeVisible(),
  },
  vazio: {
    '/meu-diario': (pagina) =>
      expect(pagina.getByText('Nenhum registro guardado ainda.')).toBeVisible(),
    '/meu-diario/linha-do-tempo': (pagina) =>
      expect(pagina.getByText('Nenhum registro guardado ainda.')).toBeVisible(),
    '/meu-diario/calendario': (pagina) =>
      expect(
        pagina.getByRole('button', { name: '15 de dezembro', exact: true }),
      ).toBeVisible(),
    '/evolucao': (pagina) =>
      expect(
        pagina.getByText(/^Nenhum registro (nesta semana|neste mês)\.$/),
      ).toBeVisible(),
    '/pilares': pilaresNaTela(bateriaSemValor),
    '/escolhas-e-retornos': (pagina) =>
      expect(
        pagina.getByText('Nenhuma escolha registrada ainda.'),
      ).toBeVisible(),
  },
};
