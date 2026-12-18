import { baixarArquivo } from '../baixar-arquivo';

describe('baixarArquivo', () => {
  afterEach(() => jest.useRealTimers());

  it('cria o Blob com o conteúdo, clica no link com download e revoga depois', async () => {
    jest.useFakeTimers();
    let blob: Blob | undefined;
    const criar = jest.fn(
      (blobGerado: Blob) => ((blob = blobGerado), 'blob:teste'),
    );
    const revogar = jest.fn();
    Object.assign(URL, { createObjectURL: criar, revokeObjectURL: revogar });
    const cliques: HTMLAnchorElement[] = [];
    const original = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      cliques.push(this);
      expect(document.body.contains(this)).toBe(true);
    };
    baixarArquivo('{"a":1}', 'a.json');
    HTMLAnchorElement.prototype.click = original;
    expect(cliques).toHaveLength(1);
    expect(cliques[0]!.download).toBe('a.json');
    expect(cliques[0]!.getAttribute('href')).toBe('blob:teste');
    expect(document.querySelector('a[download]')).toBeNull();
    expect(blob!.type).toBe('application/json');
    const lido = await new Promise<string>((resolve) => {
      const leitor = new FileReader();
      leitor.onload = () => resolve(String(leitor.result));
      leitor.readAsText(blob!);
    });
    expect(lido).toBe('{"a":1}');
    // Revogar na hora cortaria o download no Safari.
    expect(revogar).not.toHaveBeenCalled();
    jest.advanceTimersByTime(60_000);
    expect(revogar).toHaveBeenCalledWith('blob:teste');
  });
});
