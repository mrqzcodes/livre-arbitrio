/* eslint-disable @typescript-eslint/no-require-imports -- o Jest lê este arquivo como CommonJS */
/* global jest */
// A Reanimated e o Gesture Handler pedem módulo nativo, que não existe no Jest:
// estes são os substitutos que os próprios pacotes trazem.
jest.mock('react-native-worklets', () =>
  require('react-native-worklets/src/mock'),
);
require('react-native-gesture-handler/jestSetup');
