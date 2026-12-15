import { PaginaInterna } from '../../../telas/privacidade-e-dados/pagina-interna';
import { textos } from '../../../telas/privacidade-e-dados/textos';

// Instalar na tela inicial (PD-04): por ora só o esqueleto.
export default function Instalar() {
  return <PaginaInterna titulo={textos.instalar} />;
}
