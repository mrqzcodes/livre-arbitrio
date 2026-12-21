import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

const caminhosDoDominio = [
  '**/pacotes/dominio',
  '**/pacotes/dominio/**',
  '@livre-arbitrio/dominio/*',
];
const mensagemDominio =
  'Importe o domínio só por @livre-arbitrio/dominio, nunca por caminho de pacotes/dominio nem por subcaminho do pacote.';
const proibeDexie = {
  group: ['dexie', 'dexie/*'],
  message:
    'Dados só pela interface de app/src/dados, nunca o IndexedDB direto na tela.',
};
// O índice da Lucide leva os mais de 2 mil desenhos para o app publicado: cada
// ícone vem do próprio arquivo, lucide-react-native/icons/<nome>.
const proibeIndiceDaLucide = {
  name: 'lucide-react-native',
  message:
    'Importe cada ícone de lucide-react-native/icons/<nome>, nunca do índice do pacote.',
};

const proibidosNoDominio = [
  'react',
  'react/*',
  'react-dom',
  'react-dom/*',
  'react-native',
  'react-native/*',
  'expo',
  'expo-*',
  'expo-*/*',
  'dexie',
  'dexie/*',
];

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '.claude/**',
      'docs/**',
      '**/dist/**',
      '**/.expo/**',
    ],
  },
  ...tseslint.configs.recommended,
  { rules: { 'no-console': 'error' } },
  {
    files: ['pacotes/dominio/**/*.{ts,tsx,mts,cts,js,mjs,cjs}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ImportExpression',
          message:
            'pacotes/dominio não usa import dinâmico: sem React, Expo ou Dexie.',
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: proibidosNoDominio,
              message:
                'pacotes/dominio é TypeScript puro: sem React, Expo ou Dexie.',
            },
          ],
        },
      ],
    },
  },
  {
    // Nome descritivo (MA-03): nada de uma letra. Propriedades ficam de fora
    // porque são contrato (arquivo exportado, tabelas).
    files: [
      'pacotes/dominio/**/*.{ts,tsx,mts,cts,js,mjs,cjs}',
      'app/**/*.{ts,tsx,js,mjs,cjs}',
      'scripts/**/*.{js,mjs,cjs}',
    ],
    rules: { 'id-length': ['error', { min: 2, properties: 'never' }] },
  },
  {
    files: ['app/**/*.{ts,tsx}'],
    ignores: ['app/src/dados/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [proibeIndiceDaLucide],
          patterns: [proibeDexie],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'Literal[value=/^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]',
          message:
            'Cor só pelos tokens do tema (app/src/ui/tokens.ts), nunca literal.',
        },
        {
          selector:
            'TemplateElement[value.raw=/^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]',
          message:
            'Cor só pelos tokens do tema (app/src/ui/tokens.ts), nunca literal.',
        },
        {
          selector: 'Literal[value=/\\b(rgb|rgba|hsl|hsla)\\(/i]',
          message:
            'Cor só pelos tokens do tema (app/src/ui/tokens.ts), nunca literal.',
        },
        {
          selector: 'TemplateElement[value.raw=/\\b(rgb|rgba|hsl|hsla)\\(/i]',
          message:
            'Cor só pelos tokens do tema (app/src/ui/tokens.ts), nunca literal.',
        },
      ],
    },
  },
  {
    // O design system não conhece as telas.
    files: ['app/src/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [proibeIndiceDaLucide],
          patterns: [
            proibeDexie,
            {
              group: ['**/telas', '**/telas/**'],
              message:
                'app/src/ui não importa app/src/telas: o design system não conhece as telas.',
            },
          ],
        },
      ],
    },
  },
  {
    // Fora de app/src/dados (que tem a própria regra abaixo), o domínio só entra
    // por @livre-arbitrio/dominio.
    files: ['app/**/*.{ts,tsx}'],
    ignores: ['app/src/dados/**'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [{ group: caminhosDoDominio, message: mensagemDominio }],
        },
      ],
    },
  },
  {
    files: ['app/src/dados/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [proibeIndiceDaLucide],
          patterns: [{ group: caminhosDoDominio, message: mensagemDominio }],
        },
      ],
    },
  },
  {
    files: ['app/src/ui/tokens.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  prettier,
);
