import { Text, View } from 'react-native';
import { CATALOGO, ordenarEmocoes } from '@livre-arbitrio/dominio';
import { Pilula, SegmentosOpcionais } from './selecao';
import { useTema } from './tema';
import {
  espaco,
  familiaDeFonte,
  seletorDeEmocoes,
  tamanhoDeTexto,
} from './tokens';

export type EmocaoMarcada = { emocao: string; intensidade?: string };

// Texto do erro sem emoção (D-02). Quem mostra o erro, com borda e ícone no
// campo "Emoções", é a tela Novo registro (RG-03).
export const mensagemSemEmocao = 'Escolha ao menos uma emoção.';

// Seleção válida: ao menos uma emoção marcada (D-02). A tela usa isto para
// não deixar seguir.
export function selecaoDeEmocoesValida(
  valor: readonly EmocaoMarcada[],
): boolean {
  return valor.length >= 1;
}

// Instrução e contador: na tela Novo registro ficam no título e no rodapé fixo
// do diálogo (D-02); sozinho, o seletor os traz no corpo.
export const instrucaoDeEmocoes = 'Marque uma ou mais emoções.';
export const contadorDeEmocoes = (quantidade: number) =>
  `${quantidade} ${quantidade === 1 ? 'emoção marcada' : 'emoções marcadas'}`;

// Nomes do catálogo vêm em minúscula; a interface mostra com inicial maiúscula.
const maiuscula = (texto: string) =>
  texto.charAt(0).toUpperCase() + texto.slice(1);

const GRUPOS = [
  { grupo: 'leve', titulo: 'Leves' },
  { grupo: 'pesada', titulo: 'Pesadas' },
  { grupo: 'neutro', titulo: 'Neutra' },
] as const;

type Props = {
  valor: readonly EmocaoMarcada[];
  aoMudar: (valor: EmocaoMarcada[]) => void;
  // Só no seletor: tira a instrução e o contador do corpo, para a tela pôr os
  // dois fora da lista que rola.
  semTextosDeApoio?: boolean;
};

// Seletor de emoções (D-02): as 22 do catálogo em Leves, Pesadas e Neutra,
// várias marcadas, mínimo de uma (ver selecaoDeEmocoesValida). Estado
// controlado; o valor sai na ordem do catálogo. Desmarcar uma emoção tira
// também a intensidade dela. Não tem diálogo, botão Confirmar nem mensagem de
// erro: são da tela Novo registro (RG-03).
export function SeletorDeEmocoes({
  valor,
  aoMudar,
  semTextosDeApoio = false,
}: Props) {
  const { cores } = useTema();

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
    <View>
      {semTextosDeApoio ? null : (
        <Text
          style={{
            marginBottom: espaco.p8,
            color: cores.textoDeApoio,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.texto.celular,
          }}
        >
          {instrucaoDeEmocoes}
        </Text>
      )}
      {GRUPOS.map(({ grupo, titulo }) => (
        <View
          key={grupo}
          role="group"
          aria-label={titulo}
          style={{ marginTop: seletorDeEmocoes.espacoEntreGrupos }}
        >
          <Text
            style={{
              marginBottom: espaco.p8,
              color: cores.texto,
              fontFamily: familiaDeFonte.serifada,
              fontSize: seletorDeEmocoes.tituloDoGrupo,
              fontWeight: '700',
            }}
          >
            {titulo}
          </Text>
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
      {semTextosDeApoio ? null : (
        <Text
          aria-live="polite"
          style={{
            marginTop: espaco.p16,
            color: cores.textoDeApoio,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.texto.celular,
          }}
        >
          {contadorDeEmocoes(valor.length)}
        </Text>
      )}
    </View>
  );
}

// Intensidade de cada emoção marcada (D-02): opcional, uma linha por emoção,
// na ordem do catálogo. Tocar na opção marcada deixa em branco. O rótulo
// "Intensidade (opcional)" é da tela Novo registro (RG-03).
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
    <View style={{ gap: espaco.p12 }}>
      {valor.map((item) => {
        const nome = nomes.get(item.emocao) ?? item.emocao;
        return (
          <View
            key={item.emocao}
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: espaco.p12,
              rowGap: espaco.p8,
            }}
          >
            <Text
              style={{
                width: seletorDeEmocoes.larguraDoNomeNaIntensidade,
                color: cores.texto,
                fontFamily: familiaDeFonte.semSerifa,
                fontSize: tamanhoDeTexto.texto.celular,
              }}
            >
              {maiuscula(nome)}
            </Text>
            <View
              style={{
                flexGrow: 1,
                flexBasis: seletorDeEmocoes.larguraMinimaDosSegmentos,
              }}
            >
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
          </View>
        );
      })}
    </View>
  );
}
