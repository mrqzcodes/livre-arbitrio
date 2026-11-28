import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';
import { cssDoTema, scriptDoTema } from '../ui/tema-inicial';

export default function Raiz({ children }: PropsWithChildren) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no"
        />
        <script dangerouslySetInnerHTML={{ __html: scriptDoTema }} />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: cssDoTema }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
