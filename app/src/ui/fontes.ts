import { familiaDeFonte } from './tokens';

// Arquivos oficiais da Adobe, sem modificar, servidos da própria origem
// (app/public/fontes). Versões: Source Serif 4.005R e Source Sans 3.052R.
// Licença OFL ao lado, em app/public/fontes/OFL-*.md.
export const caminhosDasFontes = {
  serifadaNormal: '/fontes/SourceSerif4Variable-Roman.ttf.woff2',
  serifadaItalico: '/fontes/SourceSerif4Variable-Italic.ttf.woff2',
  semSerifaNormal: '/fontes/SourceSans3VF-Upright.ttf.woff2',
} as const;

const nomeDe = (familia: string) =>
  familia.split(',')[0]?.replace(/'/g, '') ?? familia;

const regra = (familia: string, estilo: 'normal' | 'italic', caminho: string) =>
  `@font-face{font-family:'${nomeDe(familia)}';font-style:${estilo};font-weight:200 900;font-display:swap;src:url('${caminho}') format('woff2')}`;

// Estilo do <head> (+html.tsx), gerado por código para entrar no hash da CSP.
// Eixos variáveis: peso 200 a 900; a serifada também tem opsz (tamanho óptico),
// aplicado pelo navegador com font-optical-sizing: auto.
export const cssDasFontes = [
  regra(familiaDeFonte.serifada, 'normal', caminhosDasFontes.serifadaNormal),
  regra(familiaDeFonte.serifada, 'italic', caminhosDasFontes.serifadaItalico),
  regra(familiaDeFonte.semSerifa, 'normal', caminhosDasFontes.semSerifaNormal),
  'html{font-optical-sizing:auto}',
].join('');
