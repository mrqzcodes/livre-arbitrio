import { PaginaInterna } from '../../../telas/privacidade-e-dados/pagina-interna';
import { textos } from '../../../telas/privacidade-e-dados/textos';

// Importar diário (PD-03): por ora só o esqueleto; o conteúdo vem na tarefa.
export default function Importar() {
  return <PaginaInterna titulo={textos.importar} />;
}
