import { ScrollView, Text, View } from 'react-native';
import {
  SecaoDeBotaoDeIcone,
  SecaoDeBotoes,
} from './catalogo/secoes-de-botoes';
import {
  SecaoDeCampoDeTexto,
  SecaoDeInterruptor,
  SecaoDePilulas,
  SecaoDeSelecaoSegmentada,
} from './catalogo/secoes-de-campos';
import {
  SecaoDeAviso,
  SecaoDeBateria,
  SecaoDeDialogo,
  SecaoDeEtiqueta,
  SecaoDeIcones,
  SecaoDeMensagemDeErro,
  SecaoDePainel,
} from './catalogo/secoes-de-exibicao';
import { SecaoDeMovimento } from './catalogo/secao-de-movimento';
import {
  SecaoDeSeletorDeEmocoes,
  SecaoDeSeletorDePilarEParte,
} from './catalogo/secoes-de-seletores';
import { TemaFixo, useTema } from './tema';
import {
  espaco,
  familiaDeFonte,
  tamanhoDeTexto,
  type NomeDoTema,
} from './tokens';

// Catálogo de desenvolvimento: todos os textos abaixo são de demonstração.
const nomesDosTemas: NomeDoTema[] = ['claro', 'escuro'];

function Componentes() {
  return (
    <View style={{ gap: espaco.p32, padding: espaco.p16 }}>
      <SecaoDeBotoes />
      <SecaoDeBotaoDeIcone />
      <SecaoDeCampoDeTexto />
      <SecaoDeSelecaoSegmentada />
      <SecaoDePilulas />
      <SecaoDeSeletorDePilarEParte />
      <SecaoDeSeletorDeEmocoes />
      <SecaoDeInterruptor />
      <SecaoDeMensagemDeErro />
      <SecaoDeEtiqueta />
      <SecaoDePainel />
      <SecaoDeAviso />
      <SecaoDeDialogo />
      <SecaoDeBateria />
      <SecaoDeIcones />
      <SecaoDeMovimento />
    </View>
  );
}

export function CatalogoDeComponentes() {
  return (
    <ScrollView>
      {nomesDosTemas.map((nome) => (
        <TemaFixo key={nome} nome={nome}>
          <TituloDoTema nome={nome} />
          <Componentes />
        </TemaFixo>
      ))}
    </ScrollView>
  );
}

function TituloDoTema({ nome }: { nome: NomeDoTema }) {
  const { cores } = useTema();
  return (
    <Text
      role="heading"
      aria-level={1}
      style={{
        padding: espaco.p16,
        color: cores.texto,
        fontFamily: familiaDeFonte.serifada,
        fontSize: tamanhoDeTexto.tituloDaPagina.celular,
      }}
    >
      {`Catálogo: tema ${nome}`}
    </Text>
  );
}
