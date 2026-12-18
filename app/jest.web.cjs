// O jsdom não tem matchMedia, e a Reanimated lê "reduzir movimento" já no
// import. O teste que precisa de outra resposta troca a função, como sempre.
window.matchMedia ??= (consulta) => ({
  matches: false,
  media: consulta,
  addListener: () => {},
  removeListener: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
});
