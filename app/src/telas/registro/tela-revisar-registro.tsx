import type { ComponentRef, Ref } from 'react';
import { Text, View } from 'react-native';
import { CATALOGO, dataDoRetorno, lerDia } from '@livre-arbitrio/dominio';
import { Botao } from '../../ui/botao';
import { Icone, type NomeDoIcone } from '../../ui/icone';
import { semAnelDoNavegador } from '../../ui/interacao';
import { MensagemDeErro } from '../../ui/mensagem-de-erro';
import type { EmocaoMarcada } from '../../ui/seletor-de-emocoes';
import { useTema } from '../../ui/tema';
import {
  espaco,
  familiaDeFonte,
  raio,
  registroEmPassos,
  tamanhoDeTexto,
} from '../../ui/tokens';
import { prazoDe } from '../diario/pedido-do-retorno-textos';
import { Passo } from './passo';
import type { RascunhoDoRegistro } from './rascunhos';

const { revisao } = registroEmPassos;

export const textoSemAnotacao = 'Nenhuma anotação feita no registro';
// Texto corrigido da p. 15 (cobertura-guia-visual.md, "Ajustes no guia").
export const avisoDaRevisao =
  'Depois de guardar, o registro pode ser consultado ou apagado, mas não pode ser editado.';

const meses = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

// "27 de novembro", a partir de AAAA-MM-DD (data_retorno do registro).
export function diaPorExtenso(dia: string): string {
  const [, mes, diaDoMes] = lerDia(dia);
  return `${diaDoMes} de ${meses[mes - 1]}`;
}

const maiuscula = (texto: string) =>
  texto.charAt(0).toUpperCase() + texto.slice(1);

const pilarDoCatalogo = (pilar: string) =>
  CATALOGO.pilares.find((pilarNoCatalogo) => pilarNoCatalogo.codigo === pilar);

export const nomeDaParte = (pilar: string, parte: string) =>
  pilarDoCatalogo(pilar)?.partes.find(
    (parteNoCatalogo) => parteNoCatalogo.codigo === parte,
  )?.nome ?? parte;

export const rotuloDaParte = (pilar: string, parte: string) =>
  `${pilarDoCatalogo(pilar)?.nome ?? pilar} · ${nomeDaParte(pilar, parte)}`;

const nomeDaEmocao = (emocao: string) =>
  maiuscula(
    CATALOGO.emocoes.find(
      (emocaoDoCatalogo) => emocaoDoCatalogo.codigo === emocao,
    )?.nome ?? emocao,
  );

const nomeDaIntensidade = (intensidade?: string) =>
  CATALOGO.intensidades.find(
    (intensidadeDoCatalogo) => intensidadeDoCatalogo.codigo === intensidade,
  )?.nome;

export function rotuloDaEmocao(emocao: string, intensidade?: string) {
  const nome = nomeDaIntensidade(intensidade);
  return nome
    ? `${nomeDaEmocao(emocao)} · ${maiuscula(nome)}`
    : nomeDaEmocao(emocao);
}

// Linha de escolha da p. 15: painel com o ícone, uma divisória e o texto.
export function Linha({ icone, texto }: { icone: NomeDoIcone; texto: string }) {
  const { cores } = useTema();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: espaco.p12,
        padding: espaco.p12,
        borderRadius: raio.media,
        backgroundColor: cores.painel,
      }}
    >
      <Icone nome={icone} cor={cores.texto} tamanho={24} />
      <View
        aria-hidden
        style={{ alignSelf: 'stretch', width: 1, backgroundColor: cores.linha }}
      />
      <Text
        style={{
          flex: 1,
          color: cores.texto,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.texto.celular,
        }}
      >
        {texto}
      </Text>
    </View>
  );
}

