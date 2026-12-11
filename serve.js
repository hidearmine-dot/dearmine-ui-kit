/* Máy chủ tĩnh nhỏ để xem mockup: node serve-mockup.js → http://localhost:4173 */
const http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname, port = process.env.PORT || 4173;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png' };

http.createServer((req, res) => {
  try {
    const rel = decodeURIComponent(req.url.split('?')[0]);
    const file = path.normalize(path.join(root, rel === '/' ? 'index.html' : rel));
    if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
    fs.stat(file, (err, st) => {
      if (err || !st.isFile()) { res.writeHead(404); return res.end('Not found'); }
      const head = { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' };
      /* Trả theo khúc (Range) để trình duyệt biết độ dài bài nhạc và tua được */
      const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      let start = 0, end = st.size - 1, code = 200;
      if (m && (m[1] || m[2])) {
        start = m[1] ? +m[1] : Math.max(0, st.size - +m[2]);
        end = m[1] && m[2] ? Math.min(+m[2], end) : end;
        if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
        code = 206; head['Content-Range'] = `bytes ${start}-${end}/${st.size}`;
      }
      head['Content-Length'] = end - start + 1;
      res.writeHead(code, head);
      fs.createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res);
    });
  } catch (e) { res.writeHead(400); res.end('Bad request'); } // đường dẫn hỏng (vd "/%") không được làm sập máy chủ
}).listen(port, () => console.log(`DEARMINE Academy mockup: http://localhost:${port}`));
