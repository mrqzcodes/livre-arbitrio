import { CATALOGO } from '@livre-arbitrio/dominio';
import { Text, View } from 'react-native';
import { Etiqueta } from '../../ui/etiqueta';
import { Icone } from '../../ui/icone';
import type { EmocaoMarcada } from '../../ui/seletor-de-emocoes';
import {
  iconeDoPilar,
  type ParteMarcada,
} from '../../ui/seletor-de-pilar-e-parte';
import { useTema } from '../../ui/tema';
import { espaco, familiaDeFonte, tamanhoDeTexto } from '../../ui/tokens';

const maiuscula = (texto: string) =>
  texto.charAt(0).toUpperCase() + texto.slice(1);

export function PartesMarcadas({ valor }: { valor: readonly ParteMarcada[] }) {
  const { cores } = useTema();
  return (
    <View style={{ gap: espaco.p8 }}>
      {valor.map(({ pilar, parte }) => {
        const pilarDoCatalogo = CATALOGO.pilares.find(
          (pilarNoCatalogo) => pilarNoCatalogo.codigo === pilar,
        );
        const parteDoCatalogo = pilarDoCatalogo?.partes.find(
          (parteNoCatalogo) => parteNoCatalogo.codigo === parte,
        );
        return (
          <View
            key={`${pilar}/${parte}`}
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: espaco.p12,
            }}
          >
            <Icone
              nome={iconeDoPilar[pilar] ?? 'pilares'}
              cor={cores.texto}
              tamanho={20}
            />
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: cores.texto,
                  fontFamily: familiaDeFonte.semSerifa,
                  fontSize: tamanhoDeTexto.texto.celular,
                  fontWeight: '700',
                }}
              >
                {`${pilarDoCatalogo?.nome ?? pilar} · ${parteDoCatalogo?.nome ?? parte}`}
              </Text>
              <Text
                style={{
                  color: cores.textoDeApoio,
                  fontFamily: familiaDeFonte.semSerifa,
                  fontSize: tamanhoDeTexto.textoAuxiliar.celular,
                }}
              >
                {parteDoCatalogo?.ajuda ?? ''}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function EmocoesMarcadas({
  valor,
}: {
  valor: readonly EmocaoMarcada[];
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p8 }}>
      {valor.map(({ emocao }) => {
        const nome = CATALOGO.emocoes.find(
          (emocaoDoCatalogo) => emocaoDoCatalogo.codigo === emocao,
        )?.nome;
        return <Etiqueta key={emocao} rotulo={maiuscula(nome ?? emocao)} />;
      })}
    </View>
  );
}
