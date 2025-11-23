import type { ErrorRequestHandler } from 'express';
import { logger } from '../config/logger.js';

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  logger.error('Unhandled error', { err, path: req.path, requestId: req.requestId });
  if (res.headersSent) {
    return next(err);
  }

  const status = err.statusCode ?? 500;
  const message = status === 500 ? 'Internal server error' : err.message;

  return res.status(status).json({ message });
};

