import { Text, View } from 'react-native';
import { OndaDaBateria } from './onda-da-bateria';
import { useTema } from './tema';
import {
  espaco,
  familiaDeFonte,
  movimentoDaBateria,
  raio,
  reflexoDaBateria,
  tamanhoDaBateria,
  tamanhoDeTexto,
} from './tokens';

export type TipoDeBateria = 'leve' | 'pesado';
export type TamanhoDaBateria = keyof typeof tamanhoDaBateria;

type Props = {
  tipo: TipoDeBateria;
  // De 0 a 100. A conta (Leve inteiro, Pesado = 100 - Leve) vem do domínio.
  // null = sem valor (sem registros, R-04): bateria vazia, sem líquido nem
  // onda, com um traço no lugar do percentual (D-08).
  percentual: number | null;
  tamanho: TamanhoDaBateria;
  // A onda se move por padrão. false só pausa a animação (a faixa do
  // cabeçalho, F0-08, passa false); "reduzir movimento" é tratado no CSS.
  emMovimento?: boolean;
};

const nomes: Record<TipoDeBateria, string> = {
  leve: 'Leve',
  pesado: 'Pesado',
};

const tamanhoDoRotulo = {
  grande: tamanhoDeTexto.tituloDeSecao.celular,
  medio: tamanhoDeTexto.texto.celular,
  // 16 px, a medida da prancha D-01 (maiúscula de 10,5 px).
  compacto: tamanhoDeTexto.texto.celular,
} as const;

const ciclos: Record<TipoDeBateria, number> = {
  leve: movimentoDaBateria.cicloLeve,
  pesado: movimentoDaBateria.cicloPesado,
};

export function Bateria({
  tipo,
  percentual,
  tamanho,
  emMovimento = true,
}: Props) {
  const { cores } = useTema();
  const medidas = tamanhoDaBateria[tamanho];
  const compacto = tamanho === 'compacto';
  const { largura, altura, contorno } = medidas;
  const semValor = percentual === null;
  const reflexo = semValor ? reflexoDaBateria[tamanho] : null;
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

  return (
    <View
      accessible
      role="img"
      aria-label={nomeAcessivel}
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
          style={{
            width: medidas.terminal,
            height: contorno * 2 + 2,
            borderWidth: contorno,
            borderBottomWidth: 0,
            borderColor: cores.contornoDaBateria,
            borderTopLeftRadius: raio.media / 2,
            borderTopRightRadius: raio.media / 2,
            backgroundColor: cores.interiorDaBateria,
          }}
        />
        <View
          style={{
            width: largura,
            height: altura,
            borderWidth: contorno,
            borderColor: cores.contornoDaBateria,
            borderRadius: compacto ? raio.media / 2 : raio.media,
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
          {nivel > 0 && (
            <OndaDaBateria
              nivel={nivel}
              cor={cor}
              crista={crista}
              ciclo={ciclos[tipo]}
              altura={movimentoDaBateria.alturaDaOnda[tamanho]}
              emMovimento={emMovimento}
            />
          )}
        </View>
      </View>
      <Text
        aria-hidden
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.serifada,
          fontSize: tamanhoDoRotulo[tamanho],
          fontWeight: '600',
          flexShrink: compacto ? 1 : 0,
        }}
      >
        {rotulo}
      </Text>
    </View>
  );
}
