import { Request, Response, NextFunction } from 'express';
import { StructuredLogger } from '../utils/logger.utils';

const logger = new StructuredLogger('api');

export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const startTime = Date.now();

  res.on('finish', async () => {
    const duration = Date.now() - startTime;
    await logger.logApiCall({
      service: 'payment-gateway',
      endpoint: req.path,
      method: req.method,
      statusCode: res.statusCode,
      duration,
    });
  });

  next();
}
