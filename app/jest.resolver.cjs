/* eslint-disable @typescript-eslint/no-require-imports -- o Jest lê este arquivo como CommonJS */
// No Jest, a Reanimated precisa dos arquivos da web (o módulo nativo não
// existe). O resolver dela substituiria o do React Native, então um chama o
// outro.
const resolverDaReanimated = require('react-native-reanimated/jest/resolver');
const resolverDoReactNative = require('@react-native/jest-preset/jest/resolver');

module.exports = (pedido, opcoes) =>
  resolverDaReanimated(pedido, {
    ...opcoes,
    defaultResolver: (caminho, opcoesDoCaminho) =>
      resolverDoReactNative(caminho, {
        ...opcoesDoCaminho,
        defaultResolver: opcoes.defaultResolver,
      }),
  });
