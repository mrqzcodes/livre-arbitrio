import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type Ref,
} from 'react';
import { Pressable, Text, View } from 'react-native';
import { CATALOGO, ordenarPilares } from '@livre-arbitrio/dominio';
import { AbreNoLugar } from './abre-no-lugar';
import { Icone, type NomeDoIcone } from './icone';
import {
  aoTeclarEspaco,
  estiloDeFoco,
  useInteracao,
  type Demonstracao,
} from './interacao';
import { useLarguraDaJanela } from './largura-da-janela';
import { PressionavelAnimado, useEncolherAoToque } from './movimento';
import { useTema } from './tema';
import {
  alvoMinimo,
  anelDeFoco,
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

export const instrucaoDePilar = 'Marque uma ou mais partes.';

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
  const { parte } = seletorDePilar;
  return (
    <Pressable
      role="checkbox"
      aria-checked={marcada}
      onPress={aoAlternar}
      {...aoTeclarEspaco(aoAlternar)}
      {...eventos}
      style={[
        {
          minHeight: parte.altura,
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: parte.entreCaixaETexto,
          paddingVertical: parte.respiro,
          borderTopWidth: 1,
          borderTopColor: cores.linha,
          opacity: pressionado ? estadoDeInteracao.opacidadePressionado : 1,
        },
        estiloDeFoco(cores, focado),
        // Por dentro: por fora, o anel sairia do painel.
        focado && { outlineOffset: -anelDeFoco.espessura },
      ]}
    >
      <View
        style={{
          width: parte.caixa,
          height: parte.caixa,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: parte.raio,
          borderWidth: parte.borda,
          borderColor: sobre
            ? cores.texto
            : marcada
              ? cores.selecionada
              : cores.caixaVazia,
          backgroundColor: marcada ? cores.selecionada : cores.fundo,
        }}
      >
        {marcada ? (
          <Icone
            nome="marcado"
            cor={cores.textoSobreSelecionada}
            tamanho={parte.marcado}
          />
        ) : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: cores.texto,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.texto.celular,
            fontWeight: '600',
          }}
        >
          {nome}
        </Text>
        <Text
          style={{
            color: cores.textoDeApoio,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: parte.ajuda,
            lineHeight: parte.alturaDaAjuda,
          }}
        >
          {ajuda}
        </Text>
      </View>
    </Pressable>
  );
}

function BotaoDoPilar({
  rotulo,
  icone,
  aberto,
  aoAlternar,
  referencia,
}: {
  rotulo: string;
  icone: NomeDoIcone;
  aberto: boolean;
  aoAlternar: () => void;
  referencia: Ref<ComponentRef<typeof Pressable>>;
}) {
  const { cores } = useTema();
  const { focado, pressionado, sobre, eventos } = useInteracao();
  const encolher = useEncolherAoToque(pressionado);
  const borda = aberto ? seletorDePilar.bordaDoAberto : seletorDePilar.borda;
  return (
    <PressionavelAnimado
      ref={referencia}
      role="button"
      aria-expanded={aberto}
      onPress={aoAlternar}
      {...eventos}
      style={[
        {
          minHeight: alvoMinimo,
          maxWidth: '100%',
          flexDirection: 'row',
          alignItems: 'center',
          gap: espaco.p8,
          // A borda do aberto é mais grossa: o respiro cede a diferença e o
          // botão não se mexe.
          paddingHorizontal: seletorDePilar.respiro - borda,
          borderRadius: raio.pilula,
          borderWidth: borda,
          borderColor: aberto || sobre ? cores.texto : cores.bordaDaOpcao,
          backgroundColor: cores.fundo,
          opacity: pressionado ? estadoDeInteracao.opacidadePressionado : 1,
        },
        encolher,
        estiloDeFoco(cores, focado),
      ]}
    >
      <Icone nome={icone} cor={cores.texto} tamanho={seletorDePilar.icone} />
      <Text
        style={{
          flexShrink: 1,
          color: cores.texto,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.texto.celular,
        }}
      >
        {rotulo}
      </Text>
    </PressionavelAnimado>
  );
}

// Painel das partes (partes.html, "Corrigido"): cor própria, ponta voltada para
// o pilar, título, instrução e uma caixa de marcar por parte.
function PainelDasPartes({
  pilar,
  ponta,
  valor,
  aoAlternar,
}: {
  pilar: (typeof CATALOGO.pilares)[number];
  ponta: number;
  valor: readonly ParteMarcada[];
  aoAlternar: (parte: string) => void;
}) {
  const { cores } = useTema();
  const idDoTitulo = useId();
  const { painel, ponta: medidasDaPonta } = seletorDePilar;
  return (
    <View
      role="group"
      aria-labelledby={idDoTitulo}
      style={{
        marginTop: painel.antes,
        marginBottom: painel.depois,
        paddingTop: painel.respiroDeCima,
        paddingHorizontal: painel.respiroDosLados,
        paddingBottom: painel.respiroDeBaixo,
        borderRadius: painel.raio,
        backgroundColor: cores.painel,
      }}
    >
      <View
        aria-hidden
        style={{
          position: 'absolute',
          top: -medidasDaPonta.sobe,
          left: ponta - medidasDaPonta.lado / 2,
          width: medidasDaPonta.lado,
          height: medidasDaPonta.lado,
          borderTopLeftRadius: medidasDaPonta.raio,
          backgroundColor: cores.painel,
          transform: [{ rotate: '45deg' }],
        }}
      />
      <Text
        id={idDoTitulo}
        role="heading"
        aria-level={3}
        style={{
          color: cores.texto,
          fontFamily: familiaDeFonte.serifada,
          fontSize: seletorDePilar.tituloDoPainel,
          fontWeight: '700',
        }}
      >
        {`Partes de ${pilar.nome}`}
      </Text>
      <Text
        style={{
          marginTop: 2,
          marginBottom: 6,
          color: cores.textoDeApoio,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: seletorDePilar.parte.ajuda,
        }}
      >
        {instrucaoDePilar}
      </Text>
      {pilar.partes.map((parte) => (
        <LinhaDeParte
          key={parte.codigo}
          nome={parte.nome}
          ajuda={parte.ajuda}
          marcada={valor.some(
            (marcacao) =>
              marcacao.pilar === pilar.codigo &&
              marcacao.parte === parte.codigo,
          )}
          aoAlternar={() => aoAlternar(parte.codigo)}
        />
      ))}
    </View>
  );
}

