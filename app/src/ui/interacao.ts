import { useState } from 'react';
import { Platform, type TextStyle, type ViewStyle } from 'react-native';
import { anelDeFoco, type Cores } from './tokens';

// Estado forçado só para o catálogo de desenvolvimento mostrar foco e pressão.
export type Demonstracao = 'foco' | 'pressionado';

// Na web, o anel só aparece com foco visível para o navegador (:focus-visible):
// teclado, sim; clique e toque, não (WCAG 2.4.7). Fora da web, sempre. Se o
// ambiente não sabe responder, mostra o anel, que é o lado seguro.
export function focoDeveMostrarAnel(
  evento?: { target?: unknown } | null,
  plataforma: string = Platform.OS,
): boolean {
  if (plataforma !== 'web') return true;
  const alvo = evento?.target as
    { matches?: (seletor: string) => boolean } | null | undefined;
  if (typeof alvo?.matches !== 'function') return true;
  try {
    return alvo.matches(':focus-visible');
  } catch {
    return true;
  }
}

export function useInteracao(demonstracao?: Demonstracao) {
  const [focado, definirFocado] = useState(false);
  const [pressionado, definirPressionado] = useState(false);
  const [sobre, definirSobre] = useState(false);
  return {
    focado: focado || demonstracao === 'foco',
    pressionado: pressionado || demonstracao === 'pressionado',
    // Mouse por cima.
    sobre,
    eventos: {
      onFocus: (evento?: { target?: unknown }) =>
        definirFocado(focoDeveMostrarAnel(evento)),
      onBlur: () => definirFocado(false),
      onPressIn: () => definirPressionado(true),
      onPressOut: () => definirPressionado(false),
      // O dedo também dispara estes eventos, e ele não paira: só vale ponteiro
      // que suporta `hover`.
      onPointerEnter: (evento: { nativeEvent: { pointerType?: string } }) =>
        definirSobre(evento.nativeEvent.pointerType !== 'touch'),
      onPointerLeave: () => definirSobre(false),
    },
  };
}

// Anel de foco: contorno de 2 px afastado 2 px. Sobre superfície colorida,
// a faixa da cor do fundo preenche o afastamento, por dentro do anel.
export function estiloDeFoco(
  cores: Cores,
  focado: boolean,
  colorido = false,
): ViewStyle {
  if (!focado) return {};
  return {
    outlineStyle: 'solid',
    outlineWidth: anelDeFoco.espessura,
    outlineOffset: anelDeFoco.afastamento,
    outlineColor: cores.anelDeFoco,
    ...(colorido
      ? { boxShadow: `0 0 0 ${anelDeFoco.afastamento}px ${cores.fundo}` }
      : {}),
  };
}

// Registro numa lista, com o mouse por cima: o texto ganha sublinhado (redesenho).
// O afastamento só existe na web, e o tipo do React Native não o conhece.
export const registroSobOMouse = {
  textDecorationLine: 'underline',
  textDecorationThickness: 1,
  textUnderlineOffset: 4,
} as TextStyle;

// Tira o anel do navegador de quem mostra o anel na caixa em volta (campo de
// texto) e de quem recebe foco só por código e não é controle (títulos e
// painéis). Largura zero não basta: o anel do navegador tem estilo "auto", que
// ignora a largura. O tipo do React Native não declara "none"; por isso o cast.
export const semAnelDoNavegador = {
  outlineStyle: 'none',
} as unknown as Pick<ViewStyle, 'outlineStyle'>;

// No react-native-web, o Espaço só ativa o papel "button". Checkbox, radio e
// switch também ativam com Espaço; o Enter já vem do Pressable.
// `aoTeclar` responde antes às outras teclas do controle (setas do grupo) e diz
// se usou a tecla. Com Alt, Ctrl ou Meta a tecla é do navegador (Alt+seta volta
// a página).
export function aoTeclarEspaco(
  ativar: () => void,
  aoTeclar?: (tecla: string) => boolean,
) {
  return {
    onKeyDown: (evento: {
      key?: string;
      repeat?: boolean;
      altKey?: boolean;
      ctrlKey?: boolean;
      metaKey?: boolean;
      preventDefault?: () => void;
    }) => {
      const doNavegador = evento.altKey || evento.ctrlKey || evento.metaKey;
      if (evento.key && !doNavegador && aoTeclar?.(evento.key)) {
        evento.preventDefault?.();
        return;
      }
      if (evento.key !== ' ') return;
      evento.preventDefault?.();
      if (!evento.repeat) ativar();
    },
  } as object;
}

// No react-native-web, o Enter só ativa o Pressable de papel "button". Um
// "link" feito de Pressable (sem href) trata o Enter por conta própria.
export function aoTeclarEnter(ativar: () => void) {
  return {
    onKeyDown: (evento: {
      key?: string;
      repeat?: boolean;
      preventDefault?: () => void;
    }) => {
      if (evento.key !== 'Enter') return;
      evento.preventDefault?.();
      if (!evento.repeat) ativar();
    },
  } as object;
}
