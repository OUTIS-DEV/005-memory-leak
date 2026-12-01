import { Router } from 'express';

const startedAt = Date.now();
let requestsServed = 0;

export function countRequest() {
  requestsServed += 1;
}

const megabytes = (bytes: number) => Math.round((bytes / 1024 / 1024) * 10) / 10;

export const diagnosticsRouter = Router();

/** Process health for the on-call dashboard. */
diagnosticsRouter.get('/diagnostics', (_request, response) => {
  const memory = process.memoryUsage();
  response.json({
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    requestsServed,
    memory: {
      heapUsedMb: megabytes(memory.heapUsed),
      heapTotalMb: megabytes(memory.heapTotal),
      rssMb: megabytes(memory.rss),
    },
  });
});
