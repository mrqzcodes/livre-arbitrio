// O jsdom não tem matchMedia, e a Reanimated lê "reduzir movimento" já no
// import. O teste que precisa de outra resposta troca a função, como sempre.
// O `if`: o teste de hidratação começa no Node, sem janela, como o servidor.
if (typeof window !== 'undefined') {
  window.matchMedia ??= (consulta) => ({
    matches: false,
    media: consulta,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
  });
}
