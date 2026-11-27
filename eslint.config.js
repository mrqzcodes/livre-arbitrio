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
  { ignores: ['**/node_modules/**', '.claude/**', 'docs/**', '**/dist/**'] },
  ...tseslint.configs.recommended,
  { rules: { 'no-console': 'error' } },
  {
    files: ['pacotes/dominio/**/*.ts'],
    rules: {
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
  prettier,
);
