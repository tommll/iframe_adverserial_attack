// Minimal zero-dependency server for the iframe attack demo.
// It serves TWO different origins so the demo is realistic:
//   http://localhost:8000  -> "SafeBank" the payment provider (the victim)
//   http://localhost:8001  -> "totally-free-prizes" the attacker site
//
// Running them on different ports = different origins, so the browser's
// Same-Origin Policy applies exactly as it would on the real web.

const http = require('http');
const fs = require('fs');
const path = require('path');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
};

function makeServer(rootDir, label) {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') pathname = '/index.html';

    const filePath = path.join(rootDir, pathname);
    // Prevent path traversal outside the served root.
    if (!filePath.startsWith(rootDir)) {
      res.writeHead(403).end('Forbidden');
      return;
    }

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
        return;
      }

      const ext = path.extname(filePath);
      const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream' };

      // The "secure" payment page opts into anti-framing protections.
      // This is the fix that defeats the whole attack.
      if (pathname === '/pay-secure.html') {
        headers['X-Frame-Options'] = 'DENY';
        headers['Content-Security-Policy'] = "frame-ancestors 'none'";
      }

      res.writeHead(200, headers).end(data);
    });
  });
}

const bank = makeServer(path.join(__dirname, 'bank'), 'bank');
const attacker = makeServer(path.join(__dirname, 'attacker'), 'attacker');

bank.listen(8000, () => console.log('SafeBank (victim)   -> http://localhost:8000'));
attacker.listen(8001, () => {
  console.log('Attacker site       -> http://localhost:8001');
  console.log('\nOpen the attacker site in your browser to see the attack.');
});
