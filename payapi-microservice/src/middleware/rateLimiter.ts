// src/middleware/rateLimiter.ts
import { Request, Response, NextFunction } from 'express';
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

const WINDOW_SECONDS = 60;
const MAX_REQUESTS   = 100;

export async function rateLimiter(req: Request, res: Response, next: NextFunction) {
  const key   = `ratelimit:${req.ip}`;
  const count = await redis.incr(key);

  if (count === 1) await redis.expire(key, WINDOW_SECONDS);

  res.setHeader('X-RateLimit-Limit',     MAX_REQUESTS);
  res.setHeader('X-RateLimit-Remaining', Math.max(0, MAX_REQUESTS - count));

  if (count > MAX_REQUESTS) {
    return res.status(429).json({ error: 'Too many requests — slow down' });
  }

  next();
}
