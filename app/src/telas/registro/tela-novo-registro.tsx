import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';
import { CATALOGO } from '../../../../pacotes/dominio/src/catalogo';
import {
  contarCaracteres,
  LIMITE_DE_CARACTERES,
} from '../../../../pacotes/dominio/src/limite-de-texto';
import { Botao } from '../../ui/botao';
import {
  CampoDeTexto,
  formatarComPontoDeMilhar,
} from '../../ui/campo-de-texto';
import { Etiqueta } from '../../ui/etiqueta';
import { Icone } from '../../ui/icone';
import { estiloDeFoco, useInteracao } from '../../ui/interacao';
import { Interruptor } from '../../ui/interruptor';
import { ListaDeSelecao } from '../../ui/lista-de-selecao';
import { SelecaoSegmentada } from '../../ui/selecao';
import {
  contadorDeEmocoes,
  IntensidadeDasEmocoes,
  instrucaoDeEmocoes,
  mensagemSemEmocao,
  selecaoDeEmocoesValida,
  SeletorDeEmocoes,
  type EmocaoMarcada,
} from '../../ui/seletor-de-emocoes';
import {
  contadorDePartes,
  iconeDoPilar,
  instrucaoDePilar,
  selecaoDePilarValida,
  SeletorDePilarEParte,
  type ParteMarcada,
} from '../../ui/seletor-de-pilar-e-parte';
import { useTema } from '../../ui/tema';
import {
  campoDeTexto,
  espaco,
  estadoDeInteracao,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from '../../ui/tokens';

// O que a tela entrega ao tocar em "Revisar registro" (ou em "Continuar em novo
// registro"): o conteúdo do registro ainda não guardado. Os pilares e as
// emoções seguem a ordem do catálogo; o prazo só existe quando é escolha.
export type RascunhoDoRegistro = {
  texto: string;
  pilares: ParteMarcada[];
  emocoes: EmocaoMarcada[];
  escolha: boolean;
  prazo_retorno: string | null;
};

export const mensagemSemPilar = 'Escolha ao menos um pilar.';

// Prazos do retorno, com o código do catálogo; a revisão mostra os mesmos rótulos.
export const prazos = [
  { valor: '7_dias', rotulo: '7 dias' },
  { valor: '30_dias', rotulo: '30 dias' },
  { valor: '3_meses', rotulo: '3 meses' },
];
const prazoInicial = '7_dias';

// Largura da coluna no computador: o guia só desenha o celular (p. 15); no
// computador o conteúdo fica na mesma coluna de leitura.
const larguraDaColuna = 640;

const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function focar(ref: RefObject<unknown>) {
  (ref.current as { focus?: () => void } | null)?.focus?.();
}

type PropsDoCampoDeLista = {
  rotulo: string;
  vazio: string;
  erro: boolean;
  idDoErro: string;
  aoAbrir: () => void;
  botaoRef: RefObject<ComponentRef<typeof View> | null>;
  children?: ReactNode;
};

// Campo que abre uma lista (D-02): painel com o rótulo, o que já foi marcado
// (ou "Escolher ...", em cor de apoio) e a seta. Com erro, borda de 1,5 px.
function CampoDeLista({
  rotulo,
  vazio,
  erro,
  idDoErro,
  aoAbrir,
  botaoRef,
  children,
}: PropsDoCampoDeLista) {
  const { cores } = useTema();
  const { focado, pressionado, eventos } = useInteracao();
  return (
    <Pressable
      ref={botaoRef}
      role="button"
      {...({
        'aria-haspopup': 'dialog',
        ...(erro ? { 'aria-describedby': idDoErro } : {}),
      } as object)}
      onPress={aoAbrir}
      {...eventos}
      style={[
        {
          minHeight: campoDeTexto.alturaMinima,
          flexDirection: 'row',
          alignItems: 'center',
          gap: espaco.p12,
          padding: espaco.p12 - 1.5,
          borderRadius: raio.media,
          borderWidth: 1.5,
          borderColor: erro ? cores.erro : 'transparent',
          backgroundColor: cores.painel,
          opacity: pressionado ? estadoDeInteracao.opacidadePressionado : 1,
        },
        estiloDeFoco(cores, focado),
      ]}
    >
      <View style={{ flex: 1, gap: espaco.p4 }}>
        <Text
          style={{
            color: cores.texto,
            fontFamily: familiaDeFonte.serifada,
            fontSize: tamanhoDeTexto.textoAuxiliar.celular,
          }}
        >
          {rotulo}
        </Text>
        {children ?? (
          <Text
            style={{
              color: cores.textoDeApoio,
              fontFamily: familiaDeFonte.serifada,
              fontSize: tamanhoDeTexto.texto.celular,
            }}
          >
            {vazio}
          </Text>
        )}
      </View>
      <Icone nome="setaParaDireita" cor={cores.texto} tamanho={20} />
    </Pressable>
  );
}

// Mensagem de erro (D-02): ícone e texto na cor do erro, sobre o fundo da tela,
// nunca sobre o painel. Ligada ao campo por aria-describedby.
export function MensagemDeErro({
  id,
  texto,
  alerta,
}: {
  id: string;
  texto: string;
  // Erro que não é de um campo: o leitor de tela anuncia na hora.
  alerta?: boolean;
}) {
  const { cores } = useTema();
  return (
    <View
      id={id}
      role={alerta ? 'alert' : undefined}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: campoDeTexto.entreIconeETexto,
      }}
    >
      <Icone
        nome="alerta"
        cor={cores.erro}
        tamanho={campoDeTexto.iconeDoErro}
      />
      <Text
        style={{
          flex: 1,
          color: cores.erro,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: tamanhoDeTexto.texto.celular,
        }}
      >
        {texto}
      </Text>
    </View>
  );
}

