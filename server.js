// 极简静态服务器（带目录列表，供照片墙自动读取 photos/；支持 POST /upload 写入照片），用法: node server.js [端口]
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = process.argv[2] || 8137;
const UPLOAD_DIR = path.join(ROOT, 'photos');
/* 上传白名单：不含 svg（可作为脚本载体，避免同源 XSS；手动放入 photos/ 仍可展示） */
const UPLOAD_RE = /\.(jpe?g|png|webp|gif|avif|bmp)$/i;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.avif': 'image/avif', '.bmp': 'image/bmp', '.txt': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4', '.md': 'text/markdown; charset=utf-8',
};

/* 重名去重：同名且同大小视为同一张（返回原名），否则追加序号 */
function uniqueName(name, size) {
  const ext = path.extname(name), base = path.basename(name, ext);
  const exist = path.join(UPLOAD_DIR, name);
  if (fs.existsSync(exist) && fs.statSync(exist).size === size) return { name, kept: true };
  let n = name, i = 1;
  while (fs.existsSync(path.join(UPLOAD_DIR, n))) n = `${base} (${i++})${ext}`;
  return { name: n, kept: false };
}

/* CORS：App 壳 / 异地 H5 跨源访问照片与上传接口（个人局域网工具，放开来源） */
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'x-pw-size,content-type',
  'Access-Control-Max-Age': '86400',
};

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const urlPath = decodeURIComponent(url.pathname);
  /* 跨源预检（上传带自定义头 x-pw-size 会先触发 OPTIONS） */
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS);
    return res.end();
  }
  /* POST /upload?name=xxx.jpg — 照片写入 photos/（个人局域网工具，无鉴权） */
  if (req.method === 'POST' && urlPath === '/upload') {
    let name = path.basename(url.searchParams.get('name') || '').replace(/[\\:*?"<>|\u0000-\u001f]/g, '').trim();
    if (!name || !UPLOAD_RE.test(name)) { res.writeHead(415, CORS_HEADERS); return res.end('仅支持图片文件'); }
    const size = +(req.headers['x-pw-size'] || 0);
    fs.mkdir(UPLOAD_DIR, { recursive: true }, () => {
      const pick = uniqueName(name, size);
      if (pick.kept) { res.writeHead(200, { 'Content-Type': 'application/json', ...CORS_HEADERS }); return res.end(JSON.stringify({ ok: true, name: pick.name, kept: true })); }
      const out = fs.createWriteStream(path.join(UPLOAD_DIR, pick.name));
      req.pipe(out);
      out.on('finish', () => { res.writeHead(200, { 'Content-Type': 'application/json', ...CORS_HEADERS }); res.end(JSON.stringify({ ok: true, name: pick.name })); });
      out.on('error', () => { res.writeHead(500, CORS_HEADERS); res.end('写入失败'); });
    });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  let file = path.join(ROOT, urlPath);
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!urlPath.endsWith('/')) { res.writeHead(302, { Location: urlPath + '/', ...CORS_HEADERS }); return res.end(); }
    const index = path.join(file, 'index.html');
    if (fs.existsSync(index)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', ...CORS_HEADERS });
      return fs.createReadStream(index).pipe(res);
    }
    const entries = fs.readdirSync(file, { withFileTypes: true });
    const rows = entries
      .filter(e => !e.name.startsWith('.'))
      .map(e => `<li><a href="${encodeURIComponent(e.name)}${e.isDirectory() ? '/' : ''}">${e.name}${e.isDirectory() ? '/' : ''}</a></li>`)
      .join('');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', ...CORS_HEADERS });
    return res.end(`<!DOCTYPE html><html><body><h1>目录: ${urlPath}</h1><ul>${rows}</ul></body></html>`);
  }
  if (fs.existsSync(file) && fs.statSync(file).isFile()) {
    const ext = path.extname(file).toLowerCase();
    /* 页面/脚本/样式用协商缓存：代码更新后普通刷新即为最新（避免浏览器启发式缓存旧 JS） */
    const cc = MIME[ext] && /\.(html|js|css|json)$/.test(ext) ? 'no-cache' : 'max-age=3600';
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': cc, ...CORS_HEADERS });
    return fs.createReadStream(file).pipe(res);
  }
  res.writeHead(404); res.end('404');
}).listen(PORT, () => console.log(`照片墙服务已启动: http://localhost:${PORT}`));
