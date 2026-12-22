import { useState, type ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Botao, BotaoDeIcone } from '../../ui/botao';
import { estiloDeFoco, useInteracao } from '../../ui/interacao';
import { useLarguraDaJanela } from '../../ui/largura-da-janela';
import { useTema } from '../../ui/tema';
import {
  anelDeFoco,
  espaco,
  familiaDeFonte,
  registroEmPassos,
} from '../../ui/tokens';

export const passos = ['Escrever', 'Marcar', 'Revisar'];

const { cabecalho, corpo, larguraDaColuna, margem, rodape } = registroEmPassos;

// Topo da folha (redesenho, F1): X ou seta, os três passos com o atual em
// negrito e, com rascunho, Descartar. Depois de guardar, só o X.
export function CabecalhoDosPassos({
  atual,
  aoFechar,
  aoVoltar,
  aoDescartar,
}: {
  // Índice em `passos`; -1 depois de guardar.
  atual: number;
  aoFechar: () => void;
  aoVoltar: () => void;
  aoDescartar?: () => void;
}) {
  const { cores } = useTema();
  const comVoltar = atual > 0;
  const entrePassos =
    useLarguraDaJanela() < cabecalho.larguraEstreita
      ? cabecalho.entrePassosEstreito
      : cabecalho.entrePassos;
  return (
    <View
      style={{
        width: '100%',
        maxWidth: larguraDaColuna,
        minHeight: cabecalho.altura,
        flexDirection: 'row',
        alignItems: 'center',
        gap: cabecalho.entreItens,
        paddingHorizontal: margem,
      }}
    >
      <View style={{ marginHorizontal: -cabecalho.recuoDoIcone }}>
        <BotaoDeIcone
          icone={comVoltar ? 'setaParaEsquerda' : 'fechar'}
          nome={comVoltar ? 'Voltar' : 'Fechar'}
          variante="texto"
          aoPressionar={comVoltar ? aoVoltar : aoFechar}
        />
      </View>
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: entrePassos,
        }}
      >
        {atual < 0
          ? null
          : passos.map((passo, indice) => {
              const marcado = indice === atual;
              return (
                <View
                  key={passo}
                  style={{ flexDirection: 'row', gap: entrePassos }}
                >
                  {indice > 0 ? (
                    <Text
                      aria-hidden
                      style={{
                        color: cores.textoDeApoio,
                        fontFamily: familiaDeFonte.semSerifa,
                        fontSize: cabecalho.passo,
                      }}
                    >
                      ·
                    </Text>
                  ) : null}
                  <Text
                    {...(marcado ? ({ 'aria-current': 'step' } as object) : {})}
                    style={{
                      color: marcado ? cores.texto : cores.textoDeApoio,
                      fontFamily: familiaDeFonte.semSerifa,
                      fontSize: cabecalho.passo,
                      fontWeight: marcado ? '700' : '400',
                    }}
                  >
                    {passo}
                  </Text>
                </View>
              );
            })}
      </View>
      {aoDescartar ? (
        // O respiro do botão passa da margem, para o texto acabar nela.
        <View style={{ marginRight: -espaco.p4 }}>
          <Botao
            rotulo="Descartar"
            variante="texto"
            tamanho="compacto"
            aoPressionar={aoDescartar}
          />
        </View>
      ) : (
        // A largura do ícone, para os passos ficarem no centro.
        <View style={{ width: cabecalho.icone }} />
      )}
    </View>
  );
}

// Um passo: o conteúdo rola e o botão que segue fica embaixo, sempre à vista.
export function Passo({
  children,
  peDoPasso,
  entreItens = corpo.entreItens,
  semControles = false,
}: {
  children: ReactNode;
  peDoPasso: ReactNode;
  entreItens?: number;
  // Nada no conteúdo recebe o Tab (a revisão): com o texto maior que a tela, a
  // própria área que rola entra na ordem do Tab, para as setas a rolarem.
  semControles?: boolean;
}) {
  const { cores } = useTema();
  const { focado, eventos } = useInteracao();
  const [altura, definirAltura] = useState(0);
  const [alturaDoConteudo, definirAlturaDoConteudo] = useState(0);
  const rolaPeloTeclado = semControles && alturaDoConteudo > altura + 1;
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        onLayout={(evento) => definirAltura(evento.nativeEvent.layout.height)}
        onContentSizeChange={(_largura, alturaNova) =>
          definirAlturaDoConteudo(alturaNova)
        }
        {...(rolaPeloTeclado
          ? ({
              tabIndex: 0,
              onFocus: eventos.onFocus,
              onBlur: eventos.onBlur,
            } as object)
          : {})}
        style={[
          { flex: 1 },
          estiloDeFoco(cores, focado),
          focado && { outlineOffset: -anelDeFoco.espessura },
        ]}
        contentContainerStyle={{
          flexGrow: 1,
          width: '100%',
          maxWidth: larguraDaColuna,
          gap: entreItens,
          paddingTop: corpo.respiroDeCima,
          paddingHorizontal: margem,
          paddingBottom: corpo.respiroDeBaixo,
        }}
      >
        {children}
      </ScrollView>
      <View
        style={{
          width: '100%',
          maxWidth: larguraDaColuna,
          gap: rodape.entreItens,
          paddingTop: rodape.respiroDeCima,
          paddingHorizontal: margem,
          paddingBottom: rodape.respiroDeBaixo,
        }}
      >
        {peDoPasso}
      </View>
    </View>
  );
}
