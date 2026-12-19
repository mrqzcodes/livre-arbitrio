import { useEffect, useRef, type ComponentRef } from 'react';
import { Pressable, Text } from 'react-native';
import { Icone, type NomeDoIcone } from './icone';
import { estiloDeFoco, useInteracao, type Demonstracao } from './interacao';
import { PressionavelAnimado, useEncolherAoToque } from './movimento';
import { useTema } from './tema';
import {
  alvoMinimo,
  botao,
  espaco,
  estadoDeInteracao,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from './tokens';

// "apagar" é o botão preenchido, das confirmações; "apagarContorno" é o botão
// de contorno que leva a elas (D-03 e D-06). No escuro, "apagarContorno" só
// pode ficar sobre o `fundo`: sobre o `painel` o contraste de `erro` cai para
// 4,05:1, abaixo dos 4,5:1 (D-06, LEIAME).
export type VarianteDeBotao =
  'principal' | 'secundario' | 'apagar' | 'apagarContorno';

export type TamanhoDeBotao = 'padrao' | 'compacto';

type PropsComuns = {
  variante?: VarianteDeBotao;
  aoPressionar: () => void;
  desabilitado?: boolean;
  // Ocupado: parece e se anuncia desabilitado (aria-disabled), mas o foco fica
  // no botão (sem `disabled`). Quem usa ignora o toque enquanto estiver ocupado.
  ocupado?: boolean;
  demonstracao?: Demonstracao;
};

function useVisual(variante: VarianteDeBotao) {
  const { cores } = useTema();
  if (variante === 'principal')
    return {
      cores,
      fundo: cores.acaoPrincipal,
      texto: cores.textoSobreAcaoPrincipal,
      borda: cores.acaoPrincipal,
      colorido: true,
    };
  if (variante === 'apagar')
    return {
      cores,
      fundo: cores.apagar,
      texto: cores.textoSobreApagar,
      borda: cores.apagar,
      colorido: true,
    };
  if (variante === 'apagarContorno')
    return {
      cores,
      fundo: 'transparent',
      texto: cores.erro,
      borda: cores.erro,
      colorido: false,
    };
  return {
    cores,
    fundo: 'transparent',
    texto: cores.acaoSecundaria,
    borda: cores.acaoSecundaria,
    colorido: false,
  };
}

type PropsDoBotao = PropsComuns & {
  // Um verbo específico (guia, p. 6).
  rotulo: string;
  icone?: NomeDoIcone;
  // Compacto (44 px) só no "Responder" do cartão e no "Voltar" (D-03 e D-04).
  tamanho?: TamanhoDeBotao;
};

export function Botao({
  rotulo,
  icone,
  variante = 'principal',
  tamanho = 'padrao',
  aoPressionar,
  desabilitado = false,
  ocupado = false,
  demonstracao,
}: PropsDoBotao) {
  const visual = useVisual(variante);
  const { focado, pressionado, sobre, eventos } = useInteracao(demonstracao);
  const inativo = desabilitado || ocupado;
  const encolher = useEncolherAoToque(pressionado && !inativo);
  const referencia = useRef<ComponentRef<typeof Pressable>>(null);
  // Na web o Pressable do react-native-web sobrescreve `aria-disabled` com o
  // seu `disabled` (e aria-disabled="true" num <button> vira o atributo
  // `disabled`). Então o aria-disabled do ocupado vai direto no elemento.
  useEffect(() => {
    const elemento = referencia.current as unknown as HTMLElement | null;
    if (!elemento || typeof elemento.setAttribute !== 'function') return;
    if (ocupado && !desabilitado)
      elemento.setAttribute('aria-disabled', 'true');
    else if (!desabilitado) elemento.removeAttribute('aria-disabled');
  }, [ocupado, desabilitado]);
  return (
    <PressionavelAnimado
      role="button"
      accessibilityLabel={rotulo}
      aria-disabled={inativo}
      accessibilityState={{ disabled: inativo }}
      ref={referencia}
      disabled={desabilitado ? true : undefined}
      // Ocupado não passa `disabled`: o react-native-web o transformaria no
      // atributo HTML `disabled`, que tira o foco. O toque, Enter e Espaço
      // são ignorados por aqui.
      onPress={ocupado ? undefined : aoPressionar}
      {...eventos}
      style={[
        {
          minHeight:
            tamanho === 'compacto' ? botao.alturaCompacta : botao.alturaPadrao,
          minWidth: alvoMinimo,
          paddingHorizontal: espaco.p12,
          paddingVertical: espaco.p8,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: espaco.p8,
          borderRadius: raio.media,
          borderWidth: botao.borda,
          borderColor: sobre && !inativo ? visual.cores.texto : visual.borda,
          backgroundColor: visual.fundo,
          opacity: inativo
            ? estadoDeInteracao.opacidadeDesabilitado
            : pressionado
              ? estadoDeInteracao.opacidadePressionado
              : 1,
        },
        encolher,
        estiloDeFoco(visual.cores, focado, visual.colorido),
      ]}
    >
      {icone ? <Icone nome={icone} cor={visual.texto} /> : null}
      <Text
        style={{
          color: visual.texto,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.texto.celular,
          fontWeight: botao.pesoDoRotulo,
        }}
      >
        {rotulo}
      </Text>
    </PressionavelAnimado>
  );
}

type PropsDoBotaoDeIcone = PropsComuns & {
  icone: NomeDoIcone;
  // Nome acessível obrigatório: o botão não tem texto visível.
  nome: string;
};

export function BotaoDeIcone({
  icone,
  nome,
  variante = 'secundario',
  aoPressionar,
  desabilitado = false,
  demonstracao,
}: PropsDoBotaoDeIcone) {
  const visual = useVisual(variante);
  const { focado, pressionado, sobre, eventos } = useInteracao(demonstracao);
  const encolher = useEncolherAoToque(pressionado && !desabilitado);
  return (
    <PressionavelAnimado
      role="button"
      accessibilityLabel={nome}
      aria-disabled={desabilitado}
      disabled={desabilitado}
      onPress={aoPressionar}
      {...eventos}
      style={[
        {
          width: alvoMinimo,
          height: alvoMinimo,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: raio.media,
          // Sem borda (decisão 8 de Eli, 05/12/2026, #157).
          borderWidth: 0,
          backgroundColor: visual.fundo,
          opacity: desabilitado
            ? estadoDeInteracao.opacidadeDesabilitado
            : pressionado
              ? estadoDeInteracao.opacidadePressionado
              : 1,
        },
        sobre &&
          !desabilitado &&
          (visual.colorido
            ? { borderWidth: botao.borda, borderColor: visual.cores.texto }
            : { backgroundColor: visual.cores.painel }),
        encolher,
        estiloDeFoco(visual.cores, focado, visual.colorido),
      ]}
    >
      <Icone nome={icone} cor={visual.texto} />
    </PressionavelAnimado>
  );
}
