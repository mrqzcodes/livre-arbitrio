import { useState } from 'react';
import { Text, View } from 'react-native';
import { Aviso } from '../aviso';
import { Bateria } from '../bateria';
import { Botao } from '../botao';
import { DialogoDeConfirmacao } from '../dialogo-de-confirmacao';
import { Etiqueta } from '../etiqueta';
import { Icone, nomesDosIcones } from '../icone';
import { Painel } from '../painel';
import { useTema } from '../tema';
import { espaco, familiaDeFonte, tamanhoDeTexto } from '../tokens';
import { Linha, Secao, semAcao } from './base';

export function SecaoDeEtiqueta() {
  return (
    <Secao titulo="Etiqueta">
      <Etiqueta rotulo="Etiqueta de demonstração" />
      <Etiqueta rotulo="Etiqueta com ícone" icone="sol" />
    </Secao>
  );
}

export function SecaoDePainel() {
  const { cores } = useTema();
  return (
    <Secao titulo="Painel">
      <Painel titulo="Painel de demonstração">
        <Text
          style={{
            color: cores.texto,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.texto.celular,
          }}
        >
          Conteúdo de demonstração dentro do painel.
        </Text>
      </Painel>
    </Secao>
  );
}

export function SecaoDeAviso() {
  return (
    <Secao titulo="Aviso">
      <Aviso texto="O Livre Arbítrio não é terapia e não substitui um psicólogo." />
      <Aviso
        titulo="Aviso de demonstração"
        texto="Texto de demonstração do aviso."
        acao={
          <Botao
            rotulo="Ação de demonstração"
            variante="secundario"
            aoPressionar={semAcao}
          />
        }
      />
    </Secao>
  );
}

export function SecaoDeDialogo() {
  const [dialogo, definirDialogo] = useState(false);
  return (
    <Secao titulo="Diálogo de confirmação">
      <Botao
        rotulo="Abrir diálogo de demonstração"
        variante="apagar"
        aoPressionar={() => definirDialogo(true)}
      />
      <DialogoDeConfirmacao
        visivel={dialogo}
        titulo="Diálogo de demonstração"
        texto="Texto de demonstração do diálogo."
        rotuloDeConfirmar="Confirmar demonstração"
        rotuloDeCancelar="Cancelar demonstração"
        varianteDeConfirmar="apagar"
        aoConfirmar={() => definirDialogo(false)}
        aoCancelar={() => definirDialogo(false)}
      />
    </Secao>
  );
}

export function SecaoDeBateria() {
  return (
    <Secao titulo="Bateria">
      <Linha legenda="grande, onda contínua">
        <View style={{ flexDirection: 'row', gap: espaco.p32 }}>
          <Bateria tipo="leve" percentual={62} tamanho="grande" />
          <Bateria tipo="pesado" percentual={38} tamanho="grande" />
        </View>
      </Linha>
      <Linha legenda="médio, onda contínua">
        <View style={{ flexDirection: 'row', gap: espaco.p32 }}>
          <Bateria tipo="leve" percentual={85} tamanho="medio" />
          <Bateria tipo="pesado" percentual={15} tamanho="medio" />
        </View>
      </Linha>
      <Linha legenda="compacto, onda contínua">
        <View style={{ flexDirection: 'row', gap: espaco.p16 }}>
          <Bateria tipo="leve" percentual={62} tamanho="compacto" />
          <Bateria tipo="pesado" percentual={38} tamanho="compacto" />
        </View>
      </Linha>
      <Linha legenda="sem valor (percentual null), grande e compacto">
        <View style={{ flexDirection: 'row', gap: espaco.p32 }}>
          <Bateria tipo="leve" percentual={null} tamanho="grande" />
          <Bateria tipo="pesado" percentual={null} tamanho="grande" />
          <Bateria tipo="leve" percentual={null} tamanho="compacto" />
          <Bateria tipo="pesado" percentual={null} tamanho="compacto" />
        </View>
      </Linha>
      <Linha legenda="compacto, parada (emMovimento={false}, como na faixa do cabeçalho)">
        <View style={{ flexDirection: 'row', gap: espaco.p16 }}>
          <Bateria
            tipo="leve"
            percentual={62}
            tamanho="compacto"
            emMovimento={false}
          />
          <Bateria
            tipo="pesado"
            percentual={38}
            tamanho="compacto"
            emMovimento={false}
          />
        </View>
      </Linha>
    </Secao>
  );
}

export function SecaoDeIcones() {
  const { cores } = useTema();
  return (
    <Secao titulo="Ícones">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p16 }}>
        {nomesDosIcones.map((nome) => (
          <Linha key={nome} legenda={nome}>
            <Icone nome={nome} cor={cores.texto} tamanho={24} />
          </Linha>
        ))}
      </View>
    </Secao>
  );
}
