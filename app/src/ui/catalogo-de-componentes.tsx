import { useState, type ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Aviso } from './aviso';
import { Bateria } from './bateria';
import { Botao, BotaoDeIcone } from './botao';
import { CampoDeTexto } from './campo-de-texto';
import { DialogoDeConfirmacao } from './dialogo-de-confirmacao';
import { Etiqueta } from './etiqueta';
import { Icone, nomesDosIcones } from './icone';
import { Interruptor } from './interruptor';
import { Painel } from './painel';
import { Pilula, SelecaoSegmentada } from './selecao';
import {
  IntensidadeDasEmocoes,
  SeletorDeEmocoes,
  selecaoDeEmocoesValida,
  type EmocaoMarcada,
} from './seletor-de-emocoes';
import {
  SeletorDePilarEParte,
  selecaoDePilarValida,
  type ParteMarcada,
} from './seletor-de-pilar-e-parte';
import { TemaFixo, useTema } from './tema';
import {
  espaco,
  familiaDeFonte,
  tamanhoDeTexto,
  type NomeDoTema,
} from './tokens';

// Catálogo de desenvolvimento: todos os textos abaixo são de demonstração.
const nomesDosTemas: NomeDoTema[] = ['claro', 'escuro'];

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  const { cores } = useTema();
  return (
    <View style={{ gap: espaco.p12 }}>
      <Text
        role="heading"
        aria-level={2}
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.serifada,
          fontSize: tamanhoDeTexto.tituloDeSecao.celular,
        }}
      >
        {titulo}
      </Text>
      {children}
    </View>
  );
}

function Linha({
  legenda,
  children,
}: {
  legenda: string;
  children: ReactNode;
}) {
  const { cores } = useTema();
  return (
    <View style={{ gap: espaco.p4, alignItems: 'flex-start' }}>
      <Text
        style={{
          color: cores.textoDeApoio,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.textoAuxiliar.celular,
        }}
      >
        {legenda}
      </Text>
      {children}
    </View>
  );
}

const semAcao = () => {};

