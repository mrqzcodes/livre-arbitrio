/* eslint-disable @typescript-eslint/no-require-imports -- o Jest lê este arquivo como CommonJS */
/* global jest */
// A Reanimated pede o módulo nativo da worklets, que não existe no Jest: este é
// o substituto que o próprio pacote traz.
jest.mock('react-native-worklets', () =>
  require('react-native-worklets/src/mock'),
);
