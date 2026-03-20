import { Queue, Worker } from 'bullmq';
import { getRedis } from '../core/redis.js';

let optimizationQueue = null;

export function getOptimizationQueue() {
  if (!optimizationQueue) {
    optimizationQueue = new Queue('optimization', {
      connection: getRedis(),
    });
  }
  return optimizationQueue;
}

export default getOptimizationQueue;
