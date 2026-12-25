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
  app.use(express.json());

  const ALLOWED_PROTOCOLS = new Set(['https:', 'http:', 'capacitor:', 'ionic:']);
  const SAFE_HOST_PATTERN = /^[a-z0-9.-]+(?::\d{1,5})?$/i;

  const parseSafeOrigin = (raw: string): string | null => {
    const candidate = raw.trim();
    if (!candidate) return null;
    try {
      const parsed = new URL(candidate);
      if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) return null;
      if (parsed.protocol === 'capacitor:' || parsed.protocol === 'ionic:') {
        const host = parsed.host.toLowerCase();
        if (!host || !SAFE_HOST_PATTERN.test(host)) return null;
        return `${parsed.protocol}//${host}`;
      }
      if (parsed.origin === 'null') return null;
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
      const normalized = parseSafeOrigin(raw);
      if (normalized) origins.add(normalized);
    }
    return origins;
  };

  const isAllowedOrigin = (req: Request, rawOrigin: string): string | null => {
    const normalizedOrigin = parseSafeOrigin(rawOrigin);
    if (!normalizedOrigin) return null;

    if (getDynamicAllowedOrigins().has(normalizedOrigin)) {
      return normalizedOrigin;
    }

    try {
      const originUrl = new URL(normalizedOrigin);
      const originHost = originUrl.host.toLowerCase();
      const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
        .split(',')[0]
        .trim()
        .toLowerCase();
      const reqProto =
        forwardedProto === 'https' || forwardedProto === 'http'
          ? `${forwardedProto}:`
          : `${req.protocol}:`;

      const forwardedHost = String(req.headers['x-forwarded-host'] || '')
        .split(',')[0]
        .trim()
        .toLowerCase();
      const directHost = String(req.headers.host || '').trim().toLowerCase();

      const hostMatches =
        (forwardedHost && SAFE_HOST_PATTERN.test(forwardedHost) && originHost === forwardedHost) ||
        (directHost && SAFE_HOST_PATTERN.test(directHost) && originHost === directHost);

      if (hostMatches && originUrl.protocol === reqProto) {
        return normalizedOrigin;
      }
    } catch {
      return null;
    }
    return null;
  };

  app.use('/api', (req: Request, res: Response, next) => {
    const rawOrigin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
    const matchedOrigin = rawOrigin ? isAllowedOrigin(req, rawOrigin) : null;

    if (rawOrigin) {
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
      if (rawOrigin && !matchedOrigin) {
        res.status(403).json({ error: 'Origin not allowed by CORS policy.' });
        return;
      }
      res.status(204).end();
      return;
    }

    if (rawOrigin && !matchedOrigin && req.method !== 'GET' && req.method !== 'HEAD') {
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
