import { useNoCliente } from '../../ui/layout';
import { TelaNovoRegistro } from '../../ui/tela-novo-registro';
import { TituloDaArea } from '../../ui/titulo-da-area';

// Novo registro (RG-03). Fica dentro de (areas) para ter o cabeçalho, o menu e
// a faixa das baterias (guia, p. 15), mas não é uma das seis áreas do menu.
// O título sai no HTML estático; o formulário só depois da hidratação, porque
// os controles usam estilos que o HTML estático não pode levar (CSP).
// A revisão (RG-04) ainda não existe: por ora o rascunho só fica na tela. A
// rota nunca leva texto, pilares nem emoções (nada de registro em URL).
export default function NovoRegistro() {
  const noCliente = useNoCliente();
  return (
    <>
      <TituloDaArea titulo="Novo registro" />
      {noCliente ? (
        <TelaNovoRegistro aoRevisar={() => {}} aoContinuar={() => {}} />
      ) : null}
    </>
  );
}