function PartesMarcadas({ valor }: { valor: readonly ParteMarcada[] }) {
  const { cores } = useTema();
  return (
    <View style={{ gap: espaco.p8 }}>
      {valor.map(({ pilar, parte }) => {
        const p = CATALOGO.pilares.find((x) => x.codigo === pilar);
        const pa = p?.partes.find((x) => x.codigo === parte);
        return (
          <View
            key={`${pilar}/${parte}`}
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: espaco.p12,
            }}
          >
            <Icone
              nome={iconeDoPilar[pilar] ?? 'pilares'}
              cor={cores.texto}
              tamanho={20}
            />
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: cores.texto,
                  fontFamily: familiaDeFonte.serifada,
                  fontSize: tamanhoDeTexto.texto.celular,
                  fontWeight: '700',
                }}
              >
                {`${p?.nome ?? pilar} · ${pa?.nome ?? parte}`}
              </Text>
              <Text
                style={{
                  color: cores.textoDeApoio,
                  fontFamily: familiaDeFonte.semSerifa,
                  fontSize: tamanhoDeTexto.textoAuxiliar.celular,
                }}
              >
                {pa?.ajuda ?? ''}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function EmocoesMarcadas({ valor }: { valor: readonly EmocaoMarcada[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p8 }}>
      {valor.map(({ emocao }) => {
        const nome = CATALOGO.emocoes.find((e) => e.codigo === emocao)?.nome;
        return <Etiqueta key={emocao} rotulo={maiuscula(nome ?? emocao)} />;
      })}
    </View>
  );
}

type Props = {
  // Chamado ao tocar em "Revisar registro" com pilar e emoção marcados.
  aoRevisar: (rascunho: RascunhoDoRegistro) => void;
  // Chamado ao tocar em "Continuar em novo registro" (só com 5.000 caracteres),
  // com a mesma validação. Abrir o novo registro é da RG-06.
  aoContinuar?: (rascunho: RascunhoDoRegistro) => void;
  // Para voltar da revisão sem perder nada (RG-04).
  rascunhoInicial?: RascunhoDoRegistro;
};

type Lista = 'pilar' | 'emocoes' | null;

// Tela Novo registro (guia p. 15, p. 18 e D-02): anotação opcional com
// contador, pilar e parte, emoções e intensidade, "É uma escolha" com o prazo e
// "Revisar registro". Os dois botões da tela nunca ficam desativados: sem
// pilar ou sem emoção, o campo ganha o erro e o foco. Nada do conteúdo sai
// daqui além do rascunho entregue pelo callback: nem rota, nem log.
export function TelaNovoRegistro({
  aoRevisar,
  aoContinuar,
  rascunhoInicial,
}: Props) {
  const { cores } = useTema();
  const id = useId();
  const [texto, definirTexto] = useState(rascunhoInicial?.texto ?? '');
  const [pilares, definirPilares] = useState<ParteMarcada[]>(
    rascunhoInicial?.pilares ?? [],
  );
  const [emocoes, definirEmocoes] = useState<EmocaoMarcada[]>(
    rascunhoInicial?.emocoes ?? [],
  );
  const [escolha, definirEscolha] = useState(rascunhoInicial?.escolha ?? false);
  const [prazo, definirPrazo] = useState(
    rascunhoInicial?.prazo_retorno ?? prazoInicial,
  );
  const [tentou, definirTentou] = useState(false);
  const [lista, definirLista] = useState<Lista>(null);
  // Marcações da lista aberta; só viram as da tela ao confirmar.
  const [dosPilares, definirDosPilares] = useState<ParteMarcada[]>([]);
  const [dasEmocoes, definirDasEmocoes] = useState<EmocaoMarcada[]>([]);
  const botaoDosPilares = useRef<ComponentRef<typeof View>>(null);
  const botaoDasEmocoes = useRef<ComponentRef<typeof View>>(null);
  const formulario = useRef<ComponentRef<typeof View>>(null);
  const aberturaAnterior = useRef<Lista>(null);

  const semPilar = tentou && !selecaoDePilarValida(pilares);
  const semEmocao = tentou && !selecaoDeEmocoesValida(emocoes);
  const idDoErroDePilar = `${id}-erro-pilar`;
  const idDoErroDeEmocao = `${id}-erro-emocao`;
  const noLimite = contarCaracteres(texto) >= LIMITE_DE_CARACTERES;

  // Lista aberta: o resto da tela fica inerte. Ao fechar, o foco volta ao
  // campo que abriu a lista (D-02).
  useEffect(() => {
    const no = formulario.current as unknown as HTMLElement | null;
    if (typeof no?.setAttribute === 'function') {
      if (lista) no.setAttribute('inert', '');
      else no.removeAttribute('inert');
    }
    const antes = aberturaAnterior.current;
    aberturaAnterior.current = lista;
    if (lista === null && antes !== null) {
      focar(antes === 'pilar' ? botaoDosPilares : botaoDasEmocoes);
    }
  }, [lista]);

  const abrirPilar = () => {
    definirDosPilares(pilares);
    definirLista('pilar');
  };
  const abrirEmocoes = () => {
    definirDasEmocoes(emocoes);
    definirLista('emocoes');
  };

  const rascunho = (): RascunhoDoRegistro => ({
    texto,
    pilares,
    emocoes,
    escolha,
    prazo_retorno: escolha ? prazo : null,
  });

  // O foco só vai ao campo com erro depois do render que mostra a mensagem:
  // assim o campo já tem aria-describedby quando recebe o foco e o leitor de
  // tela anuncia o erro. Cada nova tentativa muda o contador e refaz o foco.
  const [tentativas, definirTentativas] = useState(0);
  useEffect(() => {
    if (tentativas === 0) return;
    if (!selecaoDePilarValida(pilares)) focar(botaoDosPilares);
    else if (!selecaoDeEmocoesValida(emocoes)) focar(botaoDasEmocoes);
    // Só a tentativa dispara o foco; as marcações lidas são as do render dela.
  }, [tentativas]);

  const seguir = (entregar: (r: RascunhoDoRegistro) => void) => {
    definirTentou(true);
    if (!selecaoDePilarValida(pilares) || !selecaoDeEmocoesValida(emocoes)) {
      definirTentativas((n) => n + 1);
      return;
    }
    entregar(rascunho());
  };

  const aviso: ViewStyle = { gap: espaco.p12 };

  return (
    <>
      <View
        ref={formulario}
        style={{
          width: '100%',
          maxWidth: larguraDaColuna,
          paddingHorizontal: espaco.p16,
          paddingBottom: espaco.p24,
          gap: espaco.p16,
        }}
      >
        <CampoDeTexto
          rotulo="Anotação (opcional)"
          valor={texto}
          aoMudar={definirTexto}
          comLimite
          linhas={2}
          familiaDoTexto="serifada"
          spellCheck={false}
          autoComplete="off"
        />

        {/* Aparece ao chegar a 5.000 (guia, p. 18). A região fica sempre no
            lugar para o leitor de tela anunciar quando o aviso entrar. */}
        <View role="status" style={aviso}>
          {noLimite ? (
            <>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: espaco.p12,
                }}
              >
                <Icone nome="lapis" cor={cores.texto} />
                <Text
                  style={{
                    flex: 1,
                    color: cores.texto,
                    fontFamily: familiaDeFonte.serifada,
                    fontSize: tamanhoDeTexto.texto.celular,
                  }}
                >
                  {`${formatarComPontoDeMilhar(LIMITE_DE_CARACTERES)} / ${formatarComPontoDeMilhar(LIMITE_DE_CARACTERES)} caracteres`}
                </Text>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: espaco.p12,
                }}
              >
                <Icone nome="camadas" cor={cores.texto} />
                <Text
                  style={{
                    flex: 1,
                    color: cores.texto,
                    fontFamily: familiaDeFonte.serifada,
                    fontSize: tamanhoDeTexto.texto.celular,
                  }}
                >
                  Os pilares e as emoções já vão marcados no próximo registro.
                </Text>
              </View>
              <Botao
                rotulo="Continuar em novo registro"
                aoPressionar={() => seguir((r) => aoContinuar?.(r))}
              />
            </>
          ) : null}
        </View>

        <View style={{ gap: espaco.p8 }}>
          <CampoDeLista
            rotulo="Pilar e parte"
            vazio="Escolher pilar e parte"
            erro={semPilar}
            idDoErro={idDoErroDePilar}
            aoAbrir={abrirPilar}
            botaoRef={botaoDosPilares}
          >
            {pilares.length > 0 ? <PartesMarcadas valor={pilares} /> : null}
          </CampoDeLista>
          {semPilar ? (
            <MensagemDeErro id={idDoErroDePilar} texto={mensagemSemPilar} />
          ) : null}
        </View>

        <View style={{ gap: espaco.p8 }}>
          <CampoDeLista
            rotulo="Emoções"
            vazio="Escolher emoções"
            erro={semEmocao}
            idDoErro={idDoErroDeEmocao}
            aoAbrir={abrirEmocoes}
            botaoRef={botaoDasEmocoes}
          >
            {emocoes.length > 0 ? <EmocoesMarcadas valor={emocoes} /> : null}
          </CampoDeLista>
          {semEmocao ? (
            <MensagemDeErro id={idDoErroDeEmocao} texto={mensagemSemEmocao} />
          ) : null}
        </View>

        {emocoes.length > 0 ? (
          <View style={{ gap: espaco.p8 }}>
            <Text
              style={{
                color: cores.texto,
                fontFamily: familiaDeFonte.serifada,
                fontSize: tamanhoDeTexto.texto.celular,
              }}
            >
              Intensidade (opcional)
            </Text>
            <IntensidadeDasEmocoes valor={emocoes} aoMudar={definirEmocoes} />
          </View>
        ) : null}

        <View
          style={{
            gap: espaco.p8,
            paddingTop: espaco.p8,
            borderTopWidth: 1,
            borderTopColor: cores.linha,
          }}
        >
          <Interruptor
            rotulo="É uma escolha"
            ligado={escolha}
            aoAlternar={definirEscolha}
          />
          {escolha ? (
            <View style={{ gap: espaco.p8 }}>
              <Text
                style={{
                  color: cores.texto,
                  fontFamily: familiaDeFonte.serifada,
                  fontSize: tamanhoDeTexto.texto.celular,
                }}
              >
                Prazo de retorno
              </Text>
              <SelecaoSegmentada
                nome="Prazo de retorno"
                opcoes={prazos}
                valor={prazo}
                aoMudar={definirPrazo}
              />
            </View>
          ) : null}
        </View>

        <Botao
          rotulo="Revisar registro"
          aoPressionar={() => seguir(aoRevisar)}
        />
      </View>

      {lista === 'pilar' ? (
        <ListaDeSelecao
          titulo="Pilar e parte"
          instrucao={instrucaoDePilar}
          contador={contadorDePartes(dosPilares.length)}
          aoConfirmar={() => {
            definirPilares(dosPilares);
            definirLista(null);
          }}
          aoFechar={() => definirLista(null)}
        >
          <SeletorDePilarEParte
            valor={dosPilares}
            aoMudar={definirDosPilares}
            semTextosDeApoio
          />
        </ListaDeSelecao>
      ) : null}
      {lista === 'emocoes' ? (
        <ListaDeSelecao
          titulo="Emoções"
          instrucao={instrucaoDeEmocoes}
          contador={contadorDeEmocoes(dasEmocoes.length)}
          aoConfirmar={() => {
            definirEmocoes(dasEmocoes);
            definirLista(null);
          }}
          aoFechar={() => definirLista(null)}
        >
          <SeletorDeEmocoes
            valor={dasEmocoes}
            aoMudar={definirDasEmocoes}
            semTextosDeApoio
          />
        </ListaDeSelecao>
      ) : null}
    </>
  );
}
