/**
 * Local static server for the MKTO_Autofill demo.
 * Serves the repo and stubs the WordPress AJAX lookup.
 * No Marketo credentials and no real lead records.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT) || 4173;
const LOOKUP_DELAY_MS = Number(process.env.LOOKUP_DELAY_MS) || 700;

const DEMO_LEAD = {
  email: 'jordan.hale@example.com',
  firstName: 'Jordan',
  lastName: 'Hale',
  company: 'Example Co',
  phone: '555-0148',
  title: 'Demand Gen Lead'
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function send(res, status, body, headers) {
  res.writeHead(status, headers);
  res.end(body);
}

function readBody(req) {
  return new Promise(function (resolve, reject) {
    const chunks = [];
    req.on('data', function (chunk) {
      chunks.push(chunk);
    });
    req.on('end', function () {
      resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', reject);
  });
}

function safePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const resolved = path.normalize(path.join(ROOT, decoded));
  if (!resolved.startsWith(ROOT)) return null;
  return resolved;
}

const server = http.createServer(async function (req, res) {
  const url = new URL(req.url, 'http://127.0.0.1');

  if (req.method === 'POST' && url.pathname === '/demo/ajax') {
    const body = await readBody(req);
    const params = new URLSearchParams(body);
    const cookieValue = params.get('value');
    const delay = Number(url.searchParams.get('delay'));
    const wait = Number.isFinite(delay) ? delay : LOOKUP_DELAY_MS;

    setTimeout(function () {
      if (!cookieValue) {
        send(res, 200, '', { 'Content-Type': 'text/plain; charset=utf-8' });
        return;
      }
      send(res, 200, JSON.stringify(DEMO_LEAD), {
        'Content-Type': 'application/json; charset=utf-8'
      });
    }, wait);
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    send(res, 405, 'Method not allowed', { 'Content-Type': 'text/plain; charset=utf-8' });
    return;
  }

  let filePath = safePath(url.pathname === '/' ? '/demo/index.html' : url.pathname);
  if (!filePath) {
    send(res, 403, 'Forbidden', { 'Content-Type': 'text/plain; charset=utf-8' });
    return;
  }

  fs.stat(filePath, function (err, stats) {
    if (!err && stats.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    fs.readFile(filePath, function (readErr, data) {
      if (readErr) {
        send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
        return;
      }
      const type = MIME[path.extname(filePath)] || 'application/octet-stream';
      send(res, 200, req.method === 'HEAD' ? '' : data, { 'Content-Type': type });
    });
  });
});

server.listen(PORT, '127.0.0.1', function () {
  console.log('MKTO_Autofill demo at http://127.0.0.1:' + PORT + '/demo/');
});
