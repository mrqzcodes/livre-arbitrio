import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { percentuaisExibidos } from '@livre-arbitrio/dominio';
import type { RegistroCompleto } from '../../dados/repositorio';
import { AvisoDeApoio, deveMostrarAvisoDeApoio } from '../../ui/aviso-de-apoio';
import { Botao } from '../../ui/botao';
import {
  diaPorExtenso,
  Linha,
  rotuloDaEmocao,
  rotuloDaParte,
  textoSemAnotacao,
} from './tela-revisar-registro';
import { BarraQueSeAbre } from './movimento-do-guardado';
import { iconeDoPilar } from '../../ui/seletor-de-pilar-e-parte';
import { useTema } from '../../ui/tema';
import {
  campoDeTexto,
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from '../../ui/tokens';

type Props = {
  registro: RegistroCompleto;
  aoVoltarAoDiario: () => void;
  // Peça depois do peso e antes de "Voltar ao diário" (a escolha do retorno).
  children?: ReactNode;
};

const alturaDaBarra = 12;

// Registro guardado (guia p. 15): confirma que o registro foi gravado no
// aparelho, mostra o que foi guardado, o peso deste registro e, quando é
// escolha, a data do retorno. O peso e a data vêm do repositório; a tela só
// mostra. Na 1a não há descrição pela IA, então não há a seção "Descrição".
export function TelaRegistroGuardado({
  registro,
  aoVoltarAoDiario,
  children,
}: Props) {
  const { cores } = useTema();
  const { registro: linhaDoRegistro, pilares, emocoes } = registro;
  const peso = percentuaisExibidos(linhaDoRegistro.peso_final ?? null);
  const temTexto = (linhaDoRegistro.texto ?? '').trim().length > 0;
  return (
    <View
      style={{
        width: '100%',
        maxWidth: 640,
        paddingHorizontal: espaco.p16,
        paddingBottom: espaco.p24,
        gap: espaco.p16,
      }}
    >
      <Text
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.tituloDeSecao.celular,
        }}
      >
        Salvo neste aparelho
      </Text>

      <View
        style={{
          minHeight: 2 * campoDeTexto.alturaMinima,
          padding: espaco.p12,
          borderRadius: raio.media,
          borderWidth: campoDeTexto.borda,
          borderColor: cores.bordaDoCampo,
          backgroundColor: cores.fundoDoCampo,
        }}
      >
        <Text
          style={{
            color: temTexto ? cores.texto : cores.textoDeApoio,
            fontFamily: temTexto
              ? familiaDeFonte.serifada
              : familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.texto.celular,
          }}
        >
          {temTexto ? (linhaDoRegistro.texto ?? '') : textoSemAnotacao}
        </Text>
      </View>

      {deveMostrarAvisoDeApoio(linhaDoRegistro) ? <AvisoDeApoio /> : null}

      <View style={{ gap: espaco.p8 }}>
        {pilares.map(({ pilar, parte }) => (
          <Linha
            key={`${pilar}/${parte}`}
            icone={iconeDoPilar[pilar] ?? 'pilares'}
            texto={rotuloDaParte(pilar, parte)}
          />
        ))}
        {emocoes.map(({ emocao, intensidade }) => (
          <Linha
            key={emocao}
            icone="lotus"
            texto={rotuloDaEmocao(emocao, intensidade ?? undefined)}
          />
        ))}
      </View>

      {peso ? (
        <View style={{ gap: espaco.p8 }}>
          <Text
            role="heading"
            aria-level={2}
            style={{
              color: cores.texto,
              fontFamily: familiaDeFonte.serifada,
              fontSize: tamanhoDeTexto.texto.celular,
              fontWeight: '700',
            }}
          >
            Peso deste registro
          </Text>
          {/* A barra é só desenho: o peso está nos dois textos abaixo, já no valor
              final. */}
          <BarraQueSeAbre>
            <View
              style={{
                flexDirection: 'row',
                height: alturaDaBarra,
                borderRadius: raio.pilula,
                overflow: 'hidden',
              }}
            >
              <View
                style={{ flex: peso.leve, backgroundColor: cores.liquidoLeve }}
              />
              <View
                style={{
                  flex: peso.pesado,
                  backgroundColor: cores.liquidoPesado,
                }}
              />
            </View>
          </BarraQueSeAbre>
          <View
            style={{ flexDirection: 'row', justifyContent: 'space-between' }}
          >
            <Text
              style={{
                color: cores.texto,
                fontFamily: familiaDeFonte.semSerifa,
                fontSize: tamanhoDeTexto.texto.celular,
              }}
            >
              {`Leve ${peso.leve}%`}
            </Text>
            <Text
              style={{
                color: cores.texto,
                fontFamily: familiaDeFonte.semSerifa,
                fontSize: tamanhoDeTexto.texto.celular,
              }}
            >
              {`Pesado ${peso.pesado}%`}
            </Text>
          </View>
        </View>
      ) : null}

      {linhaDoRegistro.data_retorno ? (
        <Linha
          icone="calendario"
          texto={`Retorno em ${diaPorExtenso(linhaDoRegistro.data_retorno)}`}
        />
      ) : null}

      {children}

      <Botao rotulo="Voltar ao diário" aoPressionar={aoVoltarAoDiario} />
    </View>
  );
}