type Props = {
  valor: readonly ParteMarcada[];
  aoMudar: (valor: ParteMarcada[]) => void;
};

// Pilares e partes (D-02; redesenho, partes.html): 7 pilares × 3 partes do
// catálogo, várias partes marcadas. O pilar tocado abre as partes no painel
// abaixo da linha dele; só um fica aberto, e tocar de novo fecha. Fechado, o
// botão mostra o que foi marcado; aberto não, para os botões não mudarem de
// lugar durante a marcação. Estado controlado; o valor sai na ordem do catálogo.
export function SeletorDePilarEParte({ valor, aoMudar }: Props) {
  const [aberto, definirAberto] = useState<string | null>(null);
  // Fechando, o painel ainda mostra o pilar que estava aberto.
  const [mostrado, definirMostrado] = useState<string | null>(null);
  const [lugar, definirLugar] = useState({ depoisDe: '', ponta: 0 });
  const botoes = useRef<Record<string, HTMLElement | null>>({});
  const painel = useRef<ComponentRef<typeof View>>(null);
  const largura = useLarguraDaJanela();

  // O painel entra depois do último botão da linha do pilar aberto. A linha só se
  // conhece medindo, com o painel fora do fluxo e antes de a tela ser pintada.
  // As fontes do app podem chegar depois do primeiro desenho e mudar as linhas.
  const [fontesProntas, definirFontesProntas] = useState(false);
  useEffect(() => {
    if (typeof document === 'undefined' || !document.fonts) return;
    let montado = true;
    void document.fonts.ready.then(() => {
      if (montado) definirFontesProntas(true);
    });
    return () => {
      montado = false;
    };
  }, []);
  useLayoutEffect(() => {
    const doAberto = aberto ? botoes.current[aberto] : null;
    if (!aberto || !doAberto) return;
    const noDoPainel = painel.current as unknown as HTMLElement | null;
    if (noDoPainel?.style) noDoPainel.style.display = 'none';
    const linha = doAberto.offsetTop;
    const depoisDe = CATALOGO.pilares
      .map((pilar) => pilar.codigo)
      .filter((codigo) => botoes.current[codigo]?.offsetTop === linha)
      .pop();
    const ponta = doAberto.offsetLeft + seletorDePilar.ponta.recuo;
    if (noDoPainel?.style) noDoPainel.style.display = '';
    definirLugar((atual) =>
      atual.depoisDe === depoisDe && atual.ponta === ponta
        ? atual
        : { depoisDe: depoisDe ?? aberto, ponta },
    );
  }, [aberto, largura, fontesProntas]);

  const alternarPilar = (codigo: string) => {
    definirAberto(aberto === codigo ? null : codigo);
    definirMostrado(codigo);
  };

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

  const pilarMostrado = CATALOGO.pilares.find(
    (pilar) => pilar.codigo === mostrado,
  );
  const posicaoDoPainel =
    CATALOGO.pilares.findIndex((pilar) => pilar.codigo === lugar.depoisDe) + 1;
  const itens = CATALOGO.pilares.map((pilar) => {
    const marcadas = pilar.partes.filter((parte) =>
      valor.some(
        (marcacao) =>
          marcacao.pilar === pilar.codigo && marcacao.parte === parte.codigo,
      ),
    );
    return (
      <BotaoDoPilar
        key={pilar.codigo}
        referencia={(elemento) => {
          botoes.current[pilar.codigo] = elemento as unknown as HTMLElement;
        }}
        rotulo={
          aberto === pilar.codigo || marcadas.length === 0
            ? pilar.nome
            : `${pilar.nome}: ${marcadas.map((parte) => parte.nome).join(', ')}`
        }
        icone={iconeDoPilar[pilar.codigo] ?? 'pilares'}
        aberto={aberto === pilar.codigo}
        aoAlternar={() => alternarPilar(pilar.codigo)}
      />
    );
  });
  if (pilarMostrado)
    itens.splice(
      posicaoDoPainel || itens.length,
      0,
      <AbreNoLugar
        key={`partes-${pilarMostrado.codigo}`}
        referencia={painel}
        aberto={aberto === pilarMostrado.codigo}
        abreAoNascer
        espacoDoPai={seletorDePilar.entreBotoes}
      >
        <PainelDasPartes
          pilar={pilarMostrado}
          ponta={lugar.ponta}
          valor={valor}
          aoAlternar={(parte) => alternarParte(pilarMostrado.codigo, parte)}
        />
      </AbreNoLugar>,
    );

  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: seletorDePilar.entreBotoes,
      }}
    >
      {itens}
    </View>
  );
}
