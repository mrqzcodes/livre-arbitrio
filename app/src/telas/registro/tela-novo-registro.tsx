import {
  contarCaracteres,
  LIMITE_DE_CARACTERES,
} from '@livre-arbitrio/dominio';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { Text, View } from 'react-native';
import { Botao } from '../../ui/botao';
import { CampoDeTexto } from '../../ui/campo-de-texto';
import { ListaDeSelecao } from '../../ui/lista-de-selecao';
import { MensagemDeErro } from '../../ui/mensagem-de-erro';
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
  instrucaoDePilar,
  selecaoDePilarValida,
  SeletorDePilarEParte,
  type ParteMarcada,
} from '../../ui/seletor-de-pilar-e-parte';
import { useTema } from '../../ui/tema';
import { espaco, familiaDeFonte, tamanhoDeTexto } from '../../ui/tokens';
import { AvisoDoLimite } from './aviso-do-limite';
import { CampoDeLista } from './campo-de-lista';
import { EmocoesMarcadas, PartesMarcadas } from './marcadas';
import { SecaoDeEscolha } from './secao-de-escolha';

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

function focar(ref: RefObject<unknown>) {
  (ref.current as { focus?: () => void } | null)?.focus?.();
}

type Props = {
  // Chamado ao tocar em "Revisar registro" com pilar e emoção marcados.
  aoRevisar: (rascunho: RascunhoDoRegistro) => void;
  // Chamado ao tocar em "Continuar em novo registro" (só com 5.000 caracteres),
  // com a mesma validação. Abrir o novo registro é da RG-06.
  aoContinuar?: (rascunho: RascunhoDoRegistro) => void;
  // Para voltar da revisão sem perder nada (RG-04).
  rascunhoInicial?: RascunhoDoRegistro;
  // Retorno (ER-02): sem "É uma escolha" e sem prazo.
  semEscolha?: boolean;
  // Peça fixa antes da anotação (a escolha de origem do retorno).
  topo?: ReactNode;
  // Texto de ajuda entre a anotação e os campos de pilar e emoção.
  ajuda?: string;
  // Rótulo do botão que segue para a revisão.
  rotuloDeRevisar?: string;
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
  semEscolha = false,
  topo,
  ajuda,
  rotuloDeRevisar = 'Revisar registro',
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
    escolha: semEscolha ? false : escolha,
    prazo_retorno: !semEscolha && escolha ? prazo : null,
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
      definirTentativas((tentativaAtual) => tentativaAtual + 1);
      return;
    }
    entregar(rascunho());
  };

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
        {topo}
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

        <AvisoDoLimite
          noLimite={noLimite}
          aoContinuar={() =>
            seguir((rascunhoPronto) => aoContinuar?.(rascunhoPronto))
          }
        />

        {ajuda ? (
          <Text
            style={{
              color: cores.textoDeApoio,
              fontFamily: familiaDeFonte.semSerifa,
              fontSize: tamanhoDeTexto.texto.celular,
            }}
          >
            {ajuda}
          </Text>
        ) : null}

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

        {semEscolha ? null : (
          <SecaoDeEscolha
            escolha={escolha}
            aoMudarEscolha={definirEscolha}
            prazos={prazos}
            prazo={prazo}
            aoMudarPrazo={definirPrazo}
          />
        )}

        <Botao
          rotulo={rotuloDeRevisar}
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
