// src/services/idempotency.ts
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
const TTL   = 86_400; // 24 hours

export async function checkIdempotency(key: string): Promise<Record<string, unknown> | null> {
  const cached = await redis.get(`idempotency:${key}`);
  return cached ? JSON.parse(cached) : null;
}

export async function storeIdempotencyResult(key: string, result: Record<string, unknown>) {
  await redis.setex(`idempotency:${key}`, TTL, JSON.stringify(result));
}
