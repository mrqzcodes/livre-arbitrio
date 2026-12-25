import { Link } from 'expo-router';
import { Text, View } from 'react-native';
import { Icone } from './icone';
import { estiloDeFoco, useInteracao } from './interacao';
import { useTema } from './tema';
import {
  alvoMinimo,
  avisoDeApoio,
  espaco,
  familiaDeFonte,
  raio,
} from './tokens';

type PropsDoLink = {
  texto: string;
  nome: string;
  href: string;
  // Só o site abre em outra aba. noopener: a página aberta não controla esta;
  // noreferrer: nenhuma referência da página de origem (a rota leva o id).
  foraDoApp?: boolean;
};

function LinkDoCvv({ texto, nome, href, foraDoApp = false }: PropsDoLink) {
  const { cores } = useTema();
  const { focado, sobre, eventos } = useInteracao();
  return (
    <Link
      href={href as never}
      role="link"
      aria-label={nome}
      {...(foraDoApp ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      {...eventos}
      style={[
        {
          display: 'flex',
          justifyContent: 'center',
          minHeight: alvoMinimo,
          borderRadius: raio.media,
          color: sobre ? cores.texto : cores.acaoSecundaria,
          fontFamily: familiaDeFonte.semSerifa,
          fontSize: avisoDeApoio.tamanhoDaLinha,
          textDecorationLine: 'underline',
        },
        estiloDeFoco(cores, focado),
      ]}
    >
      {texto}
    </Link>
  );
}

const textoDaLinha = {
  fontFamily: familiaDeFonte.semSerifa,
  fontSize: avisoDeApoio.tamanhoDaLinha,
} as const;

// Quando mostrar (D-09): marca gravada e anotação não vazia. Única regra das
// duas telas.
export function deveMostrarAvisoDeApoio(registro: {
  alerta_apoio?: boolean | null;
  texto?: string | null;
}): boolean {
  return registro.alerta_apoio === true && (registro.texto ?? '').trim() !== '';
}

// Aviso de apoio (D-09). Só mostra; quem decide quando aparece é a marca
// `alerta_apoio` do registro, gravada pelo repositório. Textos aprovados por Eli
// em 03/12/2026, sem mudança. `nivel` é o do título, abaixo do título do registro.
export function AvisoDeApoio({ nivel = 2 }: { nivel?: 2 | 3 }) {
  const { cores } = useTema();
  const frase = {
    color: cores.texto,
    fontFamily: familiaDeFonte.semSerifa,
    fontSize: avisoDeApoio.tamanhoDaFrase,
    lineHeight: avisoDeApoio.alturaDaFrase,
  } as const;
  return (
    <View
      role="complementary"
      aria-labelledby="titulo-do-aviso-de-apoio"
      style={{
        flexDirection: 'row',
        gap: espaco.p12,
        padding: avisoDeApoio.padding,
        borderRadius: raio.grande,
        backgroundColor: cores.painel,
      }}
    >
      <View aria-hidden style={{ paddingTop: espaco.p4 }}>
        <Icone nome="fone" cor={cores.texto} tamanho={avisoDeApoio.icone} />
      </View>
      <View
        aria-hidden
        style={{ alignSelf: 'stretch', width: 1, backgroundColor: cores.linha }}
      />
      <View style={{ flex: 1, minWidth: 0, gap: espaco.p8 }}>
        <Text
          nativeID="titulo-do-aviso-de-apoio"
          role="heading"
          aria-level={nivel}
          style={{
            color: cores.texto,
            fontFamily: familiaDeFonte.serifada,
            fontSize: avisoDeApoio.tamanhoDoTitulo,
            lineHeight: avisoDeApoio.alturaDoTitulo,
            fontWeight: '700',
          }}
        >
          Apoio emocional
        </Text>
        <Text style={frase}>
          Se quiser conversar com alguém agora, o CVV atende de graça e a
          qualquer hora.
        </Text>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            columnGap: espaco.p8,
          }}
        >
          <Text style={{ ...textoDaLinha, color: cores.texto }}>CVV</Text>
          <Text aria-hidden style={{ ...textoDaLinha, color: cores.texto }}>
            ·
          </Text>
          <LinkDoCvv texto="188" nome="Ligar para o CVV, 188" href="tel:188" />
          <Text aria-hidden style={{ ...textoDaLinha, color: cores.texto }}>
            ·
          </Text>
          <LinkDoCvv
            texto="cvv.org.br"
            nome="Site do CVV, cvv.org.br, abre em outra aba"
            href="https://cvv.org.br"
            foraDoApp
          />
        </View>
        <Text style={frase}>
          Para acompanhamento, procure um psicólogo ou a unidade de saúde mais
          próxima.
        </Text>
      </View>
    </View>
  );
}
