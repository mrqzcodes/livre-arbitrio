import type {
  MarcaDaEscolha,
  RegistroCompleto,
} from '../../../dados/repositorio';
import { registro } from '../../registro-aberto/testes/fixtures';
import type { FonteDaArea } from '../use-escolhas-e-retornos';

// Hoje nos testes: 22 de novembro de 2026.
export function fonteDaArea(
  registros: RegistroCompleto[],
  marcas: MarcaDaEscolha[] = [],
): FonteDaArea {
  return {
    observarRegistros: (ouvinte) => {
      ouvinte(registros);
      return () => {};
    },
    listarMarcas: async () => marcas,
  };
}

// Fora de ordem de propósito: a ordem vem do domínio.
export const aguardandoMaisLonge = registro({
  id: 'ag-2',
  tipo: 'escolha',
  texto: 'Aguardando segunda.',
  prazo_retorno: '7_dias',
  quando: [2026, 11, 12, 9, 0],
});
export const aguardandoMaisPerto = registro({
  id: 'ag-1',
  tipo: 'escolha',
  texto: 'Aguardando primeira.',
  prazo_retorno: '7_dias',
  quando: [2026, 11, 10, 9, 0],
});
export const antesDoPrazoLonge = registro({
  id: 'an-2',
  tipo: 'escolha',
  texto: 'Antes segunda.',
  prazo_retorno: '30_dias',
  quando: [2026, 11, 20, 9, 0],
});
export const antesDoPrazoPerto = registro({
  id: 'an-1',
  tipo: 'escolha',
  texto: 'Antes primeira.',
  prazo_retorno: '7_dias',
  quando: [2026, 11, 21, 9, 0],
});
export const comRetornoAntiga = registro({
  id: 'cr-1',
  tipo: 'escolha',
  texto: 'Escolha antiga.',
  prazo_retorno: '7_dias',
  quando: [2026, 11, 5, 9, 0],
});
export const retornoDaAntiga = registro({
  id: 'rt-1',
  tipo: 'retorno',
  escolha_id: 'cr-1',
  texto: 'Retorno da antiga.',
  quando: [2026, 11, 13, 9, 0],
});
export const comRetornoRecente = registro({
  id: 'cr-2',
  tipo: 'escolha',
  texto: 'Escolha recente.',
  prazo_retorno: '7_dias',
  quando: [2026, 11, 8, 9, 0],
});
export const retornoDaRecente = registro({
  id: 'rt-2',
  tipo: 'retorno',
  escolha_id: 'cr-2',
  texto: 'Retorno da recente.',
  quando: [2026, 11, 16, 9, 0],
});
export const semRetorno = registro({
  id: 'sr-1',
  tipo: 'escolha',
  texto: 'Sem retorno um.',
  prazo_retorno: '7_dias',
  quando: [2026, 11, 3, 9, 0],
});
export const marcaSemRetorno: MarcaDaEscolha = {
  escolha_id: 'sr-1',
  agora_nao: false,
  pedido_apagado: true,
};

export const todas: RegistroCompleto[] = [
  antesDoPrazoLonge,
  retornoDaAntiga,
  aguardandoMaisLonge,
  comRetornoAntiga,
  semRetorno,
  antesDoPrazoPerto,
  retornoDaRecente,
  aguardandoMaisPerto,
  comRetornoRecente,
];
