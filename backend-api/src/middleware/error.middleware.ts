import { Request, Response, NextFunction } from 'express';
import { StructuredLogger } from '../utils/logger.utils';

const logger = new StructuredLogger('api');

export async function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  await logger.error('Unhandled error', err, {
    path: req.path,
    method: req.method,
    body: req.body,
  });

  res.status(err.status || 500).json({
    error: {
      message: err.message || 'Internal server error',
      code: err.code,
    },
  });
}
