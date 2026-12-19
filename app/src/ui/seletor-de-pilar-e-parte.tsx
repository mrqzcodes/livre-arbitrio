import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { CATALOGO, ordenarPilares } from '@livre-arbitrio/dominio';
import { Icone, type NomeDoIcone } from './icone';
import {
  aoTeclarEspaco,
  estiloDeFoco,
  useInteracao,
  type Demonstracao,
} from './interacao';
import { useTema } from './tema';
import {
  espaco,
  estadoDeInteracao,
  familiaDeFonte,
  raio,
  seletorDePilar,
  tamanhoDeTexto,
} from './tokens';

export type ParteMarcada = { pilar: string; parte: string };

// Ícone de cada pilar, do D-02 e da p. 14 do guia (Lazer usa o sol). Fé usa a
// chama (Lucide Flame): decisão do Eli de 04/12, não vem do D-02.
export const iconeDoPilar: Record<string, NomeDoIcone> = {
  relacionamento: 'pessoas',
  trabalho: 'maleta',
  estudos: 'capelo',
  financeiro: 'moedas',
  saude: 'coracao',
  lazer: 'sol',
  fe: 'chama',
};

// Seleção válida: ao menos uma parte marcada (D-02). A tela usa isto para
// não deixar seguir.
export function selecaoDePilarValida(valor: readonly ParteMarcada[]): boolean {
  return valor.length >= 1;
}

const contadorDoPilar = (quantidade: number) =>
  `${quantidade} marcada${quantidade === 1 ? '' : 's'}`;
// Instrução e contador: na tela Novo registro ficam no título e no rodapé fixo
// do diálogo (D-02); sozinho, o seletor os traz no corpo.
export const instrucaoDePilar = 'Marque uma ou mais partes.';
export const contadorDePartes = (quantidade: number) =>
  `${quantidade} ${quantidade === 1 ? 'parte marcada' : 'partes marcadas'}`;

function LinhaDeParte({
  nome,
  ajuda,
  marcada,
  aoAlternar,
  demonstracao,
}: {
  nome: string;
  ajuda: string;
  marcada: boolean;
  aoAlternar: () => void;
  demonstracao?: Demonstracao;
}) {
  const { cores } = useTema();
  const { focado, pressionado, sobre, eventos } = useInteracao(demonstracao);
  return (
    <Pressable
      role="checkbox"
      aria-checked={marcada}
      onPress={aoAlternar}
      {...aoTeclarEspaco(aoAlternar)}
      {...eventos}
      style={[
        {
          minHeight: seletorDePilar.alturaDaParte,
          flexDirection: 'row',
          alignItems: 'center',
          gap: espaco.p12,
          paddingVertical: espaco.p8,
          paddingLeft: espaco.p32,
          opacity: pressionado ? estadoDeInteracao.opacidadePressionado : 1,
        },
        estiloDeFoco(cores, focado),
      ]}
    >
      <View
        style={{
          width: seletorDePilar.caixa,
          height: seletorDePilar.caixa,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 4,
          borderWidth: 1.5,
          borderColor: sobre
            ? cores.texto
            : marcada
              ? cores.selecionada
              : cores.caixaVazia,
          backgroundColor: marcada ? cores.selecionada : 'transparent',
        }}
      >
        {marcada ? (
          <Icone
            nome="marcado"
            cor={cores.textoSobreSelecionada}
            tamanho={seletorDePilar.iconeDoMarcado}
          />
        ) : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: cores.texto,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: seletorDePilar.nomeDaParte,
            fontWeight: '700',
          }}
        >
          {nome}
        </Text>
        <Text
          style={{
            color: cores.textoDeApoio,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.textoAuxiliar.celular,
          }}
        >
          {ajuda}
        </Text>
      </View>
    </Pressable>
  );
}

