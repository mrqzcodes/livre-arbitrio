import { useState } from 'react';
import type { ViewStyle } from 'react-native';
import { anelDeFoco, type Cores } from './tokens';

// Estado forçado só para o catálogo de desenvolvimento mostrar foco e pressão.
export type Demonstracao = 'foco' | 'pressionado';

export function useInteracao(demonstracao?: Demonstracao) {
  const [focado, definirFocado] = useState(false);
  const [pressionado, definirPressionado] = useState(false);
  return {
    focado: focado || demonstracao === 'foco',
    pressionado: pressionado || demonstracao === 'pressionado',
    eventos: {
      onFocus: () => definirFocado(true),
      onBlur: () => definirFocado(false),
      onPressIn: () => definirPressionado(true),
      onPressOut: () => definirPressionado(false),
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

// No react-native-web, o Espaço só ativa o papel "button". Checkbox, radio e
// switch também ativam com Espaço; o Enter já vem do Pressable.
export function aoTeclarEspaco(ativar: () => void) {
  return {
    onKeyDown: (evento: {
      key?: string;
      repeat?: boolean;
      preventDefault?: () => void;
    }) => {
      if (evento.key !== ' ') return;
      evento.preventDefault?.();
      if (!evento.repeat) ativar();
    },
  } as object;
}
