import http from 'http';
import app from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

const server = http.createServer(app);

server.listen(env.PORT, () => {
  logger.info('VoIP SaaS API listening on port %d', env.PORT);
});

