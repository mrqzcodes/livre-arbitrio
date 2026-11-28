import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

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
    },
  },
  prettier,
);
