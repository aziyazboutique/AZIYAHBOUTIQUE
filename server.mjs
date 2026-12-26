import fs from 'fs';
import http from 'http';
import net from 'net';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(__dirname, '.env'));

const IS_DEV = process.argv.includes('--dev') || process.env.GATEWAY_DEV === 'true';
const PUBLIC_PORT = Number(process.env.PORT || 4000);
const API_PORT = Number(process.env.API_INTERNAL_PORT || 14000);
const WEB_PORT = Number(process.env.WEB_INTERNAL_PORT || 13000);
const ADMIN_PORT = Number(process.env.ADMIN_INTERNAL_PORT || 13001);

const PUBLIC_ORIGIN =
  process.env.RENDER_EXTERNAL_URL ||
  (process.env.API_PUBLIC_URL && process.env.API_PUBLIC_URL !== 'http://localhost:4000'
    ? process.env.API_PUBLIC_URL
    : `http://localhost:${PUBLIC_PORT}`);

const nextBin = path.join(__dirname, 'node_modules', 'next', 'dist', 'bin', 'next');
const nestCliBin = path.join(__dirname, 'node_modules', '@nestjs', 'cli', 'bin', 'nest.js');

const children = [];
let shuttingDown = false;

function startChild(name, command, args, cwd, extraEnv = {}) {
  const proc = spawn(command, args, {
    cwd,
    env: { ...process.env, ...extraEnv },
    stdio: 'inherit',
  });
  proc.on('exit', (code, signal) => {
    if (!shuttingDown) {
      console.error(`[gateway] ${name} exited (code=${code}, signal=${signal})`);
    }
  });
  children.push(proc);
  return proc;
}

function resolveUpstreamPort(url = '/') {
  const cleanPath = url.split('?')[0];
  if (
    cleanPath === '/api' ||
    cleanPath.startsWith('/api/') ||
    cleanPath.startsWith('/catalog/') ||
    cleanPath.startsWith('/uploads/')
  ) {
    return API_PORT;
  }
  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    return ADMIN_PORT;
  }
  return WEB_PORT;
}

function waitForPortReady(port, timeoutMs = 15000) {
  return new Promise((resolve) => {
    const start = Date.now();
    function probe() {
      const sock = net.connect({ host: '127.0.0.1', port }, () => {
        sock.destroy();
        resolve(true);
      });
      sock.on('error', () => {
        sock.destroy();
        if (Date.now() - start >= timeoutMs) {
          resolve(false);
        } else {
          setTimeout(probe, 200);
        }
      });
    }
    probe();
  });
}

async function proxyHttpRequest(req, res, targetPort) {
  const options = {
    hostname: '127.0.0.1',
    port: targetPort,
    path: req.url,
    method: req.method,
    headers: {
      ...req.headers,
      host: req.headers.host || `localhost:${PUBLIC_PORT}`,
      'x-forwarded-host': req.headers.host || `localhost:${PUBLIC_PORT}`,
      'x-forwarded-proto': req.headers['x-forwarded-proto'] || 'http',
    },
  };

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
    proxyRes.pipe(res, { end: true });
  });

  proxyReq.on('error', async (err) => {
    if (err.code === 'ECONNREFUSED' && !res.headersSent) {
      const ready = await waitForPortReady(targetPort, 6000);
      if (ready && !res.headersSent) {
        return proxyHttpRequest(req, res, targetPort);
      }
    }
    if (!res.headersSent) {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          success: false,
          statusCode: 503,
          message: 'Service is starting up, please retry shortly.',
        }),
      );
    }
  });

  req.pipe(proxyReq, { end: true });
}

function proxyUpgrade(req, socket, head) {
  const targetPort = resolveUpstreamPort(req.url);
  const upstream = net.connect(targetPort, '127.0.0.1', () => {
    const headerLines = [`${req.method} ${req.url} HTTP/${req.httpVersion}`];
    for (let i = 0; i < req.rawHeaders.length; i += 2) {
      headerLines.push(`${req.rawHeaders[i]}: ${req.rawHeaders[i + 1]}`);
    }
    upstream.write(`${headerLines.join('\r\n')}\r\n\r\n`);
    if (head && head.length) upstream.write(head);
    upstream.pipe(socket);
    socket.pipe(upstream);
  });
  upstream.on('error', () => socket.destroy());
  socket.on('error', () => upstream.destroy());
}

// Launch internal backend, customer website, and admin dashboard processes
if (IS_DEV) {
  startChild('api', process.execPath, [nestCliBin, 'start', '--watch'], path.join(__dirname, 'apps', 'api'), {
    PORT: String(API_PORT),
    API_PORT: String(API_PORT),
    API_PUBLIC_URL: PUBLIC_ORIGIN,
    CORS_ORIGINS: `${PUBLIC_ORIGIN},http://localhost:${PUBLIC_PORT},http://127.0.0.1:${PUBLIC_PORT}`,
  });
  startChild(
    'web',
    process.execPath,
    [nextBin, 'dev', '-p', String(WEB_PORT), '-H', '127.0.0.1'],
    path.join(__dirname, 'apps', 'web'),
    {
      INTERNAL_API_URL: `http://127.0.0.1:${API_PORT}`,
      NEXT_PUBLIC_API_URL: '/api/v1',
    },
  );
  startChild(
    'admin',
    process.execPath,
    [nextBin, 'dev', '-p', String(ADMIN_PORT), '-H', '127.0.0.1'],
    path.join(__dirname, 'apps', 'admin'),
    {
      NEXT_PUBLIC_ADMIN_API_URL: '/api/v1',
      NEXT_PUBLIC_STOREFRONT_URL: '/',
    },
  );
} else {
  startChild(
    'api',
    process.execPath,
    [path.join(__dirname, 'apps', 'api', 'dist', 'main.js')],
    path.join(__dirname, 'apps', 'api'),
    {
      PORT: String(API_PORT),
      API_PORT: String(API_PORT),
      API_PUBLIC_URL: PUBLIC_ORIGIN,
      CORS_ORIGINS: `${PUBLIC_ORIGIN},http://localhost:${PUBLIC_PORT},http://127.0.0.1:${PUBLIC_PORT}`,
    },
  );
  startChild(
    'web',
    process.execPath,
    [nextBin, 'start', '-p', String(WEB_PORT), '-H', '127.0.0.1'],
    path.join(__dirname, 'apps', 'web'),
    {
      INTERNAL_API_URL: `http://127.0.0.1:${API_PORT}`,
    },
  );
  startChild(
    'admin',
    process.execPath,
    [nextBin, 'start', '-p', String(ADMIN_PORT), '-H', '127.0.0.1'],
    path.join(__dirname, 'apps', 'admin'),
    {},
  );
}

const server = http.createServer((req, res) => {
  const targetPort = resolveUpstreamPort(req.url);
  proxyHttpRequest(req, res, targetPort);
});

server.on('upgrade', proxyUpgrade);

server.listen(PUBLIC_PORT, '0.0.0.0', () => {
  console.log(`\nAziyah Boutique Unified Single-Port Gateway (${IS_DEV ? 'DEV' : 'PROD'})`);
  console.log(`  Storefront: http://localhost:${PUBLIC_PORT}/`);
  console.log(`  Admin:      http://localhost:${PUBLIC_PORT}/admin`);
  console.log(`  REST API:   http://localhost:${PUBLIC_PORT}/api/v1`);
  console.log(`  Swagger:    http://localhost:${PUBLIC_PORT}/api/docs\n`);
});

function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  server.close();
  for (const child of children) {
    try {
      child.kill();
    } catch {
      // ignore
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
