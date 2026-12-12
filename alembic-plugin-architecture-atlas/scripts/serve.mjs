import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname } from 'node:path';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
};
export function serve(port = 0) {
  const server = createServer((req, res) => {
    const file = req.url.split('?')[0].slice(1) || 'index.html';
    if (!/^[a-z\d.-]+$/.test(file) || !types[extname(file)]) {
      res.writeHead(404).end();
      return;
    }
    try {
      const data = readFileSync(`dist/${file}`);
      res
        .writeHead(200, {
          'Content-Type': types[extname(file)],
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        })
        .end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((resolve, reject) =>
    server.once('error', reject).listen(port, '127.0.0.1', () => resolve(server)),
  );
}
if (import.meta.main) {
  let server;
  try {
    server = await serve(Number(process.env.PORT || 55537));
  } catch (err) {
    if (err.code !== 'EADDRINUSE') {
      throw err;
    }
    server = await serve();
  }
  console.log(`http://127.0.0.1:${server.address().port}/#/home`);
}
