// PROC-01: diz se já há um servidor respondendo na porta (o das capturas não
// pode fotografar o servidor de outra pessoa).
export async function portaEmUso(porta) {
  try {
    await fetch(`http://127.0.0.1:${porta}/`);
    return true;
  } catch {
    return false;
  }
}
