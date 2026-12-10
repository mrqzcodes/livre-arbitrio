import { useState } from 'react';
import { useNoCliente } from './layout';
import {
  TelaNovoRegistro,
  type RascunhoDoRegistro,
} from './tela-novo-registro';
import { TelaRevisarRegistro } from './tela-revisar-registro';
import { TituloDaArea } from './titulo-da-area';

type Props = {
  // "Guardar para sempre" entrega o rascunho. Quem grava é a RG-05.
  aoGuardar: (rascunho: RascunhoDoRegistro) => void;
};

// Fluxo Novo registro e Revisar registro (RG-03 e RG-04) numa só rota. O
// rascunho vive só neste estado, na memória: nunca em URL, histórico,
// localStorage, sessionStorage ou IndexedDB (dado de saúde). Ao sair da rota o
// componente desmonta e o rascunho some. "Voltar ao registro" remonta o
// formulário com o rascunho, sem perder nada, quantas vezes for preciso.
// O título sai no HTML estático; o resto só depois da hidratação, porque os
// controles usam estilos que o HTML estático não pode levar (CSP).
export function FluxoDoRegistro({ aoGuardar }: Props) {
  const noCliente = useNoCliente();
  const [rascunho, definirRascunho] = useState<RascunhoDoRegistro | null>(null);
  const [revisando, definirRevisando] = useState(false);
  // O foco só vai ao título depois da primeira troca de tela.
  const [trocou, definirTrocou] = useState(false);

  const ir = (revisao: boolean) => {
    definirRevisando(revisao);
    definirTrocou(true);
  };

  return (
    <>
      <TituloDaArea
        titulo={revisando ? 'Revisar registro' : 'Novo registro'}
        focar={trocou}
      />
      {!noCliente ? null : revisando && rascunho ? (
        <TelaRevisarRegistro
          rascunho={rascunho}
          aoVoltar={() => ir(false)}
          aoGuardar={aoGuardar}
        />
      ) : (
        <TelaNovoRegistro
          rascunhoInicial={rascunho ?? undefined}
          aoRevisar={(r) => {
            definirRascunho(r);
            ir(true);
          }}
          // Abrir o novo registro com a seleção marcada é da RG-06.
          aoContinuar={() => {}}
        />
      )}
    </>
  );
}
