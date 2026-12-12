import { PaginaInterna } from '../../../telas/privacidade-e-dados/pagina-interna';
import { textos } from '../../../telas/privacidade-e-dados/textos';

// Apagar o diário inteiro (PD-05): por ora só o esqueleto.
export default function Apagar() {
  return <PaginaInterna titulo={textos.tituloDaConfirmacao} />;
}
