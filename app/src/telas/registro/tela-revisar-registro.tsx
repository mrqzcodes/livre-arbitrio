import { Text, View } from 'react-native';
import { CATALOGO, lerDia } from '@livre-arbitrio/dominio';
import { Botao } from '../../ui/botao';
import { Icone, type NomeDoIcone } from '../../ui/icone';
import { iconeDoPilar } from '../../ui/seletor-de-pilar-e-parte';
import { MensagemDeErro } from '../../ui/mensagem-de-erro';
import { prazos, type RascunhoDoRegistro } from './tela-novo-registro';
import { useTema } from '../../ui/tema';
import {
  campoDeTexto,
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from '../../ui/tokens';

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

// "20 de novembro": dia do aparelho, à mão para não depender do ICU.
export function dataPorExtenso(data: Date): string {
  return `${data.getDate()} de ${meses[data.getMonth()]}`;
}

// "27 de novembro", a partir de AAAA-MM-DD (data_retorno do registro).
export function diaPorExtenso(dia: string): string {
  const [, mes, diaDoMes] = lerDia(dia);
  return `${diaDoMes} de ${meses[mes - 1]}`;
}

const maiuscula = (texto: string) =>
  texto.charAt(0).toUpperCase() + texto.slice(1);

export function rotuloDaParte(pilar: string, parte: string) {
  const pilarDoCatalogo = CATALOGO.pilares.find(
    (pilarNoCatalogo) => pilarNoCatalogo.codigo === pilar,
  );
  const parteDoCatalogo = pilarDoCatalogo?.partes.find(
    (parteNoCatalogo) => parteNoCatalogo.codigo === parte,
  );
  return `${pilarDoCatalogo?.nome ?? pilar} · ${parteDoCatalogo?.nome ?? parte}`;
}

export function rotuloDaEmocao(emocao: string, intensidade?: string) {
  const nome = CATALOGO.emocoes.find(
    (emocaoDoCatalogo) => emocaoDoCatalogo.codigo === emocao,
  )?.nome;
  const nomeDaIntensidade = intensidade
    ? CATALOGO.intensidades.find(
        (intensidadeDoCatalogo) => intensidadeDoCatalogo.codigo === intensidade,
      )?.nome
    : undefined;
  return nomeDaIntensidade
    ? `${maiuscula(nome ?? emocao)} · ${maiuscula(nomeDaIntensidade)}`
    : maiuscula(nome ?? emocao);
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

type Props = {
  rascunho: RascunhoDoRegistro;
  // Dia mostrado sob o título; o padrão é hoje, no aparelho.
  data?: Date;
  // Volta à tela Novo registro com tudo como estava.
  aoVoltar: () => void;
  // Quem grava é o fluxo (RG-05).
  aoGuardar: (rascunho: RascunhoDoRegistro) => void;
  // Mensagem fixa de falha ao gravar, perto de "Guardar para sempre".
  erroAoGuardar?: string;
  // Retorno (ER-02): a linha sob o título e o rótulo de voltar mudam.
  subtitulo?: string;
  rotuloDeVoltar?: string;
};

// Revisar registro (guia p. 15): mostra o texto e as escolhas como estão, sem
// sugerir nada. Pilares e emoções na ordem do catálogo (o rascunho já vem
// assim). Aqui não se edita nada: o que se corrige é o rascunho, em "Voltar
// ao registro".
export function TelaRevisarRegistro({
  rascunho,
  data,
  aoVoltar,
  aoGuardar,
  erroAoGuardar,
  subtitulo,
  rotuloDeVoltar = 'Voltar ao registro',
}: Props) {
  const { cores } = useTema();
  const prazo = prazos.find(
    (opcaoDePrazo) => opcaoDePrazo.valor === rascunho.prazo_retorno,
  );
  const temTexto = rascunho.texto.trim().length > 0;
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
        {subtitulo ?? dataPorExtenso(data ?? new Date())}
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
          {temTexto ? rascunho.texto : textoSemAnotacao}
        </Text>
      </View>

      <View style={{ gap: espaco.p8 }}>
        {rascunho.pilares.map(({ pilar, parte }) => (
          <Linha
            key={`${pilar}/${parte}`}
            icone={iconeDoPilar[pilar] ?? 'pilares'}
            texto={rotuloDaParte(pilar, parte)}
          />
        ))}
        {rascunho.emocoes.map(({ emocao, intensidade }) => (
          <Linha
            key={emocao}
            icone="lotus"
            texto={rotuloDaEmocao(emocao, intensidade)}
          />
        ))}
        {rascunho.escolha && prazo ? (
          <Linha
            icone="calendario"
            texto={`Escolha com retorno em ${prazo.rotulo}`}
          />
        ) : null}
      </View>

      <Text
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.texto.celular,
        }}
      >
        {avisoDaRevisao}
      </Text>

      <View style={{ gap: espaco.p12 }}>
        {erroAoGuardar ? (
          <MensagemDeErro id="erro-ao-guardar" texto={erroAoGuardar} alerta />
        ) : null}
        <Botao
          rotulo="Guardar para sempre"
          aoPressionar={() => aoGuardar(rascunho)}
        />
        <Botao
          rotulo={rotuloDeVoltar}
          variante="secundario"
          aoPressionar={aoVoltar}
        />
      </View>
    </View>
  );
}
