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
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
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
