module.exports = {
  preset: 'jest-expo',
  testMatch: ['<rootDir>/src/**/*.test.{ts,tsx}'],
  // O npm instala duas cópias do React (19.3.0 em app/node_modules, fixada pelo
  // app, e 19.3.1 na raiz, pedida pelo test renderer). Com duas cópias, hooks
  // quebram nos testes ("Invalid hook call"). Todos usam a do app.
  moduleNameMapper: {
    '^react$': '<rootDir>/node_modules/react',
    '^react/(.*)$': '<rootDir>/node_modules/react/$1',
  },
};
