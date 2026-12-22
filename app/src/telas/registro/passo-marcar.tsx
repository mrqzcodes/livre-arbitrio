import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentRef,
  type RefObject,
} from 'react';
import { Text, View } from 'react-native';
import { AbreNoLugar } from '../../ui/abre-no-lugar';
import { Botao } from '../../ui/botao';
import { Interruptor } from '../../ui/interruptor';
import { MensagemDeErro } from '../../ui/mensagem-de-erro';
import { GrupoDeOpcoesUnicas } from '../../ui/selecao';
import {
  IntensidadeDasEmocoes,
  mensagemSemEmocao,
  selecaoDeEmocoesValida,
  SeletorDeEmocoes,
  TituloDeGrupo,
} from '../../ui/seletor-de-emocoes';
import {
  selecaoDePilarValida,
  SeletorDePilarEParte,
} from '../../ui/seletor-de-pilar-e-parte';
import { useTema } from '../../ui/tema';
import {
  familiaDeFonte,
  registroEmPassos,
  tamanhoDeTexto,
} from '../../ui/tokens';
import { Passo } from './passo';
import type { RascunhoDoRegistro } from './rascunhos';

export const mensagemSemPilar = 'Escolha ao menos um pilar.';

// Prazos do retorno, com o código do catálogo.
export const prazos = [
  { valor: '7_dias', rotulo: '7 dias' },
  { valor: '30_dias', rotulo: '30 dias' },
  { valor: '3_meses', rotulo: '3 meses' },
];

const { corpo } = registroEmPassos;

// Passo 2 (redesenho, F1): pilares e partes, emoções, intensidade e "É uma
// escolha" com o prazo, tudo na própria página, sem lista nem Confirmar. O botão
// nunca fica desativado: sem pilar ou sem emoção, aparece o erro e o foco vai ao
// grupo que falta.
export function PassoMarcar({
  rascunho,
  aoMudar,
  ajuda,
  semEscolha = false,
  rotuloDeRevisar,
  aoSeguir,
  referencia,
}: {
  rascunho: RascunhoDoRegistro;
  aoMudar: (mudanca: Partial<RascunhoDoRegistro>) => void;
  // Antes dos pilares (o retorno).
  ajuda?: string;
  // Retorno (ER-02): sem "É uma escolha" e sem prazo.
  semEscolha?: boolean;
  rotuloDeRevisar: string;
  aoSeguir: () => void;
  // "Pilar e parte": recebe o foco ao abrir o passo.
  referencia: RefObject<ComponentRef<typeof Text> | null>;
}) {
  const { cores } = useTema();
  const idDoErro = useId();
  const tituloDasEmocoes = useRef<ComponentRef<typeof Text>>(null);
  // Cada tentativa refaz o foco e o anúncio, também quando o erro é o mesmo.
  const [tentativas, definirTentativas] = useState(0);
  const { pilares, emocoes, escolha, prazo_retorno: prazo } = rascunho;
  const falta = !selecaoDePilarValida(pilares)
    ? 'pilar'
    : !selecaoDeEmocoesValida(emocoes)
      ? 'emocao'
      : null;
  const erro = tentativas > 0 ? falta : null;

  // Depois do desenho com a mensagem: o título já tem aria-describedby quando
  // recebe o foco.
  useEffect(() => {
    if (tentativas === 0) return;
    const alvo = falta === 'pilar' ? referencia : tituloDasEmocoes;
    (alvo.current as { focus?: () => void } | null)?.focus?.();
    // Só a tentativa dispara o foco; `falta` é o do desenho dela.
  }, [tentativas]);

  return (
    <Passo
      peDoPasso={
        <>
          {erro ? (
            <MensagemDeErro
              key={tentativas}
              id={idDoErro}
              texto={erro === 'pilar' ? mensagemSemPilar : mensagemSemEmocao}
              alerta
            />
          ) : null}
          <Botao
            rotulo={rotuloDeRevisar}
            aoPressionar={() => {
              if (falta) definirTentativas((numero) => numero + 1);
              else aoSeguir();
            }}
          />
        </>
      }
    >
      {ajuda ? (
        <Text
          style={{
            color: cores.texto,
            fontFamily: familiaDeFonte.semSerifa,
            fontSize: tamanhoDeTexto.texto.celular,
          }}
        >
          {ajuda}
        </Text>
      ) : null}
      <View style={{ gap: corpo.entreItens }}>
        <TituloDeGrupo
          texto="Pilar e parte"
          referencia={referencia}
          descritoPor={erro === 'pilar' ? idDoErro : undefined}
        />
        <SeletorDePilarEParte
          valor={pilares}
          aoMudar={(novos) => aoMudar({ pilares: novos })}
        />
      </View>
      <SeletorDeEmocoes
        valor={emocoes}
        aoMudar={(novas) => aoMudar({ emocoes: novas })}
        referencia={tituloDasEmocoes}
        descritoPor={erro === 'emocao' ? idDoErro : undefined}
      />
      {emocoes.length > 0 ? (
        <View style={{ gap: registroEmPassos.intensidade.entreEmocoes }}>
          <TituloDeGrupo texto="Intensidade (opcional)" />
          <IntensidadeDasEmocoes
            valor={emocoes}
            aoMudar={(novas) => aoMudar({ emocoes: novas })}
          />
        </View>
      ) : null}
      {semEscolha ? null : (
        <>
          <Interruptor
            rotulo="É uma escolha"
            ligado={escolha}
            aoAlternar={(ligado) => aoMudar({ escolha: ligado })}
          />
          <AbreNoLugar aberto={escolha} espacoDoPai={corpo.entreItens}>
            <GrupoDeOpcoesUnicas
              nome="Prazo de retorno"
              opcoes={prazos}
              valor={prazo}
              aoMudar={(novo) => aoMudar({ prazo_retorno: novo })}
            />
          </AbreNoLugar>
        </>
      )}
    </Passo>
  );
}
