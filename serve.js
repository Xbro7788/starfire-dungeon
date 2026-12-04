/* 零依赖静态服务器：用于手机在局域网内试玩 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const root = __dirname;
const port = Number(process.env.PORT) || 8765;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ico': 'image/x-icon'
};

http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(root, p));
  if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}).listen(port, '0.0.0.0', () => {
  console.log('星烬骑士 已启动');
  console.log('本机:   http://127.0.0.1:' + port + '/');
  const list = [];
  for (const name of Object.keys(os.networkInterfaces())) {
    for (const i of os.networkInterfaces()[name] || []) {
      if (i.family === 'IPv4' && !i.internal) list.push(i.address);
    }
  }
  for (const ip of list) console.log('手机:   http://' + ip + ':' + port + '/   （手机与电脑连同一 Wi-Fi）');
  console.log('按 Ctrl+C 结束');
});
