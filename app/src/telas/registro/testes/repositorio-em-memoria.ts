import {
  dataDoRetorno,
  pesoFinal,
  ordenarEmocoes,
  ordenarPilares,
} from '@livre-arbitrio/dominio';
import { diaLocalDe } from '../../../dados/dia-local';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type {
  NovoRegistro,
  Registro,
  RegistroCompleto,
  RepositorioDoDiario,
} from '../../../dados/repositorio';

// Repositório em memória para testes de tela: cumpre o contrato de
// buscarRegistro, guardarRegistro e listarRegistros e avisa quem observa, como o Dexie. Calcula
// com as mesmas funções do domínio (nota das emoções, peso final, data do
// retorno), sem refazer regra. Não mexe em app/src/dados.
export function repositorioEmMemoria(agora: () => Date = () => new Date()) {
  const registros: RegistroCompleto[] = [];
  const ouvintes = new Set<(r: RegistroCompleto[]) => void>();
  const avisar = () => {
    const lista = [...registros].reverse();
    ouvintes.forEach((ouvinte) => ouvinte(lista));
  };
  let sequencia = 0;
  const repositorio: Pick<
    RepositorioDoDiario,
    | 'buscarRegistro'
    | 'guardarRegistro'
    | 'listarRegistros'
    | 'lerIdentificadorDoDiario'
  > &
    FonteDeRegistros = {
    lerIdentificadorDoDiario: jest.fn(async () => null),
    buscarRegistro: jest.fn(async (id: string) =>
      registros.find(({ registro }) => registro.id === id),
    ),
    guardarRegistro: jest.fn(async (novoRegistro: NovoRegistro) => {
      const peso = pesoFinal(
        novoRegistro.emocoes.map((marcacaoDaEmocao) => ({
          codigo: marcacaoDaEmocao.emocao,
          intensidade: marcacaoDaEmocao.intensidade,
        })),
      );
      const data = agora();
      const dia_local = diaLocalDe(data);
      const texto = novoRegistro.texto ?? '';
      sequencia += 1;
      const registro = {
        id: `registro-${sequencia}`,
        criado_em: data.toISOString(),
        dia_local,
        tipo: novoRegistro.tipo,
        texto,
        escolha_id: novoRegistro.escolha_id ?? null,
        prazo_retorno: novoRegistro.prazo_retorno ?? null,
        data_retorno:
          novoRegistro.tipo === 'escolha' && novoRegistro.prazo_retorno
            ? dataDoRetorno(dia_local, novoRegistro.prazo_retorno)
            : null,
        continuacao_de: novoRegistro.continuacao_de ?? null,
        nota_emocoes: peso.nota_emocoes,
        nivel_ia: null,
        nota_ia: null,
        peso_final: peso.peso_final,
        descricao_ia: null,
        status_ia: texto.trim() === '' ? 'sem_texto' : 'pendente',
        alerta_apoio: false,
        versao_catalogo: 1,
        versao_prompt: null,
      } as Registro;
      const completo: RegistroCompleto = {
        registro,
        pilares: ordenarPilares(novoRegistro.pilares).map((marcacao) => ({
          registro_id: registro.id,
          pilar: marcacao.pilar,
          parte: marcacao.parte,
        })),
        emocoes: ordenarEmocoes(novoRegistro.emocoes).map(
          (marcacaoDaEmocao) => ({
            registro_id: registro.id,
            emocao: marcacaoDaEmocao.emocao,
            ...(marcacaoDaEmocao.intensidade
              ? { intensidade: marcacaoDaEmocao.intensidade }
              : {}),
          }),
        ),
      };
      registros.push(completo);
      avisar();
      return completo;
    }),
    listarRegistros: async () => [...registros].reverse(),
    observarRegistros: (ouvinte) => {
      ouvintes.add(ouvinte);
      ouvinte([...registros].reverse());
      return () => {
        ouvintes.delete(ouvinte);
      };
    },
  };
  return repositorio;
}
