import { PaginaInterna } from '../../../telas/privacidade-e-dados/pagina-interna';
import { textos } from '../../../telas/privacidade-e-dados/textos';

// Exportar diário (PD-02): por ora só o esqueleto; o conteúdo vem na tarefa.
export default function Exportar() {
  return <PaginaInterna titulo={textos.exportar} />;
}
