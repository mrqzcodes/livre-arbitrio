import { ScrollView } from 'react-native';
import { CabecalhoDoDiario } from '../../../telas/diario/cabecalho-do-diario';
import { TituloDaArea } from '../../../ui/titulo-da-area';

export default function Calendario() {
  return (
    <ScrollView>
      <CabecalhoDoDiario />
      <TituloDaArea titulo="Calendário" nivel={2} />
    </ScrollView>
  );
}
