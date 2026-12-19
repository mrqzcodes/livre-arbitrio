import {
  ScrollViewStyleReset,
  useServerDocumentContext,
} from 'expo-router/html';
import type { PropsWithChildren } from 'react';
import { cores } from '../ui/tokens';
import { cssDasFontes } from '../ui/fontes';
import { cssDoTema, scriptDoTema } from '../ui/tema-inicial';

export default function Raiz({ children }: PropsWithChildren) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } =
    useServerDocumentContext();
  return (
    <html {...htmlAttributes} lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <title>Livre Arbítrio</title>
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />
        <meta
          name="theme-color"
          content={cores.claro.fundo}
          media="(prefers-color-scheme: light)"
        />
        <meta
          name="theme-color"
          content={cores.escuro.fundo}
          media="(prefers-color-scheme: dark)"
        />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" href="/icones/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/icones/favicon.ico" sizes="48x48" />
        <link rel="apple-touch-icon" href="/icones/apple-touch-icon-180.png" />
        <script dangerouslySetInnerHTML={{ __html: scriptDoTema }} />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: cssDoTema }} />
        <style dangerouslySetInnerHTML={{ __html: cssDasFontes }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
