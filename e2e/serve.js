// A static server for local play and the browser test. It serves the files that the release publishes.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const port = Number(process.env.PORT ?? 8000);
const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript' };

createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (!/^(index\.html|style\.css|src\/[\w-]+\.js)$/.test(path)) return response.writeHead(404).end();
  try {
    const body = await readFile(new URL(path, root));
    response.writeHead(200, { 'content-type': `${TYPES[path.split('.').pop()]}; charset=utf-8` }).end(body);
  } catch {
    response.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
