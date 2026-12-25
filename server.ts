import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const RAILRADAR_BASE = 'https://api.railradar.in/v1';

async function proxyRailRadar(res: Response, upstreamPath: string) {
  const apiKey = process.env.RAILRADAR_API_KEY?.trim();
  if (!apiKey) {
    res.status(503).json({
      success: false,
      configured: false,
      error: 'RAILRADAR_API_KEY is not configured in server Secrets.'
    });
    return;
  }

  const ctl = new AbortController();
  const timeoutId = setTimeout(() => ctl.abort(), 10000);
  try {
    const upstream = await fetch(`${RAILRADAR_BASE}${upstreamPath}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json'
      },
      signal: ctl.signal
    });

    const contentType = upstream.headers.get('content-type') || 'application/json';
    const bodyText = await upstream.text();

    if (!upstream.ok) {
      res.status(upstream.status).json({
        success: false,
        configured: true,
        error: `RailRadar API returned HTTP ${upstream.status}`,
        details: contentType.includes('application/json') ? undefined : bodyText.slice(0, 200)
      });
      return;
    }

    res.status(200).type('application/json').send(bodyText);
  } catch (err) {
    const msg = (err as Error)?.name === 'AbortError' ? 'RailRadar request timed out' : 'Unable to reach RailRadar API';
    res.status(502).json({
      success: false,
      configured: true,
      error: msg
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  const ALLOWED_PROTOCOLS = new Set(['https:', 'http:', 'capacitor:', 'ionic:']);
  const DNS_LABEL_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
  const IPV4_PATTERN = /^(?:\d{1,3}\.){3}\d{1,3}$/;
  const IPV6_BRACKET_PATTERN = /^\[[0-9a-f:.]+\]$/i;
  const ORIGIN_SCHEME_PATTERN = /^(https?|capacitor|ionic):\/\//i;

  const isValidPort = (portStr: string): boolean => {
    if (!/^\d{1,5}$/.test(portStr)) return false;
    const port = Number(portStr);
    return Number.isInteger(port) && port >= 1 && port <= 65535;
  };

  const isValidHostname = (hostname: string): boolean => {
    if (!hostname || hostname.length > 253) return false;
    if (IPV6_BRACKET_PATTERN.test(hostname)) {
      try {
        // Confirm Node's WHATWG URL parser accepts the IPv6 literal
        const check = new URL(`http://${hostname}`);
        return Boolean(check.hostname);
      } catch {
        return false;
      }
    }
    if (IPV4_PATTERN.test(hostname)) {
      return hostname.split('.').every((octet) => {
        const num = Number(octet);
        return Number.isInteger(num) && num >= 0 && num <= 255;
      });
    }
    if (hostname.startsWith('.') || hostname.endsWith('.') || hostname.includes('..')) {
      return false;
    }
    return hostname.split('.').every((label) => DNS_LABEL_PATTERN.test(label));
  };

  const parseSafeOrigin = (raw: string, allowPath: boolean): string | null => {
    const candidate = raw.trim();
    if (!candidate || candidate === '*' || candidate.toLowerCase() === 'null') return null;
    if (/[\s\u0000-\u001f\u007f]/.test(candidate)) return null;
    if (!ORIGIN_SCHEME_PATTERN.test(candidate)) return null;

    const afterScheme = candidate.slice(candidate.indexOf('://') + 3);
    if (!afterScheme || afterScheme.includes('*')) return null;

    const authorityEnd = afterScheme.search(/[/?#]/);
    const authority = authorityEnd === -1 ? afterScheme : afterScheme.slice(0, authorityEnd);
    if (!authority || authority.includes('@')) return null;
    if (!allowPath && authorityEnd !== -1) return null;

    try {
      const parsed = new URL(candidate);
      if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) return null;
      if (parsed.username || parsed.password) return null;
      if (!isValidHostname(parsed.hostname)) return null;
      if (parsed.port && !isValidPort(parsed.port)) return null;

      if (parsed.protocol === 'capacitor:' || parsed.protocol === 'ionic:') {
        const normalizedHost = parsed.hostname.toLowerCase();
        const portSuffix = parsed.port ? `:${parsed.port}` : '';
        return `${parsed.protocol}//${normalizedHost}${portSuffix}`;
      }

      if (!parsed.origin || parsed.origin === 'null') return null;
      return parsed.origin;
    } catch {
      return null;
    }
  };

  const getDynamicAllowedOrigins = (): Set<string> => {
    const origins = new Set<string>([
      'https://localhost',
      'http://localhost',
      'capacitor://localhost',
      'ionic://localhost',
      `http://localhost:${PORT}`,
      `http://127.0.0.1:${PORT}`
    ]);
    const envCandidates = [
      process.env.APP_URL || '',
      ...(process.env.CORS_ALLOWED_ORIGINS || '').split(',')
    ];
    for (const raw of envCandidates) {
      const normalized = parseSafeOrigin(raw, true);
      if (normalized) origins.add(normalized);
    }
    return origins;
  };

  const resolveRequestOrigin = (req: Request): string | null => {
    const rawForwardedProto = req.headers['x-forwarded-proto'];
    const forwardedProto = (typeof rawForwardedProto === 'string' ? rawForwardedProto : '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const reqProto =
      forwardedProto === 'https' || forwardedProto === 'http'
        ? `${forwardedProto}:`
        : `${req.protocol}:`;

    const rawForwardedHost = req.headers['x-forwarded-host'];
    const forwardedHost = (typeof rawForwardedHost === 'string' ? rawForwardedHost : '')
      .split(',')[0]
      .trim();
    const directHost = typeof req.headers.host === 'string' ? req.headers.host.trim() : '';

    // When behind a reverse proxy, prefer x-forwarded-host exclusively to avoid
    // host-header confusion between internal and public hostnames.
    const candidateHost = forwardedHost || directHost;
    if (!candidateHost) return null;

    return parseSafeOrigin(`${reqProto}//${candidateHost}`, false);
  };

  const isAllowedOrigin = (req: Request, rawOrigin: string): string | null => {
    const normalizedOrigin = parseSafeOrigin(rawOrigin, false);
    if (!normalizedOrigin) return null;

    if (getDynamicAllowedOrigins().has(normalizedOrigin)) {
      return normalizedOrigin;
    }

    const requestOrigin = resolveRequestOrigin(req);
    if (requestOrigin && normalizedOrigin === requestOrigin) {
      return normalizedOrigin;
    }
    return null;
  };

  app.use('/api', (req: Request, res: Response, next) => {
    const originHeader = req.headers.origin;
    const hasOrigin = originHeader !== undefined;
    const rawOrigin = typeof originHeader === 'string' ? originHeader : '';
    const matchedOrigin = rawOrigin ? isAllowedOrigin(req, rawOrigin) : null;

    if (hasOrigin) {
      res.setHeader('Vary', 'Origin');
    }
    if (matchedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', matchedOrigin);
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,Accept,X-Requested-With');
      res.setHeader('Access-Control-Expose-Headers', 'Content-Type');
      res.setHeader('Access-Control-Max-Age', '86400');
    }

    if (req.method === 'OPTIONS') {
      if (hasOrigin && !matchedOrigin) {
        res.status(403).json({ error: 'Origin not allowed by CORS policy.' });
        return;
      }
      res.status(204).end();
      return;
    }

    if (hasOrigin && !matchedOrigin && req.method !== 'GET' && req.method !== 'HEAD') {
      res.status(403).json({ error: 'Origin not allowed by CORS policy.' });
      return;
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      mode: process.env.NODE_ENV === 'production' ? 'production' : 'development'
    });
  });

  app.get('/api/railradar/status', (_req: Request, res: Response) => {
    res.json({
      configured: Boolean(process.env.RAILRADAR_API_KEY?.trim())
    });
  });

  app.get('/api/railradar/trains/:trainNumber/live', async (req: Request, res: Response) => {
    const trainNumber = String(req.params.trainNumber || '').trim();
    if (!/^\d{4,6}$/.test(trainNumber)) {
      res.status(400).json({
        success: false,
        error: 'Invalid train number. Enter a 4 to 6 digit Indian Railways train number.'
      });
      return;
    }
    await proxyRailRadar(res, `/trains/${encodeURIComponent(trainNumber)}/live`);
  });

  app.get('/api/railradar/stations/:stationCode/trains', async (req: Request, res: Response) => {
    const stationCode = String(req.params.stationCode || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{1,8}$/.test(stationCode)) {
      res.status(400).json({
        success: false,
        error: 'Invalid station code.'
      });
      return;
    }
    await proxyRailRadar(res, `/stations/${encodeURIComponent(stationCode)}/trains`);
  });

  // Shared live crowd-sourced rider check-in reports (file-backed JSON)
  const reportsDir = path.resolve(__dirname, 'data');
  const reportsFile = path.resolve(reportsDir, 'crowd-reports.json');
  interface CrowdReportEntry {
    id: string;
    targetKey: string;
    targetLabel: string;
    level: 'quiet' | 'busy' | 'packed';
    note: string;
    createdAt: string;
  }
  const readReports = (): CrowdReportEntry[] => {
    try {
      if (!fs.existsSync(reportsFile)) return [];
      const parsed = JSON.parse(fs.readFileSync(reportsFile, 'utf8'));
      return Array.isArray(parsed) ? (parsed as CrowdReportEntry[]) : [];
    } catch {
      return [];
    }
  };
  const writeReports = (rows: CrowdReportEntry[]) => {
    try {
      if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });
      fs.writeFileSync(reportsFile, JSON.stringify(rows.slice(0, 200), null, 2), 'utf8');
    } catch {
      // ignore disk errors on read-only containers
    }
  };

  app.get('/api/reports', (req: Request, res: Response) => {
    const key = String(req.query.targetKey || '').trim().slice(0, 80);
    const all = readReports();
    const filtered = key ? all.filter(r => r.targetKey === key) : all;
    res.json({ reports: filtered.slice(0, 50) });
  });

  app.post('/api/reports', (req: Request, res: Response) => {
    const body = req.body || {};
    const targetKey = String(body.targetKey || '').trim().slice(0, 80);
    const targetLabel = String(body.targetLabel || '').trim().slice(0, 120);
    const level = String(body.level || '').trim();
    const note = String(body.note || '').trim().slice(0, 180);

    if (!targetKey || !targetLabel || !['quiet', 'busy', 'packed'].includes(level)) {
      res.status(400).json({ error: 'Valid targetKey, targetLabel, and level (quiet|busy|packed) are required.' });
      return;
    }

    const entry: CrowdReportEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      targetKey,
      targetLabel,
      level: level as 'quiet' | 'busy' | 'packed',
      note,
      createdAt: new Date().toISOString()
    };
    const next = [entry, ...readReports()].slice(0, 200);
    writeReports(next);
    res.status(201).json({ report: entry, reports: next.filter(r => r.targetKey === targetKey).slice(0, 20) });
  });

  app.get('/favicon.ico', (_req: Request, res: Response) => {
    const publicLogo = path.resolve(__dirname, 'public/assets/aistudio/Screenshot_2026-12-17_7.43.23_PM_49217b90.png');
    const distLogo = path.resolve(__dirname, 'dist/assets/aistudio/Screenshot_2026-12-17_7.43.23_PM_49217b90.png');
    const target = fs.existsSync(publicLogo) ? publicLogo : distLogo;
    if (fs.existsSync(target)) {
      res.type('image/png').sendFile(target);
      return;
    }
    res.status(404).end();
  });

  if (process.env.NODE_ENV !== 'production') {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false, allowedHosts: true },
      appType: 'spa'
    });

    app.use((req: Request, res: Response, next) => {
      if (req.path === '/dev-sw.js' || req.path === '/manifest.webmanifest') {
        res.setHeader('Cache-Control', 'no-store');
      }
      next();
    });

    // When HMR is disabled behind an HTTP-only proxy, Vite 8's default /@vite/client
    // still attempts a WebSocket connection to ws://localhost:24678. Serve a minimal
    // no-WebSocket client shim that preserves CSS updates and dynamic imports.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res
        .status(200)
        .setHeader('Content-Type', 'application/javascript; charset=utf-8')
        .setHeader('Cache-Control', 'no-store')
        .send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
let lastInsertedStyle;

if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}

export function updateStyle(id, content) {
  if (typeof document === 'undefined' || linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}

export function removeStyle(id) {
  if (typeof document === 'undefined') return;
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}

export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {}
  };
}

export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}

export class ErrorOverlay extends HTMLElement {
  constructor() { super(); }
}
`);
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          const normalized = filePath.replace(/\\/g, '/');
          if (
            normalized.endsWith('/sw.js') ||
            normalized.endsWith('/registerSW.js') ||
            normalized.endsWith('/manifest.webmanifest') ||
            normalized.endsWith('/index.html')
          ) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (normalized.includes('/assets/') && !normalized.includes('/assets/aistudio/')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        }
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
