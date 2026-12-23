import { chaveDaPreferencia } from './preferencia-de-tema';
import { cores, type Cores, type NomeDoTema } from './tokens';

// Script inline do <head> (+html.tsx). Roda antes do bundle: lê a preferência
// e o prefers-color-scheme e marca o tema no <html> e na cor da barra do
// navegador. Todo acesso é protegido.
export const scriptDoTema = `(function(){var t='automatico';try{var v=localStorage.getItem(${JSON.stringify(
  chaveDaPreferencia,
)});if(v==='claro'||v==='escuro'||v==='automatico')t=v}catch(e){}var n=t;if(t==='automatico'){n='claro';try{if(window.matchMedia('(prefers-color-scheme: dark)').matches)n='escuro'}catch(e){}}var h=document.documentElement;h.setAttribute('data-tema',n);h.style.colorScheme=n==='escuro'?'dark':'light';document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute('content',n==='escuro'?${JSON.stringify(cores.escuro.fundo)}:${JSON.stringify(cores.claro.fundo)})})})();`;

const nomeDaVariavel = (chave: string) =>
  `--la-${chave.replace(/[A-Z]/g, (letra) => `-${letra.toLowerCase()}`)}`;

// Cores como referência a variável CSS. Servem ao HTML estático e à primeira
// renderização no cliente, quando o tema ainda não é conhecido: o valor vem do
// data-tema que o script do <head> marca antes do primeiro desenho.
export const coresPorVariavel: Cores = Object.fromEntries(
  Object.keys(cores.claro).map((chave) => [
    chave,
    `var(${nomeDaVariavel(chave)})`,
  ]),
) as Cores;

const declaracoes = (nome: NomeDoTema) =>
  Object.entries(cores[nome])
    .map(([chave, valor]) => `${nomeDaVariavel(chave)}:${valor}`)
    .join(';');

// Alto contraste do sistema (cores forçadas): o navegador troca todo fundo pelo
// do sistema, e a opção marcada ficaria igual às outras. Ela e tudo dentro dela
// (rótulo, sinal, caixa da parte) usam o par de seleção do sistema; no
// interruptor, isso vale para a trilha, e o botão aparece nos dois estados. Fora
// desse modo, nada muda.
const marcado =
  ':is([aria-pressed=true],[aria-checked=true]:not([role=switch]),[role=switch][aria-checked=true]>:first-child)';
const cssDoAltoContraste = `@media (forced-colors:active){${marcado}{forced-color-adjust:none;background-color:Highlight!important;border-color:Highlight!important}${marcado} *{color:HighlightText!important;stroke:HighlightText;background-color:transparent!important;border-color:HighlightText!important}[role=switch]>:first-child>*{forced-color-adjust:none;background-color:CanvasText!important}[role=switch][aria-checked=true]>:first-child>*{background-color:HighlightText!important}}`;

// Cor de fundo e variáveis de cor antes do bundle, vindas dos tokens.
export const cssDoTema = `html{color-scheme:light dark}html,body{background-color:${cores.claro.fundo}}html[data-tema="escuro"],html[data-tema="escuro"] body{background-color:${cores.escuro.fundo}}html{${declaracoes('claro')}}html[data-tema="escuro"]{${declaracoes('escuro')}}${cssDoAltoContraste}`;
