import { useRouter, type Href } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { repositorioDoApp } from '../../dados/repositorio-do-app';
import type { RepositorioDoDiario } from '../../dados/repositorio';
import { Botao } from '../../ui/botao';
import { CampoDeTexto } from '../../ui/campo-de-texto';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { useTema } from '../../ui/tema';
import { aoTeclarEnter, estiloDeFoco, useInteracao } from '../../ui/interacao';
import {
  alvoMinimo,
  espaco,
  familiaDeFonte,
  raio,
  tamanhoDeTexto,
} from '../../ui/tokens';
import { definirAvisoDeDiarioApagado } from '../boas-vindas/estado';
import { PaginaInterna } from './pagina-interna';
import { rotasDePrivacidade } from './rotas';
import { textos } from './textos';

const useEstilos = criarEstilosDoTema(() =>
  StyleSheet.create({
    lista: { gap: espaco.p8 },
    item: { flexDirection: 'row', gap: espaco.p8 },
    botoes: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p12 },
  }),
);

type Props = { repositorio?: Pick<RepositorioDoDiario, 'apagarDiario'> };

// A palavra vale com maiúsculas ou minúsculas e sem espaços nas pontas (D-06).
export const palavraConfere = (digitado: string) =>
  digitado.trim().toLocaleUpperCase('pt-BR') === textos.palavraDeConfirmacao;

// Apagar o diário inteiro (PD-05; D-06). Depois de apagar, só liga o aviso: o
// portão do layout mostra as boas-vindas (D-07); a tela não navega.
export function TelaApagarDiario({ repositorio = repositorioDoApp }: Props) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const roteador = useRouter();
  const [digitado, definirDigitado] = useState('');
  const [comErro, definirComErro] = useState(false);
  const [apagando, definirApagando] = useState(false);
  const campo = useRef<ComponentRef<typeof TextInput>>(null);
  // A guarda é um ref: dois toques antes da nova renderização não apagam duas vezes.
  const emAndamento = useRef(false);

  const cancelar = () =>
    roteador.canGoBack()
      ? roteador.back()
      : roteador.replace(rotasDePrivacidade.area as Href);

  async function apagar() {
    if (emAndamento.current) return;
    if (!palavraConfere(digitado)) {
      definirComErro(true);
      campo.current?.focus();
      return;
    }
    emAndamento.current = true;
    definirApagando(true);
    try {
      await repositorio.apagarDiario();
    } catch {
      // Nada foi apagado: a pessoa continua na página com a palavra digitada,
      // e o erro não vai a log. Não há texto aprovado para essa falha.
      emAndamento.current = false;
      definirApagando(false);
      return;
    }
    // Só depois de concluir; o portão mostra as boas-vindas.
    definirAvisoDeDiarioApagado();
  }

  return (
    <PaginaInterna titulo={textos.tituloDaConfirmacao}>
      <View style={estilos.lista}>
        {textos.oQueAcontece.map((linha) => (
          <View key={linha} style={estilos.item}>
            <Text style={estiloDoTexto(cores.texto)}>{'•'}</Text>
            <Text style={[estiloDoTexto(cores.texto), { flex: 1 }]}>
              {linha}
            </Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Text style={estiloDoTexto(cores.texto)}>{textos.copiaAntes}</Text>
        <LinkParaExportar
          aoAbrir={() => roteador.push(rotasDePrivacidade.exportar as Href)}
        />
        <Text style={estiloDoTexto(cores.texto)}>{textos.copiaDepois}</Text>
      </View>
      <CampoDeTexto
        rotulo={textos.rotuloDoCampo}
        valor={digitado}
        aoMudar={definirDigitado}
        erro={comErro ? textos.erroDoCampo : undefined}
        autoCapitalizar="characters"
        aoEnviar={apagar}
        referencia={campo}
      />
      <View style={estilos.botoes}>
        <Botao
          rotulo={textos.cancelar}
          variante="secundario"
          aoPressionar={cancelar}
        />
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

// Link de texto de 44 px, no azul ardósia. Sem `Link asChild`: o roteador
// recusa estilos em lista no filho.
function LinkParaExportar({ aoAbrir }: { aoAbrir: () => void }) {
  const { cores } = useTema();
  const { focado, eventos } = useInteracao();
  return (
    <Pressable
      role="link"
      onPress={aoAbrir}
      {...aoTeclarEnter(aoAbrir)}
      {...eventos}
      style={[
        {
          minHeight: alvoMinimo,
          justifyContent: 'center',
          borderRadius: raio.media,
        },
        estiloDeFoco(cores, focado),
      ]}
    >
      <Text
        style={[
          estiloDoTexto(cores.acaoSecundaria),
          {
            fontFamily: familiaDeFonte.serifada,
            textDecorationLine: 'underline',
          },
        ]}
      >
        {textos.copiaLink}
      </Text>
    </Pressable>
  );
}

function estiloDoTexto(cor: string) {
  return {
    color: cor,
    fontFamily: familiaDeFonte.semSerifa,
    fontSize: tamanhoDeTexto.texto.celular,
  };
}
