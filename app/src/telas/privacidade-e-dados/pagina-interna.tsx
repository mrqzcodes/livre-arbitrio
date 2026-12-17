import { useRouter, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Icone } from '../../ui/icone';
import { aoTeclarEnter, estiloDeFoco, useInteracao } from '../../ui/interacao';
import { useNoCliente } from '../../ui/layout';
import { useTema } from '../../ui/tema';
import { TituloDaArea } from '../../ui/titulo-da-area';
import {
  alvoMinimo,
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from '../../ui/tokens';
import { rotasDePrivacidade } from './rotas';
import { textos } from './textos';

const useEstilos = criarEstilosDoTema(() =>
  StyleSheet.create({
    pagina: { width: '100%', maxWidth: 640 },
    conteudo: {
      paddingHorizontal: espaco.p16,
      paddingBottom: espaco.p24,
      gap: espaco.p16,
    },
    voltar: { paddingHorizontal: espaco.p16 },
  }),
);

function LinkDeVoltar() {
  const { cores } = useTema();
  const roteador = useRouter();
  const { focado, eventos } = useInteracao();
  // Como o voltar do navegador; sem histórico (página aberta direto), vai à área.
  const voltar = () =>
    roteador.canGoBack()
      ? roteador.back()
      : roteador.replace(rotasDePrivacidade.area as Href);
  return (
    <Pressable
      role="link"
      accessibilityLabel={textos.voltar}
      onPress={voltar}
      {...aoTeclarEnter(voltar)}
      {...eventos}
      style={[
        {
          alignSelf: 'flex-start',
          minHeight: alvoMinimo,
          minWidth: alvoMinimo,
          flexDirection: 'row',
          alignItems: 'center',
          gap: espaco.p8,
          paddingHorizontal: espaco.p4,
          borderRadius: raio.media,
        },
        estiloDeFoco(cores, focado),
      ]}
    >
      <Icone nome="setaParaEsquerda" cor={cores.acaoSecundaria} />
      <Text
        style={{
          color: cores.acaoSecundaria,
          fontFamily: familiaDeFonte.serifada,
          fontSize: tamanhoDeTexto.texto.celular,
          textDecorationLine: 'underline',
        }}
      >
        {textos.voltar}
      </Text>
    </Pressable>
  );
}

type Props = {
  titulo: string;
  // Muda para levar o foco ao título de novo (ver TituloDaArea).
  refocar?: unknown;
  children?: ReactNode;
};

// Esqueleto das páginas de dentro de Privacidade e dados (D-06): link de
// voltar, título (com o foco ao abrir) e o conteúdo da tarefa. PD-02 a PD-05
// só preenchem `children`.
export function PaginaInterna({ titulo, refocar, children }: Props) {
  const noCliente = useNoCliente();
  const estilos = useEstilos();
  // Só no cliente (ver tela-privacidade-e-dados.tsx).
  if (!noCliente) return null;
  return (
    <View style={estilos.pagina}>
      <View style={estilos.voltar}>
        <LinkDeVoltar />
      </View>
      <TituloDaArea titulo={titulo} focar refocar={refocar} />
      <View style={estilos.conteudo}>{children}</View>
    </View>
  );
}
