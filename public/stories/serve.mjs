import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT || 4178);
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.svg':'image/svg+xml' };
const server = http.createServer(async (req,res) => {
  try {
    const url = new URL(req.url,'http://localhost');
    const rel = decodeURIComponent(url.pathname).replace(/^\/stories\/?/,'/');
    let file = path.resolve(root,'.'+rel);
    if (!file.startsWith(root) && file !== root.slice(0,-1)) { res.writeHead(403);res.end();return; }
    if ((await stat(file)).isDirectory()) file=path.join(file,'index.html');
    const content = await readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(content);
  } catch {res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('ไม่พบหน้านี้');}
});
server.listen(port,'127.0.0.1',()=>console.log(`Bar Stories: http://127.0.0.1:${port}/`));
