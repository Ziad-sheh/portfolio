// Same path as Pages, local-only, with byte ranges for the film controls.
import { createServer } from 'node:http';
import { createReadStream, statSync, realpathSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pipeline } from 'node:stream';
const root = realpathSync(fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.argv[2] || 4174);
const formats = {
  html:'text/html; charset=utf-8', css:'text/css', js:'text/javascript', svg:'image/svg+xml', jpg:'image/jpeg',
  jpeg:'image/jpeg', png:'image/png', webp:'image/webp', mp4:'video/mp4', woff2:'font/woff2',
  vtt:'text/vtt; charset=utf-8', txt:'text/plain', xml:'application/xml', mp3:'audio/mpeg', gif:'image/gif'
};
createServer((req,res)=>{
  const reject = status => res.writeHead(status).end();
  if (!['GET','HEAD'].includes(req.method)) return reject(405);
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (path==='/' || path==='/portfolio') return res.writeHead(302,{Location:'/portfolio/'}).end();
    if (!path.startsWith('/portfolio/')) return reject(404);
    const key = path.slice(11) || 'index.html';
    if (key.split('/').some(part=>part.startsWith('.') || part==='scripts')) return reject(404);
    const type = formats[extname(key).slice(1).toLowerCase()];
    if (!type) return reject(404);
    const file = realpathSync(resolve(root,key));
    if (!file.startsWith(root+sep)) return reject(404);
    const {size} = statSync(file);
    let start=0, end=size-1;
    const headers = {'Content-Type':type,'Cache-Control':'no-cache','Accept-Ranges':'bytes'};
    if (req.headers.range) {
      const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if (!range || !(range[1] || range[2])) return reject(416);
      if (!range[1]) start = Math.max(0,size-Number(range[2]));
      else {
        start=Number(range[1]);
        if (range[2]) end=Math.min(Number(range[2]),end);
      }
      if(start>end) return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
      headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
    }
    headers['Content-Length']=end-start+1;
    res.writeHead(req.headers.range ? 206 : 200,headers);
    if (req.method==='HEAD') return res.end();
    pipeline(createReadStream(file,{start,end}),res,()=>{});
  } catch { reject(404); }
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/portfolio/'));
