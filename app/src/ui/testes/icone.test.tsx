import { render } from '@testing-library/react-native';
import { Icone, nomesDosIcones } from '../icone';
import { cores } from '../tokens';

describe('Icone lotus', () => {
  it('está na lista de ícones', () => {
    expect(nomesDosIcones).toContain('lotus');
  });

  it.each(['claro', 'escuro'] as const)(
    'desenha com a cor do tema %s, decorativo',
    async (tema) => {
      const cor = cores[tema].texto;
      const { toJSON } = await render(<Icone nome="lotus" cor={cor} />);
      const arvore = JSON.stringify(toJSON());
      expect(arvore).toContain(cor);
      expect(arvore).toContain('1.6');
      expect(arvore).toContain('aria-hidden');
    },
  );
});
