import { chaveDaPreferencia } from './preferencia-de-tema';
import { cores } from './tokens';

// Script inline do <head> (+html.tsx). Roda antes do bundle: lê a preferência
// e o prefers-color-scheme e marca o tema no <html>. Todo acesso é protegido.
export const scriptDoTema = `(function(){var t='automatico';try{var v=localStorage.getItem(${JSON.stringify(
  chaveDaPreferencia,
)});if(v==='claro'||v==='escuro'||v==='automatico')t=v}catch(e){}var n=t;if(t==='automatico'){n='claro';try{if(window.matchMedia('(prefers-color-scheme: dark)').matches)n='escuro'}catch(e){}}var h=document.documentElement;h.setAttribute('data-tema',n);h.style.colorScheme=n==='escuro'?'dark':'light'})();`;

// Cor de fundo antes do bundle, vinda dos tokens.
export const cssDoTema = `html{color-scheme:light dark}html,body{background-color:${cores.claro.fundo}}html[data-tema="escuro"],html[data-tema="escuro"] body{background-color:${cores.escuro.fundo}}`;
