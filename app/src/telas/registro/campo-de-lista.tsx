import type { ComponentRef, ReactNode, RefObject } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icone } from '../../ui/icone';
import { estiloDeFoco, useInteracao } from '../../ui/interacao';
import { useTema } from '../../ui/tema';
import {
  campoDeTexto,
  espaco,
  estadoDeInteracao,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from '../../ui/tokens';

type PropsDoCampoDeLista = {
  rotulo: string;
  vazio: string;
  erro: boolean;
  idDoErro: string;
  aoAbrir: () => void;
  botaoRef: RefObject<ComponentRef<typeof View> | null>;
  children?: ReactNode;
};

// Campo que abre uma lista (D-02): painel com o rótulo, o que já foi marcado
// (ou "Escolher ...", em cor de apoio) e a seta. Com erro, borda de 1,5 px.
export function CampoDeLista({
  rotulo,
  vazio,
  erro,
  idDoErro,
  aoAbrir,
  botaoRef,
  children,
}: PropsDoCampoDeLista) {
  const { cores } = useTema();
  const { focado, pressionado, sobre, eventos } = useInteracao();
  return (
    <Pressable
      ref={botaoRef}
      role="button"
      {...({
        'aria-haspopup': 'dialog',
        ...(erro ? { 'aria-describedby': idDoErro } : {}),
      } as object)}
      onPress={aoAbrir}
      {...eventos}
      style={[
        {
          minHeight: campoDeTexto.alturaMinima,
          flexDirection: 'row',
          alignItems: 'center',
          gap: espaco.p12,
          padding: espaco.p12 - 1.5,
          borderRadius: raio.media,
          borderWidth: 1.5,
          borderColor: erro ? cores.erro : sobre ? cores.texto : 'transparent',
          backgroundColor: cores.painel,
          opacity: pressionado ? estadoDeInteracao.opacidadePressionado : 1,
        },
        estiloDeFoco(cores, focado),
      ]}
    >
      <View style={{ flex: 1, gap: espaco.p4 }}>
        <Text
          style={{
            color: cores.texto,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.textoAuxiliar.celular,
          }}
        >
          {rotulo}
        </Text>
        {children ?? (
          <Text
            style={{
              color: cores.textoDeApoio,
              fontFamily: familiaDeFonte.semSerifa,
              fontSize: tamanhoDeTexto.texto.celular,
            }}
          >
            {vazio}
          </Text>
        )}
      </View>
      <Icone nome="setaParaDireita" cor={cores.texto} tamanho={20} />
    </Pressable>
  );
}
