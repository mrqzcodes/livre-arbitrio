import { render, screen } from '@testing-library/react-native';
import type { ComponentType } from 'react';

import EscolhasERetornos from '../app/escolhas-e-retornos';
import Leituras from '../app/leituras';
import Calendario from '../app/meu-diario/calendario';
import Evolucao from '../app/meu-diario/evolucao';
import MeuDiario from '../app/meu-diario/index';
import LinhaDoTempo from '../app/meu-diario/linha-do-tempo';
import ModoVitrine from '../app/modo-vitrine';
import Pilares from '../app/pilares';
import PrivacidadeEDados from '../app/privacidade-e-dados';

const rotas: [string, ComponentType, string][] = [
  ['/meu-diario', MeuDiario, 'Meu diário'],
  ['/meu-diario/linha-do-tempo', LinhaDoTempo, 'Linha do tempo'],
  ['/meu-diario/calendario', Calendario, 'Calendário'],
  ['/meu-diario/evolucao', Evolucao, 'Evolução'],
  ['/escolhas-e-retornos', EscolhasERetornos, 'Escolhas e retornos'],
  ['/leituras', Leituras, 'Leituras'],
  ['/pilares', Pilares, 'Pilares'],
  ['/modo-vitrine', ModoVitrine, 'Modo vitrine'],
  ['/privacidade-e-dados', PrivacidadeEDados, 'Privacidade e dados'],
];

describe('rotas das áreas', () => {
  it.each(rotas)(
    '%s mostra o título da área',
    async (_caminho, Rota, titulo) => {
      await render(<Rota />);
      expect(screen.getByRole('header', { name: titulo })).toBeTruthy();
    },
  );
});
