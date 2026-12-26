import { useEffect } from 'react';

// O h1 ou o main da tela de agora. A que sai na troca de área e a que fica atrás
// da folha do registro continuam no documento, inertes: não contam.
function daTela(seletor: string) {
  return Array.from(document.querySelectorAll<HTMLElement>(seletor)).find(
    (elemento) => !elemento.closest('[inert]'),
  );
}

// Depois do modo vitrine o menu volta ao DOM e o foco estaria perdido: vai ao
// título (h1) da tela, ou à área principal se ela não tiver. `titulo`: o da parte da
// tela que a pessoa abriu, quando não é o da página.
export function focarTituloDaTela(titulo = 'h1') {
  if (typeof document === 'undefined') return;
  const alvo = daTela(titulo) ?? daTela('h1') ?? daTela('[role="main"]');
  if (!alvo) return;
  alvo.setAttribute('tabindex', '-1');
  alvo.style.outline = 'none';
  alvo.focus({ preventScroll: true });
}

// 60 quadros, cerca de 1 s a 60 Hz. O requestAnimationFrame pausa com a aba em
// segundo plano: o tempo real pode passar disso, e a espera retoma na volta.
const quadrosMaximosDeEspera = 60;

// A barra inferior do celular (barra-inferior.tsx) fica na tela quando a área
// muda: o foco nela conta como perdido, e vai ao título da área nova (RD-03).
const focoNaBarraInferior = (ativo: Element) =>
  ativo.closest('[role="navigation"][aria-label="Áreas"]') !== null;

// O foco caiu no body, ou ficou numa tela que está saindo ou atrás da folha.
const focoPerdido = (ativo: Element | null) =>
  !ativo || ativo === document.body || ativo.closest('[inert]') !== null;

// O título de quem nomeia a região do controle, para quando ele sumir da tela.
function tituloDaRegiao(controle: Element) {
  const titulo = controle
    .closest('[role="region"][aria-labelledby]')
    ?.getAttribute('aria-labelledby');
  return titulo ? `#${titulo}` : undefined;
}

// Ao mudar de tela, se o foco se perdeu (caiu no body ou ficou na tela que está
// saindo) ou ficou na barra inferior, ele vai ao título da tela de destino. A
// tela pode carregar depois: espera até ~1 s pelo h1 e, se outro elemento (como
// o aviso de resultado) tomar o foco, não mexe. Devolve o cancelamento.
export function focarTituloSeFocoPerdido(titulo = 'h1'): () => void {
  if (typeof document === 'undefined') return () => undefined;
  let tentativa = 0;
  let quadro = 0;
  const passo = () => {
    const ativo = document.activeElement;
    if (!focoPerdido(ativo) && !focoNaBarraInferior(ativo!)) return;
    tentativa += 1;
    if (daTela(titulo) || tentativa >= quadrosMaximosDeEspera) {
      focarTituloDaTela(titulo);
      return;
    }
    quadro = requestAnimationFrame(passo);
  };
  quadro = requestAnimationFrame(passo);
  return () => cancelAnimationFrame(quadro);
}

// Quem abriu a folha do registro (o Novo registro da barra, o Responder...).
let quemAbriu: HTMLElement | null = null;

export function guardarQuemAbriu() {
  if (typeof document === 'undefined') return;
  const ativo = document.activeElement;
  quemAbriu = ativo instanceof HTMLElement ? ativo : null;
}

// A folha fechou: o foco, que ficou nela ou no body, volta a quem a abriu. Se
// esse controle já não está na tela, vai ao título. Foco que a pessoa já levou a
// outro lugar (o menu do computador) fica onde está. Devolve o cancelamento.
export function devolverFocoAQuemAbriu(): () => void {
  if (typeof document === 'undefined') return () => undefined;
  const quem = quemAbriu;
  quemAbriu = null;
  const ativo = document.activeElement;
  if (ativo instanceof HTMLElement && ativo !== document.body) {
    if (!ativo.closest('[inert]')) return () => undefined;
    ativo.blur();
  }
  if (quem?.isConnected && quem !== document.body && !quem.closest('[inert]')) {
    quem.focus({ preventScroll: true });
    if (document.activeElement === quem) return () => undefined;
  }
  return focarTituloSeFocoPerdido();
}

// O controle que tem o foco pode sumir de uma tela que continua aberta (o retorno
// respondido em outra aba): o navegador deixa o foco no body. Ele vai ao título da
// região em que o controle estava ou, sem ela, ao da tela (VF-23). Se a tela inteira
// trocou, quem cuida do foco é quem a trocou.
export function useFocoDeQuemSome() {
  useEffect(() => {
    if (typeof MutationObserver === 'undefined') return;
    let focado: Element | null = null;
    let regiao: string | undefined;
    let tituloDaTela: Element | undefined;
    const aoFocar = ({ target: alvo }: FocusEvent) => {
      focado = alvo as Element;
      regiao = tituloDaRegiao(focado);
      tituloDaTela = daTela('h1');
    };
    // Quem tirou o foco do controle foi a pessoa (um toque no fundo da página): não há
    // o que devolver. Ao sumir, o controle também pode receber `focusout`, ainda na
    // página: por isso a conferência vem depois.
    const aoDesfocar = () =>
      queueMicrotask(() => {
        if (focado?.isConnected && document.activeElement === document.body)
          focado = null;
      });
    const observador = new MutationObserver(() => {
      if (!focado || focado.isConnected) return;
      focado = null;
      if (!focoPerdido(document.activeElement)) return;
      // Na região, antes de pintar, para o leitor de tela receber só o título. Na tela,
      // no quadro seguinte: um diálogo que fecha ainda devolve o foco a quem o abriu.
      if (regiao && daTela(regiao)) focarTituloDaTela(regiao);
      else if (daTela('h1') === tituloDaTela) focarTituloSeFocoPerdido();
    });
    document.addEventListener('focusin', aoFocar);
    document.addEventListener('focusout', aoDesfocar);
    observador.observe(document.body, { childList: true, subtree: true });
    return () => {
      document.removeEventListener('focusin', aoFocar);
      document.removeEventListener('focusout', aoDesfocar);
      observador.disconnect();
    };
  }, []);
}