// Filete, nome à esquerda e conteúdo à direita.
function Fato({ nome, linhas }: { nome: string; linhas: string[] }) {
  const { cores } = useTema();
  const texto = {
    fontFamily: familiaDeFonte.semSerifa,
    fontSize: tamanhoDeTexto.texto.celular,
  };
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: espaco.p12,
        paddingVertical: revisao.respiroDaLinha,
        borderTopWidth: 1,
        borderTopColor: cores.linha,
      }}
    >
      <Text
        style={{
          ...texto,
          width: revisao.colunaDoNome,
          color: cores.textoDeApoio,
        }}
      >
        {nome}
      </Text>
      <View style={{ flex: 1 }}>
        {linhas.map((linha) => (
          <Text key={linha} style={{ ...texto, color: cores.texto }}>
            {linha}
          </Text>
        ))}
      </View>
    </View>
  );
}

// "Ansiedade (alta)": a intensidade entre parênteses, como no protótipo.
function emocaoComIntensidade({ emocao, intensidade }: EmocaoMarcada) {
  const nome = nomeDaIntensidade(intensidade);
  return nome ? `${nomeDaEmocao(emocao)} (${nome})` : nomeDaEmocao(emocao);
}

type Props = {
  titulo: string;
  // Retorno (ER-02): de qual escolha ele é.
  subtitulo?: string;
  rascunho: RascunhoDoRegistro;
  // Dia do aparelho (AAAA-MM-DD), de onde se conta o prazo.
  hoje: string;
  // Quem grava é o fluxo (RG-05).
  aoGuardar: () => void;
  // Mensagem fixa de falha ao gravar, perto de "Guardar para sempre".
  erroAoGuardar?: string;
  // O título: recebe o foco ao abrir o passo.
  referencia: Ref<ComponentRef<typeof Text>>;
};

// Passo 3, Revisar (redesenho, F1): mostra o texto e as marcações como estão,
// sem sugerir nada. Pilares e emoções na ordem do catálogo (o rascunho já vem
// assim). Aqui não se edita nada: o que se corrige é o rascunho, na seta Voltar.
export function TelaRevisarRegistro({
  titulo,
  subtitulo,
  rascunho,
  hoje,
  aoGuardar,
  erroAoGuardar,
  referencia,
}: Props) {
  const { cores } = useTema();
  const temTexto = rascunho.texto.trim().length > 0;
  const textoComum = {
    color: cores.texto,
    fontFamily: familiaDeFonte.semSerifa,
    fontSize: tamanhoDeTexto.texto.celular,
  };
  return (
    <Passo
      semControles
      entreItens={revisao.entreItens}
      peDoPasso={
        <>
          {erroAoGuardar ? (
            <MensagemDeErro id="erro-ao-guardar" texto={erroAoGuardar} alerta />
          ) : null}
          <Text style={textoComum}>{avisoDaRevisao}</Text>
          <Botao rotulo="Guardar para sempre" aoPressionar={aoGuardar} />
        </>
      }
    >
      <View style={{ gap: espaco.p4 }}>
        <Text
          ref={referencia}
          role="heading"
          aria-level={1}
          {...({ tabIndex: -1 } as object)}
          style={{
            color: cores.texto,
            fontFamily: familiaDeFonte.serifada,
            fontSize: tamanhoDeTexto.tituloDaPagina.celular,
            fontWeight: '700',
            ...semAnelDoNavegador,
          }}
        >
          {titulo}
        </Text>
        {subtitulo ? <Text style={textoComum}>{subtitulo}</Text> : null}
      </View>
      <Text
        style={
          temTexto
            ? {
                color: cores.texto,
                fontFamily: familiaDeFonte.serifada,
                fontSize: revisao.texto,
                lineHeight: registroEmPassos.anotacao.alturaDeLinha,
              }
            : { ...textoComum, color: cores.textoDeApoio }
        }
      >
        {temTexto ? rascunho.texto : textoSemAnotacao}
      </Text>
      <View>
        <Fato
          nome="Pilares"
          linhas={rascunho.pilares.map(({ pilar, parte }) =>
            rotuloDaParte(pilar, parte),
          )}
        />
        <Fato
          nome="Emoções"
          linhas={[rascunho.emocoes.map(emocaoComIntensidade).join(', ')]}
        />
        {rascunho.escolha ? (
          <Fato
            nome="Retorno"
            linhas={[
              prazoDe(dataDoRetorno(hoje, rascunho.prazo_retorno), hoje),
            ]}
          />
        ) : null}
      </View>
    </Passo>
  );
}
