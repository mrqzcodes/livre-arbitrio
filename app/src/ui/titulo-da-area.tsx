import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { semAnelDoNavegador } from './interacao';
import { useLayoutDeCelular } from './layout';
import { useTema } from './tema';
import { coresPorVariavel } from './tema-inicial';
import { espaco, familiaDeFonte, tamanhoDeTexto } from './tokens';

type Props = {
  titulo: string;
  // Leva o foco ao título (web) quando ele muda. Serve às trocas de tela dentro
  // da mesma rota, como Novo registro e Revisar registro: o leitor de tela
  // anuncia a tela nova.
  focar?: boolean;
  // Com `focar`: não rola a página até o título (ao voltar a uma lista que já
  // está na posição da pessoa).
  semRolar?: boolean;
  // Nível do título: 1 na página; 2 quando o título abre uma aba dentro de uma
  // página que já tem o seu (Meu diário).
  nivel?: 1 | 2;
};

// Na web, tudo vem de classes (StyleSheet.create), com a cor pela variável CSS
// do tema: o HTML estático não pode levar atributo style (CSP). O tamanho do
// computador é outra classe, escolhida só depois da medição da janela; o HTML
// estático e a hidratação usam a do celular.
const estilos = StyleSheet.create({
  caixa: { padding: espaco.p16 },
  titulo: {
    color: coresPorVariavel.texto,
    fontFamily: familiaDeFonte.serifada,
    fontSize: tamanhoDeTexto.tituloDaPagina.celular,
    fontWeight: '700',
  },
  tituloNoComputador: {
    fontSize: tamanhoDeTexto.tituloDaPagina.computador,
  },
});

export function TituloDaArea({
  titulo,
  focar = false,
  semRolar = false,
  nivel = 1,
}: Props) {
  const { cores } = useTema();
  const celular = useLayoutDeCelular();
  const web = Platform.OS === 'web';
  const ref = useRef<ComponentRef<typeof Text>>(null);
  useEffect(() => {
    if (!web || !focar) return;
    (ref.current as unknown as HTMLElement | null)?.focus(
      semRolar ? { preventScroll: true } : undefined,
    );
  }, [web, focar, semRolar, titulo]);
  // Quem recebeu o foco por código continua a aceitá-lo: sem o tabindex, o
  // navegador tiraria o foco daqui quando `focar` acaba (VF-25).
  const [focavel, definirFocavel] = useState(focar);
  if (focar && !focavel) definirFocavel(true);
  const estilo = celular
    ? estilos.titulo
    : [estilos.titulo, estilos.tituloNoComputador];
  const base = web
    ? estilo
    : StyleSheet.flatten([estilo, { color: cores.texto }]);
  return (
    <View style={estilos.caixa}>
      <Text
        ref={ref}
        {...(focavel ? ({ tabIndex: -1 } as object) : {})}
        role="heading"
        aria-level={nivel}
        // Sem contorno no foco por código (o título não é um controle). Fica
        // fora do StyleSheet para não mudar o CSS do HTML estático (CSP).
        style={focavel ? [base, semAnelDoNavegador] : base}
      >
        {titulo}
      </Text>
    </View>
  );
}
