import { LIMITE_DE_CARACTERES } from '@livre-arbitrio/dominio';
import { Text, View, type ViewStyle } from 'react-native';
import { Botao } from '../../ui/botao';
import { formatarComPontoDeMilhar } from '../../ui/campo-de-texto';
import { Icone, type NomeDoIcone } from '../../ui/icone';
import { useTema } from '../../ui/tema';
import { espaco, familiaDeFonte, tamanhoDeTexto } from '../../ui/tokens';

const aviso: ViewStyle = { gap: espaco.p12 };

function LinhaDoAviso({ icone, texto }: { icone: NomeDoIcone; texto: string }) {
  const { cores } = useTema();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: espaco.p12,
      }}
    >
      <Icone nome={icone} cor={cores.texto} />
      <Text
        style={{
          flex: 1,
          color: cores.texto,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.texto.celular,
        }}
      >
        {texto}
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
          <LinhaDoAviso
            icone="lapis"
            texto={`${formatarComPontoDeMilhar(LIMITE_DE_CARACTERES)} / ${formatarComPontoDeMilhar(LIMITE_DE_CARACTERES)} caracteres`}
          />
          {aoContinuar ? (
            <>
              <LinhaDoAviso
                icone="camadas"
                texto="Os pilares e as emoções já vão marcados no próximo registro."
              />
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
