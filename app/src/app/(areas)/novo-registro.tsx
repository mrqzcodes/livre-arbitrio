import { FluxoDoRegistro } from '../../ui/fluxo-do-registro';

// Novo registro e Revisar registro (RG-03 e RG-04), numa só rota. Fica dentro de
// (areas) para ter o cabeçalho, o menu e a faixa das baterias (guia, p. 15),
// mas não é uma das seis áreas do menu. A rota nunca leva texto, pilares nem
// emoções: o rascunho fica só na memória do fluxo (nada de registro em URL).
// Gravar o registro e mostrar "Registro guardado" é da RG-05: até lá, "Guardar
// para sempre" não faz nada.
export default function NovoRegistro() {
  return <FluxoDoRegistro aoGuardar={() => {}} />;
}
