import winston from 'winston';
import { isProduction } from './env.js';

const { combine, timestamp, printf, colorize, splat } = winston.format;

const logFormat = printf(({ level, message, timestamp: ts, ...meta }) => {
  const metaString = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  return `${ts} [${level}]: ${message}${metaString}`;
});

export const logger = winston.createLogger({
  level: isProduction ? 'info' : 'debug',
  format: combine(timestamp(), splat(), logFormat),
  transports: [
    new winston.transports.Console({
      format: combine(colorize(), timestamp(), splat(), logFormat)
    })
  ]
});

