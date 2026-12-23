import type { NovoRegistro } from '../../dados/repositorio';
import { prazos } from './passo-marcar';
import { chaveDoNovoRegistro, type RascunhoDoRegistro } from './rascunhos';
import {
  RegistroEmPassos,
  type RepositorioDoFluxo,
} from './registro-em-passos';
import { useDiarioEsperado } from './use-diario-esperado';

export const rascunhoVazio: RascunhoDoRegistro = {
  texto: '',
  pilares: [],
  emocoes: [],
  escolha: false,
  prazo_retorno: prazos[0]!.valor,
};

// Rascunho para o que o repositório grava. Com "É uma escolha", o tipo é
// escolha e leva o prazo; senão é vivência. Anotação só com espaços vale como
// sem anotação: o repositório recebe texto vazio (status sem_texto).
export function paraNovoRegistro(
  rascunho: RascunhoDoRegistro,
  continuacaoDe?: string,
): NovoRegistro {
  const texto = rascunho.texto.trim() === '' ? '' : rascunho.texto;
  return {
    tipo: rascunho.escolha ? 'escolha' : 'vivencia',
    texto,
    pilares: rascunho.pilares.map(({ pilar, parte }) => ({ pilar, parte })),
    emocoes: rascunho.emocoes.map(({ emocao, intensidade }) =>
      intensidade ? { emocao, intensidade } : { emocao },
    ),
    ...(rascunho.escolha ? { prazo_retorno: rascunho.prazo_retorno } : {}),
    ...(continuacaoDe ? { continuacao_de: continuacaoDe } : {}),
  };
}

// Novo registro (RG-03 a RG-06), nos passos de RegistroEmPassos.
export function FluxoDoRegistro({
  repositorio,
  aoFechar,
  aoVoltarAoDiario,
}: {
  // Só o que o fluxo usa do repositório; quem passa é a rota.
  repositorio: RepositorioDoFluxo;
  aoFechar: () => void;
  aoVoltarAoDiario: () => void;
}) {
  return (
    <RegistroEmPassos
      repositorio={repositorio}
      diarioEsperado={useDiarioEsperado(repositorio)}
      chave={chaveDoNovoRegistro}
      rascunhoInicial={rascunhoVazio}
      paraGravar={paraNovoRegistro}
      titulos={{
        inicio: 'Novo registro',
        revisao: 'Revisar registro',
        guardado: 'Registro guardado',
      }}
      aoFechar={aoFechar}
      aoVoltarAoDiario={aoVoltarAoDiario}
    />
  );
}
