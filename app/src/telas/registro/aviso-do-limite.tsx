import { LIMITE_DE_CARACTERES } from '@livre-arbitrio/dominio';
import type { ReactNode } from 'react';
import { Text, View, type ViewStyle } from 'react-native';
import { Botao } from '../../ui/botao';
import { formatarComPontoDeMilhar } from '../../ui/campo-de-texto';
import { Icone, type NomeDoIcone } from '../../ui/icone';
import { useTema } from '../../ui/tema';
import { espaco, familiaDeFonte, tamanhoDeTexto } from '../../ui/tokens';

const aviso: ViewStyle = { gap: espaco.p12 };

const limite = formatarComPontoDeMilhar(LIMITE_DE_CARACTERES);

// Filete em cima, ícone, traço e texto (guia, p. 18). Filete e traço são só
// desenho.
function LinhaDoAviso({
  icone,
  children,
}: {
  icone: NomeDoIcone;
  children: ReactNode;
}) {
  const { cores } = useTema();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: espaco.p12,
        paddingTop: espaco.p12,
        borderTopWidth: 1,
        borderTopColor: cores.linha,
      }}
    >
      <Icone nome={icone} cor={cores.texto} tamanho={24} />
      <View
        aria-hidden
        style={{ alignSelf: 'stretch', width: 1, backgroundColor: cores.linha }}
      />
      <Text
        style={{
          flex: 1,
          color: cores.texto,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.texto.celular,
        }}
      >
        {children}
      </Text>
    </View>
  );
}

// Aparece ao chegar a 5.000 (guia, p. 18). A região fica sempre no lugar para
// o leitor de tela anunciar quando o aviso entrar. Sem `aoContinuar` (o retorno
// com um Novo registro já começado), diz apenas que o texto chegou ao limite.
export function AvisoDoLimite({
  noLimite,
  aoContinuar,
}: {
  noLimite: boolean;
  aoContinuar?: () => void;
}) {
  return (
    <View role="status" style={aviso}>
      {noLimite ? (
        <>
          <LinhaDoAviso icone="lapis">
            <Text style={{ fontWeight: '700' }}>{limite}</Text>
            {` / ${limite} caracteres`}
          </LinhaDoAviso>
          {aoContinuar ? (
            <>
              <LinhaDoAviso icone="camadas">
                Os pilares e as emoções já vão marcados no próximo registro.
              </LinhaDoAviso>
              <Botao
                rotulo="Continuar em novo registro"
                aoPressionar={aoContinuar}
              />
            </>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
