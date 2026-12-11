import { dataDoRetorno } from '../../../../../pacotes/dominio/src/escolhas-e-retornos';
import { pesoFinal } from '../../../../../pacotes/dominio/src/peso-final';
import {
  ordenarEmocoes,
  ordenarPilares,
} from '../../../../../pacotes/dominio/src/ordem-do-catalogo';
import { diaLocalDe } from '../../../dados/dia-local';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type {
  NovoRegistro,
  Registro,
  RegistroCompleto,
  RepositorioDoDiario,
} from '../../../dados/repositorio';

// Repositório em memória para testes de tela: cumpre o contrato de
// guardarRegistro e listarRegistros e avisa quem observa, como o Dexie. Calcula
// com as mesmas funções do domínio (nota das emoções, peso final, data do
// retorno), sem refazer regra. Não mexe em app/src/dados.
export function repositorioEmMemoria(agora: () => Date = () => new Date()) {
  const registros: RegistroCompleto[] = [];
  const ouvintes = new Set<(r: RegistroCompleto[]) => void>();
  const avisar = () => {
    const lista = [...registros].reverse();
    ouvintes.forEach((o) => o(lista));
  };
  let sequencia = 0;
  const repositorio: Pick<
    RepositorioDoDiario,
    'guardarRegistro' | 'listarRegistros'
  > &
    FonteDeRegistros = {
    guardarRegistro: jest.fn(async (e: NovoRegistro) => {
      const peso = pesoFinal(
        e.emocoes.map((x) => ({
          codigo: x.emocao,
          intensidade: x.intensidade,
        })),
      );
      const data = agora();
      const dia_local = diaLocalDe(data);
      const texto = e.texto ?? '';
      sequencia += 1;
      const registro = {
        id: `registro-${sequencia}`,
        criado_em: data.toISOString(),
        dia_local,
        tipo: e.tipo,
        texto,
        escolha_id: e.escolha_id ?? null,
        prazo_retorno: e.prazo_retorno ?? null,
        data_retorno:
          e.tipo === 'escolha' && e.prazo_retorno
            ? dataDoRetorno(dia_local, e.prazo_retorno)
            : null,
        continuacao_de: e.continuacao_de ?? null,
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
        pilares: ordenarPilares(e.pilares).map((p) => ({
          registro_id: registro.id,
          pilar: p.pilar,
          parte: p.parte,
        })),
        emocoes: ordenarEmocoes(e.emocoes).map((x) => ({
          registro_id: registro.id,
          emocao: x.emocao,
          ...(x.intensidade ? { intensidade: x.intensidade } : {}),
        })),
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
