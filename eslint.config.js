import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

const caminhosDoDominio = [
  '**/pacotes/dominio/src',
  '**/pacotes/dominio/src/**',
];
const mensagemDominio =
  'Importe o domínio por @livre-arbitrio/dominio, não por caminho relativo de pacotes/dominio/src.';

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
    files: ['app/**/*.{ts,tsx}'],
    ignores: ['app/src/dados/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['dexie', 'dexie/*'],
              message:
                'Dados só pela interface de app/src/dados, nunca o IndexedDB direto na tela.',
            },
          ],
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
          patterns: [
            {
              group: ['dexie', 'dexie/*'],
              message:
                'Dados só pela interface de app/src/dados, nunca o IndexedDB direto na tela.',
            },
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
    // Aviso até a ARQ-02 trocar os imports de ui/ e telas/; o teto de avisos
    // do npm run lint impede que apareça um novo.
    files: ['app/**/*.{ts,tsx}'],
    ignores: ['app/src/dados/**'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'warn',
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
