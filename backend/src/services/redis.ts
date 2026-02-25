import Redis from 'ioredis';
import { logger } from './logger';

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: 3,
  lazyConnect: true,
});

redis.on('connect', () => logger.info('Redis connected'));
redis.on('error', (err) => logger.error('Redis error', err));

export const CACHE_TTL = {
  SEARCH: 60 * 5,        // 5 minutes for search results
  CONTENT: 60 * 60 * 24, // 24 hours for content details
  RECOMMENDATIONS: 60 * 10, // 10 minutes for recommendations
} as const;

export const cacheGet = async <T>(key: string): Promise<T | null> => {
  const value = await redis.get(key);
  return value ? (JSON.parse(value) as T) : null;
};

export const cacheSet = async (key: string, value: unknown, ttl: number): Promise<void> => {
  await redis.set(key, JSON.stringify(value), 'EX', ttl);
};

export const cacheDel = async (key: string): Promise<void> => {
  await redis.del(key);
};

export default redis;
