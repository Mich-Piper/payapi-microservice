// src/middleware/apiKey.ts
import { Request, Response, NextFunction } from 'express';

const VALID_KEYS = new Set(
  (process.env.API_KEYS || '').split(',').map(k => k.trim()).filter(Boolean)
);

export function apiKeyAuth(req: Request, res: Response, next: NextFunction) {
  // Webhooks bypass API key auth (they use HMAC instead)
  if (req.path.startsWith('/webhook') || req.path === '/health') return next();

  const key =
    req.headers['x-api-key'] as string ||
    req.headers.authorization?.replace('Bearer ', '');

  if (!key || !VALID_KEYS.has(key)) {
    return res.status(401).json({ error: 'Invalid or missing API key' });
  }

  (req as any).apiKeyId = key.slice(-6); // last 6 chars for audit log
  next();
}