function Componentes() {
  const [texto, definirTexto] = useState('Texto de demonstração');
  const [periodo, definirPeriodo] = useState('b');
  const [marcada, definirMarcada] = useState(true);
  const [desmarcada, definirDesmarcada] = useState(false);
  const [ligado, definirLigado] = useState(true);
  const [desligado, definirDesligado] = useState(false);
  const [dialogo, definirDialogo] = useState(false);
  const [partes, definirPartes] = useState<ParteMarcada[]>([]);
  const [emocoes, definirEmocoes] = useState<EmocaoMarcada[]>([]);
  const { cores } = useTema();
  const opcoes = [
    { valor: 'a', rotulo: 'Opção A' },
    { valor: 'b', rotulo: 'Opção B' },
    { valor: 'c', rotulo: 'Opção C', desabilitada: true },
  ];
  return (
    <View style={{ gap: espaco.p32, padding: espaco.p16 }}>
      <Secao titulo="Botões">
        {(['principal', 'secundario', 'apagar', 'apagarContorno'] as const).map(
          (variante) => (
            <View key={variante} style={{ gap: espaco.p12 }}>
              <Linha legenda={`${variante}: normal`}>
                <Botao
                  rotulo={`Botão ${variante}`}
                  variante={variante}
                  aoPressionar={semAcao}
                />
              </Linha>
              <Linha legenda={`${variante}: foco`}>
                <Botao
                  rotulo={`Botão ${variante}`}
                  variante={variante}
                  aoPressionar={semAcao}
                  demonstracao="foco"
                />
              </Linha>
              <Linha legenda={`${variante}: pressionado`}>
                <Botao
                  rotulo={`Botão ${variante}`}
                  variante={variante}
                  aoPressionar={semAcao}
                  demonstracao="pressionado"
                />
              </Linha>
              <Linha legenda={`${variante}: desabilitado`}>
                <Botao
                  rotulo={`Botão ${variante}`}
                  variante={variante}
                  aoPressionar={semAcao}
                  desabilitado
                />
              </Linha>
            </View>
          ),
        )}
        <View style={{ gap: espaco.p12 }}>
          <Linha legenda="compacto (44 px): normal">
            <Botao
              rotulo="Responder"
              tamanho="compacto"
              aoPressionar={semAcao}
            />
          </Linha>
          <Linha legenda="compacto: foco">
            <Botao
              rotulo="Responder"
              tamanho="compacto"
              aoPressionar={semAcao}
              demonstracao="foco"
            />
          </Linha>
          <Linha legenda="compacto: pressionado">
            <Botao
              rotulo="Responder"
              tamanho="compacto"
              aoPressionar={semAcao}
              demonstracao="pressionado"
            />
          </Linha>
          <Linha legenda="compacto: desabilitado">
            <Botao
              rotulo="Responder"
              tamanho="compacto"
              aoPressionar={semAcao}
              desabilitado
            />
          </Linha>
          <Linha legenda="de contorno com ícone">
            <Botao
              rotulo="Apagar o diário inteiro"
              icone="apagar"
              variante="apagarContorno"
              aoPressionar={semAcao}
            />
          </Linha>
        </View>
      </Secao>

      <Secao titulo="Botão só de ícone">
        <View
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p16 }}
        >
          <Linha legenda="normal">
            <BotaoDeIcone
              icone="fechar"
              nome="Fechar demonstração"
              aoPressionar={semAcao}
            />
          </Linha>
          <Linha legenda="foco">
            <BotaoDeIcone
              icone="fechar"
              nome="Fechar demonstração com foco"
              aoPressionar={semAcao}
              demonstracao="foco"
            />
          </Linha>
          <Linha legenda="pressionado">
            <BotaoDeIcone
              icone="fechar"
              nome="Fechar demonstração pressionado"
              aoPressionar={semAcao}
              demonstracao="pressionado"
            />
          </Linha>
          <Linha legenda="desabilitado">
            <BotaoDeIcone
              icone="fechar"
              nome="Fechar demonstração desabilitado"
              aoPressionar={semAcao}
              desabilitado
            />
          </Linha>
          <Linha legenda="apagar">
            <BotaoDeIcone
              icone="apagar"
              nome="Apagar demonstração"
              variante="apagar"
              aoPressionar={semAcao}
            />
          </Linha>
          <Linha legenda="apagar: foco">
            <BotaoDeIcone
              icone="apagar"
              nome="Apagar demonstração com foco"
              variante="apagar"
              aoPressionar={semAcao}
              demonstracao="foco"
            />
          </Linha>
        </View>
      </Secao>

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

      <Secao titulo="Seletor de pilar e parte">
        <Painel>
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
        </Painel>
      </Secao>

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

      <Secao titulo="Interruptor">
        <Interruptor
          rotulo="Interruptor ligado"
          ligado={ligado}
          aoAlternar={definirLigado}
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

      <Secao titulo="Etiqueta">
        <Etiqueta rotulo="Etiqueta de demonstração" />
        <Etiqueta rotulo="Etiqueta com ícone" icone="sol" />
      </Secao>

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

      <Secao titulo="Ícones">
        <View
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p16 }}
        >
          {nomesDosIcones.map((nome) => (
            <Linha key={nome} legenda={nome}>
              <Icone nome={nome} cor={cores.texto} tamanho={24} />
            </Linha>
          ))}
        </View>
      </Secao>
    </View>
  );
}

export function CatalogoDeComponentes() {
  return (
    <ScrollView>
      {nomesDosTemas.map((nome) => (
        <TemaFixo key={nome} nome={nome}>
          <TituloDoTema nome={nome} />
          <Componentes />
        </TemaFixo>
      ))}
    </ScrollView>
  );
}

function TituloDoTema({ nome }: { nome: NomeDoTema }) {
  const { cores } = useTema();
  return (
    <Text
      role="heading"
      aria-level={1}
      style={{
        padding: espaco.p16,
        color: cores.texto,
        fontFamily: familiaDeFonte.serifada,
        fontSize: tamanhoDeTexto.tituloDaPagina.celular,
      }}
    >
      {`Catálogo: tema ${nome}`}
    </Text>
  );
}
