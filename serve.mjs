import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import sky from './api/sky.js';
import location from './api/location.js';
const root = fileURLToPath(new URL('.', import.meta.url));
const types = { '.gif':'image/gif', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.mp3': 'audio/mpeg', '.json': 'application/json' };

createServer(async (req, res) => {
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/api/sky'||url.pathname==='/api/location'){
    req.query=Object.fromEntries(url.searchParams);
    res.status=n=>{res.statusCode=n;return res;};
    res.json=data=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));};
    return (url.pathname==='/api/sky'?sky:location)(req,res);
  }
  let path;
  try{path=normalize(decodeURIComponent(url.pathname));}
  catch{return res.writeHead(400).end();}
  if(path.includes('\x00')||path.split(sep).some(part=>part.startsWith('.')))return res.writeHead(403).end();
  const target = join(root, path.endsWith(sep) || path === sep ? join(path, 'index.html') : path);
  if (!target.startsWith(root)) return res.writeHead(403).end();
  try {
    const body = await readFile(target);
    res.writeHead(200, { 'content-type': types[extname(target)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
}).listen(5302, '127.0.0.1');
