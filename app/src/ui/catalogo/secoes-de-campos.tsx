import { useState } from 'react';
import { View } from 'react-native';
import { CampoDeTexto } from '../campo-de-texto';
import { Interruptor } from '../interruptor';
import { Pilula, SelecaoSegmentada } from '../selecao';
import { espaco } from '../tokens';
import { Linha, Secao, semAcao } from './base';

export function SecaoDeCampoDeTexto() {
  const [texto, definirTexto] = useState('Texto de demonstração');
  return (
    <Secao titulo="Campo de texto">
      <CampoDeTexto
        rotulo="Campo de demonstração"
        valor={texto}
        aoMudar={definirTexto}
        ajuda="Texto de ajuda de demonstração"
        comLimite
      />
      <CampoDeTexto
        rotulo="Campo de várias linhas"
        valor={texto}
        aoMudar={definirTexto}
        ajuda="Texto de ajuda de demonstração"
        comLimite
        linhas={3}
      />
      <CampoDeTexto
        rotulo="Campo com texto serifado"
        valor={texto}
        aoMudar={definirTexto}
        familiaDoTexto="serifada"
        ajuda="Texto de ajuda de demonstração"
        comLimite
        linhas={3}
      />
      <CampoDeTexto
        rotulo="Campo com erro"
        valor=""
        aoMudar={semAcao}
        erro="Mensagem de erro de demonstração."
      />
      <CampoDeTexto
        rotulo="Campo com foco"
        valor=""
        aoMudar={semAcao}
        demonstracao="foco"
      />
      <CampoDeTexto
        rotulo="Campo desabilitado"
        valor="Texto fixo"
        aoMudar={semAcao}
        desabilitado
      />
    </Secao>
  );
}

export function SecaoDeSelecaoSegmentada() {
  const [periodo, definirPeriodo] = useState('b');
  const opcoes = [
    { valor: 'a', rotulo: 'Opção A' },
    { valor: 'b', rotulo: 'Opção B' },
    { valor: 'c', rotulo: 'Opção C', desabilitada: true },
  ];
  return (
    <Secao titulo="Seleção segmentada">
      <SelecaoSegmentada
        nome="Seleção de demonstração"
        opcoes={opcoes}
        valor={periodo}
        aoMudar={definirPeriodo}
      />
      <Linha legenda="foco e pressionado">
        <SelecaoSegmentada
          nome="Seleção com estados forçados"
          opcoes={[
            { valor: 'a', rotulo: 'Com foco', demonstracao: 'foco' },
            {
              valor: 'b',
              rotulo: 'Pressionada',
              demonstracao: 'pressionado',
            },
          ]}
          valor="a"
          aoMudar={semAcao}
        />
      </Linha>
    </Secao>
  );
}

export function SecaoDePilulas() {
  const [marcada, definirMarcada] = useState(true);
  const [desmarcada, definirDesmarcada] = useState(false);
  return (
    <Secao titulo="Pílulas">
      <View
        role="group"
        aria-label="Pílulas de demonstração"
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p8 }}
      >
        <Pilula
          rotulo="Marcada"
          selecionada={marcada}
          aoAlternar={definirMarcada}
        />
        <Pilula
          rotulo="Desmarcada"
          selecionada={desmarcada}
          aoAlternar={definirDesmarcada}
        />
        <Pilula
          rotulo="Com foco"
          selecionada={false}
          aoAlternar={semAcao}
          demonstracao="foco"
        />
        <Pilula
          rotulo="Marcada com foco"
          selecionada
          aoAlternar={semAcao}
          demonstracao="foco"
        />
        <Pilula
          rotulo="Pressionada"
          selecionada={false}
          aoAlternar={semAcao}
          demonstracao="pressionado"
        />
        <Pilula
          rotulo="Desabilitada"
          selecionada={false}
          aoAlternar={semAcao}
          desabilitada
        />
      </View>
    </Secao>
  );
}

export function SecaoDeInterruptor() {
  const [ligado, definirLigado] = useState(true);
  const [desligado, definirDesligado] = useState(false);
  return (
    <Secao titulo="Interruptor">
      <Interruptor
        rotulo="Interruptor ligado"
        ligado={ligado}
        aoAlternar={definirLigado}
      />
      <Interruptor
        rotulo="Interruptor ligado com foco"
        ligado
        aoAlternar={semAcao}
        demonstracao="foco"
      />
      <Interruptor
        rotulo="Interruptor desligado"
        ligado={desligado}
        aoAlternar={definirDesligado}
      />
      <Interruptor
        rotulo="Interruptor com foco"
        ligado={false}
        aoAlternar={semAcao}
        demonstracao="foco"
      />
      <Interruptor
        rotulo="Interruptor pressionado"
        ligado={false}
        aoAlternar={semAcao}
        demonstracao="pressionado"
      />
      <Interruptor
        rotulo="Interruptor desabilitado"
        ligado
        aoAlternar={semAcao}
        desabilitado
      />
    </Secao>
  );
}
