const controles =
  'a[href], button, input, [role="button"], [role="link"], [tabindex="0"]';
const registroDaLista = 'a[href^="/registro?"]';

type Tecla = {
  key: string;
  shiftKey: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  preventDefault: () => void;
};

/**
 * Tab com a lista e o registro lado a lado: do registro atual da lista vai ao que
 * está aberto e, do último controle dele, ao registro seguinte da lista. Shift+Tab
 * faz o caminho de volta. Na ordem do documento, o registro só viria depois de todas
 * as linhas, e a lista virtualizada desenha outras conforme o foco anda: com um
 * diário grande, o teclado nunca chegaria nele. Se o registro atual não está entre as
 * linhas desenhadas, o que está aberto vem antes da primeira linha.
 */
export function levarOTab(
  evento: Tecla,
  lista: HTMLElement | null,
  registro: HTMLElement | null,
) {
  if (evento.key !== 'Tab' || evento.altKey || evento.ctrlKey || evento.metaKey)
    return;
  if (!lista || !registro) return;
  const alcancaveis = (dentro: HTMLElement) =>
    [...dentro.querySelectorAll<HTMLElement>(controles)].filter(
      (controle) => controle.tabIndex >= 0 && !controle.closest('[inert]'),
    );
  const daLista = alcancaveis(lista);
  const doRegistro = alcancaveis(registro);
  const posicaoDoAtual = daLista.findIndex((controle) =>
    controle.hasAttribute('aria-current'),
  );
  const posicaoDoSeguinte =
    posicaoDoAtual < 0
      ? daLista.findIndex((controle) => controle.matches(registroDaLista))
      : posicaoDoAtual + 1;
  const anterior = daLista[posicaoDoSeguinte - 1];
  const seguinte = daLista[posicaoDoSeguinte];
  const saltos: [HTMLElement | undefined, HTMLElement | undefined][] =
    evento.shiftKey
      ? [
          [doRegistro[0], anterior],
          // O título recebe o foco quando o registro troca, mas não é um controle.
          [
            registro.querySelector<HTMLElement>('[tabindex="-1"]') ?? undefined,
            anterior,
          ],
          [seguinte, doRegistro.at(-1)],
        ]
      : [
          [anterior, doRegistro[0]],
          [doRegistro.at(-1), seguinte],
        ];
  const destino = saltos.find(
    ([origem]) => origem && origem === document.activeElement,
  )?.[1];
  if (!destino) return;
  evento.preventDefault();
  destino.focus();
}
