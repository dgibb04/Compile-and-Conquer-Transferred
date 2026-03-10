import { createClient } from 'redis';

/**
 * @fileoverview Redis Client Configuration
 * Shared Redis client for distributed cache (registration tokens, signaling messages)
 * Enables multi-instance deployments and data persistence
 */

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
});

redisClient.on('error', (err) => console.error('Redis client error:', err));

if (process.env.NODE_ENV !== 'test') {
  await redisClient.connect();
}

export default redisClient;
