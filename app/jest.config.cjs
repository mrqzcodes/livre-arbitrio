// Dois projetos: os testes de componente rodam no nativo (Testing Library) e
// os de acessibilidade (*.web.test.tsx) rodam no DOM, onde o axe consegue ler.
// A Lucide aponta para .mjs na condição "react-native"; o Jest usa a versão CJS.
const mapaDaLucide = {
  '^lucide-react-native$':
    '<rootDir>/../node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
};

module.exports = {
  // A primeira leitura do disco é lenta em alguns ambientes.
  testTimeout: 90000,
  projects: [
    {
      displayName: 'nativo',
      moduleNameMapper: mapaDaLucide,
      preset: 'jest-expo',
      resolver: '<rootDir>/jest.resolver.cjs',
      setupFiles: ['<rootDir>/jest.nativo.cjs'],
      testMatch: ['<rootDir>/src/**/*.test.{ts,tsx}'],
      testPathIgnorePatterns: [
        '/node_modules/',
        '\\.web\\.test\\.tsx$',
        '<rootDir>/src/dados/',
      ],
    },
    {
      // Banco no navegador: Node puro com IndexedDB simulado. O runtime do
      // jest-expo troca globais (structuredClone) e quebra o fake-indexeddb.
      displayName: 'dados',
      testEnvironment: 'node',
      globalSetup: '<rootDir>/jest.tz.cjs',
      testMatch: ['<rootDir>/src/dados/**/*.test.ts'],
      transform: {
        '^.+\\.ts$': ['ts-jest', { tsconfig: './tsconfig.dados.json' }],
      },
    },
    {
      displayName: 'web',
      moduleNameMapper: {
        ...mapaDaLucide,
        // O CSS da onda da bateria só é lido pelo navegador: no teste, vazio.
        '\\.css$': '<rootDir>/jest.css.cjs',
        // react-native-svg na web pede o registro de assets do React Native.
        '^@react-native/assets-registry/registry$':
          '<rootDir>/../node_modules/react-native-web/dist/cjs/modules/AssetRegistry',
      },
      preset: 'jest-expo/web',
      setupFiles: ['<rootDir>/jest.web.cjs'],
      testMatch: ['<rootDir>/src/**/*.web.test.tsx'],
    },
  ],
};
