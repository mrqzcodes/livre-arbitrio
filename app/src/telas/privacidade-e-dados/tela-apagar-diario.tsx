import { Link, useRouter, type Href } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { repositorioDoApp } from '../../dados/repositorio-do-app';
import type { RepositorioDoDiario } from '../../dados/repositorio';
import { Botao } from '../../ui/botao';
import { CampoDeTexto } from '../../ui/campo-de-texto';
import { MensagemDeErro } from '../../ui/mensagem-de-erro';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { estiloDeFoco, useInteracao } from '../../ui/interacao';
import { useLayoutDeCelular } from '../../ui/layout';
import { useTema } from '../../ui/tema';
import {
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { adotarIdentificadorAtual } from '../boas-vindas/diario-apagado-em-outra-aba';
import { definirAvisoDeDiarioApagado } from '../boas-vindas/estado';
import { esquecerAVolta } from '../diario/volta-ao-diario';
import { apagarTodosOsRascunhos } from '../registro/rascunhos';
import { PaginaInterna } from './pagina-interna';
import { rotasDePrivacidade } from './rotas';
import { textos } from './textos';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    lista: { gap: espaco.p8 },
    item: { flexDirection: 'row', gap: espaco.p8 },
    texto: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    textoNoComputador: { fontSize: tamanhoDeTexto.texto.computador },
    link: {
      borderRadius: raio.media,
      color: paleta.acaoSecundaria,
      textDecorationLine: 'underline',
    },
    botoes: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p12 },
  }),
);

type Props = {
  repositorio?: Pick<
    RepositorioDoDiario,
    'apagarDiario' | 'lerIdentificadorDoDiario'
  >;
};

// A palavra vale com maiúsculas ou minúsculas e sem espaços nas pontas (D-06).
export const palavraConfere = (digitado: string) =>
  digitado.trim().toLocaleUpperCase('pt-BR') === textos.palavraDeConfirmacao;

// "exporte o diário", no meio da frase. Com o apagamento em andamento, não navega.
function LinkParaExportar({ parado }: { parado: () => boolean }) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, sobre, eventos } = useInteracao();
  return (
    <Link
      href={rotasDePrivacidade.exportar as Href}
      {...eventos}
      onPress={(evento) => {
        if (parado()) evento.preventDefault();
      }}
      style={[
        estilos.link,
        sobre && { color: cores.texto },
        estiloDeFoco(cores, focado),
      ]}
    >
      {textos.copiaLink}
    </Link>
  );
}

// Apagar o diário inteiro (PD-05; D-06). Depois de apagar, só liga o aviso: o
// portão do layout mostra as boas-vindas (D-07); a tela não navega.
export function TelaApagarDiario({ repositorio = repositorioDoApp }: Props) {
  const estilos = useEstilos();
  const celular = useLayoutDeCelular();
  const [tentativa, definirTentativa] = useState(0);
  const roteador = useRouter();
  const [digitado, definirDigitado] = useState('');
  const [comErro, definirComErro] = useState(false);
  const [apagando, definirApagando] = useState(false);
  const [falhou, definirFalhou] = useState(false);
  const campo = useRef<ComponentRef<typeof TextInput>>(null);
  // A guarda é um ref: dois toques antes da nova renderização não apagam duas vezes.
  const emAndamento = useRef(false);

  const estiloDoTexto = [estilos.texto, !celular && estilos.textoNoComputador];

  // Com o apagamento em andamento, Cancelar e o link não fazem nada.
  const cancelar = () => {
    if (emAndamento.current) return;
    if (roteador.canGoBack()) roteador.back();
    else roteador.replace(rotasDePrivacidade.area as Href);
  };

  async function apagar() {
    if (emAndamento.current) return;
    // A mensagem sai antes de cada tentativa: assim o leitor de tela anuncia
    // de novo uma segunda falha. Cada tentativa mostra só o erro dela.
    definirFalhou(false);
    if (!palavraConfere(digitado)) {
      definirComErro(true);
      definirTentativa((tentativaAtual) => tentativaAtual + 1);
      campo.current?.focus();
      return;
    }
    definirComErro(false);
    emAndamento.current = true;
    definirApagando(true);
    try {
      await repositorio.apagarDiario();
    } catch {
      // Nada foi apagado: a pessoa continua na página com a palavra digitada,
      // e a mensagem aprovada aparece; o erro não vai a log.
      emAndamento.current = false;
      definirApagando(false);
      definirFalhou(true);
      return;
    }
    // Só depois de concluir; o portão mostra as boas-vindas. O identificador
    // novo é desta aba: não pode virar aviso nela mesma.
    void adotarIdentificadorAtual(repositorio);
    apagarTodosOsRascunhos();
    esquecerAVolta();
    definirAvisoDeDiarioApagado();
  }

  return (
    <PaginaInterna titulo={textos.tituloDaConfirmacao}>
      <View role="list" style={estilos.lista}>
        {textos.oQueAcontece.map((linha) => (
          <View key={linha} role="listitem" style={estilos.item}>
            <Text aria-hidden style={estiloDoTexto}>
              {'•'}
            </Text>
            <Text style={[estiloDoTexto, { flex: 1 }]}>{linha}</Text>
          </View>
        ))}
      </View>
      <Text style={estiloDoTexto}>
        {textos.copiaAntes}
        <LinkParaExportar parado={() => emAndamento.current} />
        {textos.copiaDepois}
      </Text>
      <CampoDeTexto
        rotulo={textos.rotuloDoCampo}
        valor={digitado}
        aoMudar={definirDigitado}
        erro={comErro ? textos.erroDoCampo : undefined}
        autoCapitalizar="characters"
        aoEnviar={apagar}
        referencia={campo}
        tentativaDoErro={tentativa}
      />
      {falhou ? (
        <MensagemDeErro
          id="erro-ao-apagar"
          texto={textos.erroAoApagar}
          alerta
        />
      ) : null}
      <View style={estilos.botoes}>
        <Botao rotulo={textos.cancelar} aoPressionar={cancelar} />
        <Botao
          rotulo={textos.apagarDiario}
          variante="apagar"
          ocupado={apagando}
          aoPressionar={apagar}
        />
      </View>
    </PaginaInterna>
  );
}
