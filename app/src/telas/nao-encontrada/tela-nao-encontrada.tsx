import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { areaSegura } from '../../ui/area-segura';
import { Botao } from '../../ui/botao';
import {
  focarTituloDaTela,
  focarTituloSeFocoPerdido,
} from '../../ui/foco-ao-voltar';
import { useLayoutDeCelular } from '../../ui/layout';
import { Logo } from '../../ui/logo';
import { useTema } from '../../ui/tema';
import {
  espaco,
  familiaDeFonte,
  naoEncontrada,
  tamanhoDeTexto,
} from '../../ui/tokens';

// Endereço que não existe (D-12, PU-04): sem menu, barra nem baterias, e sem
// mostrar o endereço digitado. Só é desenhada no cliente (portao.tsx), por isso o
// estilo pode ir no atributo style, fora do CSS do HTML estático (CSP).
export function TelaNaoEncontrada() {
  const { cores } = useTema();
  const tamanho = useLayoutDeCelular() ? 'celular' : 'computador';
  const roteador = useRouter();
  useEffect(() => {
    focarTituloDaTela();
    // Ao sair, o botão some com o foco: ele vai ao título da tela seguinte.
    return () => void focarTituloSeFocoPerdido();
  }, []);
  return (
    <View style={areaSegura}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View
          role="main"
          style={{
            flexGrow: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: espaco.p16,
          }}
        >
          <View>
            <Logo decorativa altura={naoEncontrada.alturaDaLogo} />
          </View>
          <Text
            role="heading"
            aria-level={1}
            style={{
              marginTop: espaco.p32,
              marginBottom: espaco.p12,
              color: cores.texto,
              fontFamily: familiaDeFonte.serifada,
              fontSize: tamanhoDeTexto.tituloDaPagina[tamanho],
              fontWeight: '700',
              textAlign: 'center',
            }}
          >
            Página não encontrada
          </Text>
          <Text
            style={{
              // `ch` acompanha o tamanho da letra; só a web entende a unidade.
              maxWidth: naoEncontrada.larguraDaFrase as unknown as number,
              marginBottom: espaco.p32,
              color: cores.texto,
              fontFamily: familiaDeFonte.semSerifa,
              fontSize: tamanhoDeTexto.texto[tamanho],
              textAlign: 'center',
            }}
          >
            {/* Espaço inseparável: o nome do app não quebra entre linhas. */}
            {'Este endereço não existe no Livre\u00a0Arbítrio.'}
          </Text>
          <Botao
            rotulo="Ir para Meu diário"
            // No lugar do endereço errado: o "voltar" não cai nele de novo.
            aoPressionar={() => roteador.replace('/meu-diario')}
          />
        </View>
      </ScrollView>
    </View>
  );
}
