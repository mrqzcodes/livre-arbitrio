import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { OndaDaBateria } from './onda-da-bateria';
import { useTema } from './tema';
import {
  espaco,
  familiaDeFonte,
  movimentoDaBateria,
  raio,
  reflexoDaBateria,
  tamanhoDaBateria,
  tamanhoDoRotulo,
} from './tokens';

export type TipoDeBateria = 'leve' | 'pesado';
export type TamanhoDaBateria = keyof typeof tamanhoDaBateria;

type Props = {
  tipo: TipoDeBateria;
  // De 0 a 100. A conta (Leve inteiro, Pesado = 100 - Leve) vem do domínio.
  // null = sem valor (sem registros, R-04): bateria vazia, com um traço no lugar
  // do percentual (D-08), sem líquido nem onda. Com `enchimento`, o líquido que
  // havia ainda desce até sumir.
  percentual: number | null;
  tamanho: TamanhoDaBateria;
  // A onda se move por padrão. false só pausa a animação (a faixa do
  // cabeçalho, F0-08, passa false); "reduzir movimento" é tratado no CSS.
  emMovimento?: boolean;
  // Só o desenho, sem rótulo, sem nome e fora da árvore de acessibilidade
  // (ilustração das boas-vindas, D-07). O percentual é um nível fixo.
  ilustracao?: boolean;
  // Nível desenhado agora, de 0 (vazia) a 100 (cheia), enquanto ele anda até o
  // percentual com o número que conta. Só nos tamanhos com faixa de interior.
  enchimento?: SharedValue<number>;
};

const nomes: Record<TipoDeBateria, string> = {
  leve: 'Leve',
  pesado: 'Pesado',
};

const ciclos: Record<TipoDeBateria, number> = {
  leve: movimentoDaBateria.cicloLeve,
  pesado: movimentoDaBateria.cicloPesado,
};

// O líquido de uma bateria cheia desce até o nível: subindo ou baixando, não sobra
// vão embaixo. Perto do zero a onda some com ele.
function Enchendo({
  enchimento,
  children,
}: {
  enchimento: SharedValue<number>;
  children: ReactNode;
}) {
  const estilo = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, enchimento.value)),
    transform: [{ translateY: `${100 - enchimento.value}%` }],
  }));
  return (
    <Animated.View
      testID="enchimento"
      style={[{ width: '100%', height: '100%' }, estilo]}
    >
      {children}
    </Animated.View>
  );
}

export function Bateria({
  tipo,
  percentual,
  tamanho,
  emMovimento = true,
  ilustracao = false,
  enchimento,
}: Props) {
  const { cores } = useTema();
  const medidas = tamanhoDaBateria[tamanho];
  const compacto = tamanho === 'compacto';
  const { largura, altura, contorno } = medidas;
  const semValor = percentual === null;
  // Com faixa de interior (médio, topo e grande) o líquido fica recuado do
  // contorno e o reflexo aparece também com valor (decisão 16). O compacto
  // segue como no #148: líquido sobre o interior todo, reflexo só sem valor.
  const recuado = medidas.faixa > 0;
  const reflexo = semValor || recuado ? reflexoDaBateria[tamanho] : null;
  const alturaDaOnda = movimentoDaBateria.alturaDaOnda[tamanho];
  const nivel = semValor
    ? 0
    : Math.min(100, Math.max(0, Math.round(percentual)));
  const cor = tipo === 'leve' ? cores.liquidoLeve : cores.liquidoPesado;
  const crista = tipo === 'leve' ? cores.cristaLeve : cores.cristaPesado;
  const rotulo = semValor
    ? `${nomes[tipo]} \u2014`
    : `${nomes[tipo]} ${nivel}%`;
  // O traço é só visual: o leitor de tela lê "Leve: sem registros".
  const nomeAcessivel = semValor ? `${nomes[tipo]}: sem registros` : rotulo;

  const liquido = (
    <OndaDaBateria
      nivel={enchimento ? 100 : nivel}
      cor={cor}
      crista={crista}
      ciclo={ciclos[tipo]}
      altura={alturaDaOnda}
      topo={recuado ? -alturaDaOnda / 2 : 1 - alturaDaOnda}
      emMovimento={emMovimento}
    />
  );

  return (
    <View
      {...(ilustracao
        ? { 'aria-hidden': true }
        : {
            accessible: true,
            role: 'img' as const,
            'aria-label': nomeAcessivel,
          })}
      style={{
        flexDirection: compacto ? 'row' : 'column',
        alignItems: 'center',
        gap: compacto ? espaco.p8 : espaco.p12,
        // Faixa compacta em tela estreita ou com zoom: o rótulo quebra de
        // linha em vez de cortar.
        flexShrink: compacto ? 1 : 0,
      }}
    >
      <View style={{ alignItems: 'center' }} aria-hidden>
        <View
          testID="terminal"
          style={{
            width: medidas.terminal,
            height: medidas.terminalAltura,
            borderWidth: contorno,
            borderBottomWidth: 0,
            borderColor: cores.contornoDaBateria,
            borderTopLeftRadius: raio.media / 2,
            borderTopRightRadius: raio.media / 2,
            backgroundColor: cores.interiorDaBateria,
          }}
        />
        <View
          testID="corpo"
          style={{
            width: largura,
            height: altura,
            borderWidth: contorno,
            borderColor: cores.contornoDaBateria,
            borderRadius: medidas.raio,
            backgroundColor: cores.interiorDaBateria,
            overflow: 'hidden',
          }}
        >
          {reflexo && (
            <View
              testID="reflexo"
              aria-hidden
              style={{
                position: 'absolute',
                left: reflexo.esquerda,
                top: reflexo.topo,
                width: reflexo.largura,
                height: reflexo.altura,
                borderRadius: reflexo.largura,
                backgroundColor: cores.reflexoDaBateria,
              }}
            />
          )}
          {(nivel > 0 || enchimento) && recuado && (
            // Recorte: do contorno até a faixa dos lados e de baixo, com as
            // quinas de baixo arredondadas. A base do percentual começa
            // folgaDoTopo abaixo do contorno, para a crista caber.
            <View
              testID="recorte-do-liquido"
              style={{
                position: 'absolute',
                top: 0,
                left: medidas.faixa,
                right: medidas.faixa,
                bottom: medidas.faixa,
                borderBottomLeftRadius: medidas.raioDoLiquido,
                borderBottomRightRadius: medidas.raioDoLiquido,
                overflow: 'hidden',
              }}
            >
              <View
                testID="base-do-liquido"
                style={{
                  position: 'absolute',
                  top: medidas.folgaDoTopo,
                  left: 0,
                  right: 0,
                  bottom: 0,
                }}
              >
                {enchimento ? (
                  <Enchendo enchimento={enchimento}>{liquido}</Enchendo>
                ) : (
                  liquido
                )}
              </View>
            </View>
          )}
          {nivel > 0 && !recuado && liquido}
        </View>
      </View>
      {ilustracao ? null : (
        <Text
          aria-hidden
          style={{
            color: cores.texto,
            // Na faixa do cabeçalho o número é pequeno: fonte da interface (V4).
            fontFamily: compacto
              ? familiaDeFonte.semSerifa
              : familiaDeFonte.serifada,
            fontSize: tamanhoDoRotulo[tamanho],
            fontWeight: '600',
            flexShrink: compacto ? 1 : 0,
          }}
        >
          {rotulo}
        </Text>
      )}
    </View>
  );
}
