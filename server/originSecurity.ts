import type { NextFunction, Request, Response } from 'express';

export const ALLOWED_ORIGIN_PROTOCOLS: ReadonlySet<string> = new Set([
  'https:',
  'http:',
  'capacitor:',
  'ionic:',
]);

const DNS_LABEL_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const IPV4_PATTERN = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const IPV6_BRACKET_PATTERN = /^\[[0-9a-f:.]+\]$/i;
const ALL_NUMERIC_OR_HEX_LABEL = /^(?:\d+|0x[0-9a-f]+)$/i;
const ORIGIN_SCHEME_PATTERN = /^(https?|capacitor|ionic):\/\//i;
const CONTROL_OR_WS_PATTERN = /[\s\u0000-\u001f\u007f]/;

export function isValidPort(portStr: string): boolean {
  if (!/^[1-9]\d{0,4}$/.test(portStr)) return false;
  const port = Number(portStr);
  return Number.isInteger(port) && port >= 1 && port <= 65535;
}

export function isValidHostname(hostname: string): boolean {
  if (!hostname || hostname.length > 253) return false;
  if (IPV6_BRACKET_PATTERN.test(hostname)) {
    try {
      const check = new URL(`http://${hostname}`);
      return Boolean(check.hostname);
    } catch {
      return false;
    }
  }
  if (IPV4_PATTERN.test(hostname)) {
    return hostname.split('.').every((octet) => {
      if (octet.length > 1 && octet.startsWith('0')) return false;
      const num = Number(octet);
      return Number.isInteger(num) && num >= 0 && num <= 255;
    });
  }
  if (hostname.startsWith('.') || hostname.endsWith('.') || hostname.includes('..')) {
    return false;
  }
  const labels = hostname.split('.');
  // Reject non-canonical IPv4 forms (octal 0127.0.0.1, hex 0x7f.1, decimal int, shorthand)
  const lastLabel = labels[labels.length - 1];
  if (ALL_NUMERIC_OR_HEX_LABEL.test(lastLabel)) {
    return false;
  }
  return labels.every((label) => DNS_LABEL_PATTERN.test(label));
}

function extractAuthorityParts(authority: string): { hostname: string; port: string } | null {
  if (authority.startsWith('[')) {
    const closeIdx = authority.indexOf(']');
    if (closeIdx === -1) return null;
    const hostname = authority.slice(0, closeIdx + 1);
    const remainder = authority.slice(closeIdx + 1);
    if (!remainder) return { hostname, port: '' };
    if (!remainder.startsWith(':')) return null;
    return { hostname, port: remainder.slice(1) };
  }
  const colonIdx = authority.lastIndexOf(':');
  if (colonIdx === -1) return { hostname: authority, port: '' };
  // Reject bare unbracketed IPv6 or multiple colons
  if (authority.indexOf(':') !== colonIdx) return null;
  return {
    hostname: authority.slice(0, colonIdx),
    port: authority.slice(colonIdx + 1),
  };
}

export interface ParseOriginOptions {
  allowPath: boolean;
}

export function parseSafeOrigin(raw: string, options: ParseOriginOptions): string | null {
  const candidate = raw.trim();
  if (!candidate || candidate === '*' || candidate.toLowerCase() === 'null') return null;
  if (CONTROL_OR_WS_PATTERN.test(candidate)) return null;
  if (!ORIGIN_SCHEME_PATTERN.test(candidate)) return null;

  const afterScheme = candidate.slice(candidate.indexOf('://') + 3);
  if (!afterScheme || afterScheme.includes('*')) return null;

  const authorityEnd = afterScheme.search(/[/?#]/);
  const authority = authorityEnd === -1 ? afterScheme : afterScheme.slice(0, authorityEnd);
  if (!authority || authority.includes('@')) return null;
  if (!options.allowPath && authorityEnd !== -1) return null;

  const parts = extractAuthorityParts(authority);
  if (!parts) return null;
  if (!isValidHostname(parts.hostname)) return null;
  if (parts.port !== '' && !isValidPort(parts.port)) return null;

  try {
    const parsed = new URL(candidate);
    if (!ALLOWED_ORIGIN_PROTOCOLS.has(parsed.protocol)) return null;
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
}

export function getDynamicAllowedOrigins(
  port: number,
  env: NodeJS.ProcessEnv = process.env
): Set<string> {
  const origins = new Set<string>([
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
    'ionic://localhost',
    `http://localhost:${port}`,
    `http://127.0.0.1:${port}`,
  ]);

  const envCandidates = [
    env.APP_URL || '',
    ...(env.CORS_ALLOWED_ORIGINS || '').split(','),
  ];
  for (const raw of envCandidates) {
    const normalized = parseSafeOrigin(raw, { allowPath: true });
    if (normalized) origins.add(normalized);
  }
  return origins;
}

export function resolveRequestOrigin(req: Request): string | null {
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

  return parseSafeOrigin(`${reqProto}//${candidateHost}`, { allowPath: false });
}

export function isAllowedOrigin(
  req: Request,
  rawOrigin: string,
  port: number,
  env: NodeJS.ProcessEnv = process.env
): string | null {
  const normalizedOrigin = parseSafeOrigin(rawOrigin, { allowPath: false });
  if (!normalizedOrigin) return null;

  if (getDynamicAllowedOrigins(port, env).has(normalizedOrigin)) {
    return normalizedOrigin;
  }

  const requestOrigin = resolveRequestOrigin(req);
  if (requestOrigin && normalizedOrigin === requestOrigin) {
    return normalizedOrigin;
  }
  return null;
}

export function createApiCorsMiddleware(port: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    const originHeader = req.headers.origin;
    const hasOrigin = originHeader !== undefined;
    const rawOrigin = typeof originHeader === 'string' ? originHeader : '';
    const matchedOrigin = rawOrigin ? isAllowedOrigin(req, rawOrigin, port) : null;

    if (hasOrigin) {
      res.setHeader('Vary', 'Origin');
    }
    if (matchedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', matchedOrigin);
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type,Authorization,Accept,X-Requested-With'
      );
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
  };
}
