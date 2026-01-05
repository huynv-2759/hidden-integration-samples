import { createClient, RedisClientType } from 'redis';

let redisClient: RedisClientType;

export async function initializeRedis(): Promise<void> {
  redisClient = createClient({
    socket: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
    },
    password: process.env.REDIS_PASSWORD,
  });

  redisClient.on('error', (err) => console.error('Redis Client Error', err));
  redisClient.on('connect', () => console.log('✅ Redis connected'));

  await redisClient.connect();
}

export function getRedisClient(): RedisClientType {
  if (!redisClient) {
    throw new Error('Redis client not initialized');
  }
  return redisClient;
}

// Cache helper functions
export async function cacheGet(key: string): Promise<string | null> {
  return await redisClient.get(key);
}

export async function cacheSet(key: string, value: string, expirySeconds?: number): Promise<void> {
  if (expirySeconds) {
    await redisClient.setEx(key, expirySeconds, value);
  } else {
    await redisClient.set(key, value);
  }
}

export async function cacheDel(key: string): Promise<void> {
  await redisClient.del(key);
}