function CabecalhoDePilar({
  nome,
  icone,
  marcadas,
  aberto,
  aoAlternar,
  demonstracao,
}: {
  nome: string;
  icone: NomeDoIcone;
  marcadas: number;
  aberto: boolean;
  aoAlternar: () => void;
  demonstracao?: Demonstracao;
}) {
  const { cores } = useTema();
  const { focado, pressionado, sobre, eventos } = useInteracao(demonstracao);
  return (
    <Pressable
      role="button"
      aria-expanded={aberto}
      onPress={aoAlternar}
      {...eventos}
      style={[
        {
          minHeight: seletorDePilar.alturaDoPilar,
          flexDirection: 'row',
          alignItems: 'center',
          gap: espaco.p12,
          borderRadius: raio.media,
          opacity: pressionado ? estadoDeInteracao.opacidadePressionado : 1,
        },
        sobre && { backgroundColor: cores.painel },
        estiloDeFoco(cores, focado),
      ]}
    >
      <Icone
        nome={icone}
        cor={cores.texto}
        tamanho={seletorDePilar.iconeDoPilar}
      />
      <Text
        style={{
          flex: 1,
          color: cores.texto,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: seletorDePilar.nomeDoPilar,
          fontWeight: '600',
        }}
      >
        {nome}
      </Text>
      {marcadas > 0 ? (
        <Text
          style={{
            color: cores.textoDeApoio,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.textoAuxiliar.celular,
          }}
        >
          {contadorDoPilar(marcadas)}
        </Text>
      ) : null}
      <Icone
        nome={aberto ? 'setaParaCima' : 'setaParaBaixo'}
        cor={cores.texto}
        tamanho={seletorDePilar.iconeDaSeta}
      />
    </Pressable>
  );
}

type Props = {
  valor: readonly ParteMarcada[];
  aoMudar: (valor: ParteMarcada[]) => void;
  // Só no seletor: tira a instrução e o contador do corpo, para a tela pôr os
  // dois fora da lista que rola.
  semTextosDeApoio?: boolean;
};

// Seletor de pilar e parte (D-02): 7 pilares × 3 partes do catálogo, várias
// partes marcadas, mínimo de uma (ver selecaoDePilarValida). Estado
// controlado; o valor sai na ordem do catálogo. Não tem diálogo, botão
// Confirmar nem mensagem de erro: são da tela Novo registro (RG-03).
export function SeletorDePilarEParte({
  valor,
  aoMudar,
  semTextosDeApoio = false,
}: Props) {
  const { cores } = useTema();
  // Ao abrir, ficam abertos os pilares que já têm parte marcada.
  const [abertos, definirAbertos] = useState<ReadonlySet<string>>(
    () => new Set(valor.map((marcacao) => marcacao.pilar)),
  );

  const alternarPilar = (codigo: string) =>
    definirAbertos((atual) => {
      const novo = new Set(atual);
      if (novo.has(codigo)) novo.delete(codigo);
      else novo.add(codigo);
      return novo;
    });

  const alternarParte = (pilar: string, parte: string) => {
    const existe = valor.some(
      (marcacao) => marcacao.pilar === pilar && marcacao.parte === parte,
    );
    aoMudar(
      ordenarPilares(
        existe
          ? valor.filter(
              (marcacao) =>
                !(marcacao.pilar === pilar && marcacao.parte === parte),
            )
          : [...valor, { pilar, parte }],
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
          {instrucaoDePilar}
        </Text>
      )}
      {CATALOGO.pilares.map((pilar) => {
        const aberto = abertos.has(pilar.codigo);
        const marcadas = valor.filter(
          (marcacao) => marcacao.pilar === pilar.codigo,
        ).length;
        return (
          <View
            key={pilar.codigo}
            style={{
              borderTopWidth: seletorDePilar.bordaDoPilar,
              borderTopColor: cores.linha,
              paddingTop: seletorDePilar.paddingSuperiorDoPilar,
            }}
          >
            <CabecalhoDePilar
              nome={pilar.nome}
              icone={iconeDoPilar[pilar.codigo] ?? 'pilares'}
              marcadas={marcadas}
              aberto={aberto}
              aoAlternar={() => alternarPilar(pilar.codigo)}
            />
            {aberto
              ? pilar.partes.map((parte) => (
                  <LinhaDeParte
                    key={parte.codigo}
                    nome={parte.nome}
                    ajuda={parte.ajuda}
                    marcada={valor.some(
                      (marcacao) =>
                        marcacao.pilar === pilar.codigo &&
                        marcacao.parte === parte.codigo,
                    )}
                    aoAlternar={() => alternarParte(pilar.codigo, parte.codigo)}
                  />
                ))
              : null}
          </View>
        );
      })}
      {semTextosDeApoio ? null : (
        <Text
          aria-live="polite"
          style={{
            marginTop: espaco.p8,
            color: cores.textoDeApoio,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.texto.celular,
          }}
        >
          {contadorDePartes(valor.length)}
        </Text>
      )}
    </View>
  );
}
