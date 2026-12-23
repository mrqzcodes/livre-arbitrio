import { useState } from 'react';
import { Text } from 'react-native';
import { Painel } from '../painel';
import {
  IntensidadeDasEmocoes,
  SeletorDeEmocoes,
  selecaoDeEmocoesValida,
  type EmocaoMarcada,
} from '../seletor-de-emocoes';
import {
  SeletorDePilarEParte,
  selecaoDePilarValida,
  type ParteMarcada,
} from '../seletor-de-pilar-e-parte';
import { useTema } from '../tema';
import { familiaDeFonte, tamanhoDeTexto } from '../tokens';
import { Secao } from './base';

export function SecaoDeSeletorDePilarEParte() {
  const [partes, definirPartes] = useState<ParteMarcada[]>([]);
  const { cores } = useTema();
  return (
    <Secao titulo="Seletor de pilar e parte">
      {/* Sem o Painel: o das partes tem a mesma cor e sumiria nele. */}
      <SeletorDePilarEParte valor={partes} aoMudar={definirPartes} />
      <Text
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.textoAuxiliar.celular,
        }}
      >
        {selecaoDePilarValida(partes) ? 'Válida' : 'Inválida'}
      </Text>
    </Secao>
  );
}

export function SecaoDeSeletorDeEmocoes() {
  const [emocoes, definirEmocoes] = useState<EmocaoMarcada[]>([]);
  const { cores } = useTema();
  return (
    <Secao titulo="Seletor de emoções e intensidade">
      <Painel>
        <SeletorDeEmocoes valor={emocoes} aoMudar={definirEmocoes} />
        <IntensidadeDasEmocoes valor={emocoes} aoMudar={definirEmocoes} />
        <Text
          style={{
            color: cores.texto,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.textoAuxiliar.celular,
          }}
        >
          {selecaoDeEmocoesValida(emocoes) ? 'Válida' : 'Inválida'}
        </Text>
      </Painel>
    </Secao>
  );
}
