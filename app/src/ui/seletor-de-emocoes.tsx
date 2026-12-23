import { useId, type ComponentRef, type Ref } from 'react';
import { Text, View } from 'react-native';
import { CATALOGO, ordenarEmocoes } from '@livre-arbitrio/dominio';
import { semAnelDoNavegador } from './interacao';
import { Pilula, SegmentosOpcionais } from './selecao';
import { useTema } from './tema';
import {
  espaco,
  familiaDeFonte,
  registroEmPassos,
  tamanhoDeTexto,
} from './tokens';

export type EmocaoMarcada = { emocao: string; intensidade?: string };

// Texto do erro sem emoção (D-02). Quem mostra o erro é o passo Marcar.
export const mensagemSemEmocao = 'Escolha ao menos uma emoção.';

// Seleção válida: ao menos uma emoção marcada (D-02). A tela usa isto para
// não deixar seguir.
export function selecaoDeEmocoesValida(
  valor: readonly EmocaoMarcada[],
): boolean {
  return valor.length >= 1;
}

// Nomes do catálogo vêm em minúscula; a interface mostra com inicial maiúscula.
const maiuscula = (texto: string) =>
  texto.charAt(0).toUpperCase() + texto.slice(1);

const GRUPOS = [
  { grupo: 'leve', titulo: 'Emoções leves' },
  { grupo: 'pesada', titulo: 'Emoções pesadas' },
  { grupo: 'neutro', titulo: 'Neutra' },
] as const;

type Props = {
  valor: readonly EmocaoMarcada[];
  aoMudar: (valor: EmocaoMarcada[]) => void;
};

// Título de grupo do passo Marcar (redesenho): "Pilar e parte", "Emoções
// leves"... Recebe foco só por código: ao abrir o passo e quando falta marcar.
export function TituloDeGrupo({
  texto,
  id,
  descritoPor,
  referencia,
}: {
  texto: string;
  id?: string;
  // Id da mensagem de erro do grupo.
  descritoPor?: string;
  referencia?: Ref<ComponentRef<typeof Text>>;
}) {
  const { cores } = useTema();
  return (
    <Text
      ref={referencia}
      id={id}
      role="heading"
      aria-level={2}
      {...({
        tabIndex: -1,
        ...(descritoPor ? { 'aria-describedby': descritoPor } : {}),
      } as object)}
      style={{
        marginTop: registroEmPassos.respiroAntesDoGrupo,
        color: cores.texto,
        fontFamily: familiaDeFonte.serifada,
        fontSize: registroEmPassos.tituloDeGrupo,
        fontWeight: '700',
        ...semAnelDoNavegador,
      }}
    >
      {texto}
    </Text>
  );
}

// Seletor de emoções (D-02; redesenho): as 22 do catálogo em leves, pesadas e
// neutra, várias marcadas. Estado controlado; o valor sai na ordem do catálogo.
// Desmarcar uma emoção tira também a intensidade dela.
export function SeletorDeEmocoes({
  valor,
  aoMudar,
  descritoPor,
  referencia,
}: Props & {
  descritoPor?: string;
  // O primeiro título, para levar o foco quando falta emoção.
  referencia?: Ref<ComponentRef<typeof Text>>;
}) {
  const id = useId();

  const alternar = (codigo: string) => {
    const existe = valor.some((marcacao) => marcacao.emocao === codigo);
    aoMudar(
      ordenarEmocoes(
        existe
          ? valor.filter((marcacao) => marcacao.emocao !== codigo)
          : [...valor, { emocao: codigo }],
      ),
    );
  };

  return (
    <View style={{ gap: registroEmPassos.corpo.entreItens }}>
      {GRUPOS.map(({ grupo, titulo }, indice) => (
        <View
          key={grupo}
          role="group"
          aria-labelledby={`${id}-${grupo}`}
          style={{ gap: registroEmPassos.corpo.entreItens }}
        >
          <TituloDeGrupo
            id={`${id}-${grupo}`}
            texto={titulo}
            {...(indice === 0 ? { descritoPor, referencia } : {})}
          />
          <View
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p8 }}
          >
            {CATALOGO.emocoes
              .filter((emocaoDoCatalogo) => emocaoDoCatalogo.grupo === grupo)
              .map((emocaoDoCatalogo) => (
                <Pilula
                  key={emocaoDoCatalogo.codigo}
                  papel="botao"
                  // V3 (Eli, 18/12/2026): pesadas em terracota; leves e neutra
                  // no verde. A cor só aparece na marcada.
                  pesada={grupo === 'pesada'}
                  rotulo={maiuscula(emocaoDoCatalogo.nome)}
                  selecionada={valor.some(
                    (marcacao) => marcacao.emocao === emocaoDoCatalogo.codigo,
                  )}
                  aoAlternar={() => alternar(emocaoDoCatalogo.codigo)}
                />
              ))}
          </View>
        </View>
      ))}
    </View>
  );
}

// Intensidade de cada emoção marcada (D-02; redesenho): opcional, na ordem do
// catálogo, com o nome em cima das opções. Tocar na opção marcada deixa em
// branco. O título "Intensidade (opcional)" é do passo Marcar.
export function IntensidadeDasEmocoes({ valor, aoMudar }: Props) {
  const { cores } = useTema();
  const nomes = new Map(
    CATALOGO.emocoes.map((emocaoDoCatalogo) => [
      emocaoDoCatalogo.codigo,
      emocaoDoCatalogo.nome,
    ]),
  );
  const opcoes = CATALOGO.intensidades.map((intensidadeDoCatalogo) => ({
    valor: intensidadeDoCatalogo.codigo,
    rotulo: maiuscula(intensidadeDoCatalogo.nome),
  }));

  return (
    <View style={{ gap: registroEmPassos.intensidade.entreEmocoes }}>
      {valor.map((item) => {
        const nome = nomes.get(item.emocao) ?? item.emocao;
        return (
          <View
            key={item.emocao}
            style={{ gap: registroEmPassos.intensidade.entreNomeEOpcoes }}
          >
            <Text
              style={{
                color: cores.texto,
                fontFamily: familiaDeFonte.semSerifa,
                fontSize: tamanhoDeTexto.texto.celular,
              }}
            >
              {maiuscula(nome)}
            </Text>
            <SegmentosOpcionais
              nome={`Intensidade de ${nome}`}
              opcoes={opcoes}
              valor={item.intensidade}
              aoMudar={(intensidade) =>
                aoMudar(
                  valor.map((marcacao) =>
                    marcacao.emocao === item.emocao
                      ? intensidade === undefined
                        ? { emocao: marcacao.emocao }
                        : { emocao: marcacao.emocao, intensidade }
                      : marcacao,
                  ),
                )
              }
            />
          </View>
        );
      })}
    </View>
  );
}
