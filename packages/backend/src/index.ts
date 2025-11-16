import dotenv from 'dotenv';
dotenv.config();

import pino from 'pino';
import { app } from './api';
import { registerCleanup } from './process';

export const logger = pino();

const hostname = process.env.HOSTNAME ?? 'http://localhost';
logger.info({ hostname }, 'Starting server on %s', hostname);

registerCleanup();

const port = 3000;
app.listen(port, () => {
	logger.info({ port }, 'Server started on port %d', port);
});
