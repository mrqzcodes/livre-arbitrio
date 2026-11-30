import { Pressable, Text } from 'react-native';
import { Icone, type NomeDoIcone } from './icone';
import { estiloDeFoco, useInteracao, type Demonstracao } from './interacao';
import { useTema } from './tema';
import {
  alvoMinimo,
  espaco,
  estadoDeInteracao,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from './tokens';

export type VarianteDeBotao = 'principal' | 'secundario' | 'apagar';

type PropsComuns = {
  variante?: VarianteDeBotao;
  aoPressionar: () => void;
  desabilitado?: boolean;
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
};

export function Botao({
  rotulo,
  icone,
  variante = 'principal',
  aoPressionar,
  desabilitado = false,
  demonstracao,
}: PropsDoBotao) {
  const visual = useVisual(variante);
  const { focado, pressionado, eventos } = useInteracao(demonstracao);
  return (
    <Pressable
      role="button"
      accessibilityLabel={rotulo}
      aria-disabled={desabilitado}
      disabled={desabilitado}
      onPress={aoPressionar}
      {...eventos}
      style={[
        {
          minHeight: alvoMinimo,
          minWidth: alvoMinimo,
          paddingHorizontal: espaco.p16,
          paddingVertical: espaco.p8,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: espaco.p8,
          borderRadius: raio.media,
          borderWidth: 2,
          borderColor: visual.borda,
          backgroundColor: visual.fundo,
          opacity: desabilitado
            ? estadoDeInteracao.opacidadeDesabilitado
            : pressionado
              ? estadoDeInteracao.opacidadePressionado
              : 1,
          transform: [
            {
              scale:
                pressionado && !desabilitado
                  ? estadoDeInteracao.escalaPressionado
                  : 1,
            },
          ],
        },
        estiloDeFoco(visual.cores, focado, visual.colorido),
      ]}
    >
      {icone ? <Icone nome={icone} cor={visual.texto} /> : null}
      <Text
        style={{
          color: visual.texto,
          fontFamily: familiaDeFonte.serifada,
          fontSize: tamanhoDeTexto.texto.celular,
          fontWeight: '600',
        }}
      >
        {rotulo}
      </Text>
    </Pressable>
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
  const { focado, pressionado, eventos } = useInteracao(demonstracao);
  return (
    <Pressable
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
          borderWidth: 2,
          borderColor: visual.borda,
          backgroundColor: visual.fundo,
          opacity: desabilitado
            ? estadoDeInteracao.opacidadeDesabilitado
            : pressionado
              ? estadoDeInteracao.opacidadePressionado
              : 1,
          transform: [
            {
              scale:
                pressionado && !desabilitado
                  ? estadoDeInteracao.escalaPressionado
                  : 1,
            },
          ],
        },
        estiloDeFoco(visual.cores, focado, visual.colorido),
      ]}
    >
      <Icone nome={icone} cor={visual.texto} />
    </Pressable>
  );
}
