import Queue from 'bull';
import { processVideoJob } from './worker.js';

const videoQueue = new Queue('video processing', {
  redis: {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT
  }
});

videoQueue.process(processVideoJob);

export const addVideoJob = (data) => {
  return videoQueue.add(data, {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000
    }
  });
};

export default videoQueue;