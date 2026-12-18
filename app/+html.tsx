import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { ReactNode } from 'react';

export default function Root({ children }: { children: ReactNode }) {
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();

  return (
    <html {...htmlAttributes} lang="de">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>Retteria</title>
        <meta name="description" content="Rezepte statt Reste" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: page }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}

const page = `
html, body, #root {
  height: 100%;
}
html {
  scrollbar-gutter: stable;
}
body {
  background-color: #E8DCC8;
  color: #3C2415;
}
`;
