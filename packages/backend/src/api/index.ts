import express from 'express';
import * as trpcExpress from '@trpc/server/adapters/express';
import cors from 'cors';
import { appRouter } from './trpc';
import { setup } from './http';

export type { AppRouter } from './trpc';

export const getOutDir = (id: string | number): string => `./Save/${id}/`;

const app = express();
app.use(cors());
app.use(
	'/trpc',
	trpcExpress.createExpressMiddleware({
		router: appRouter,
		middleware: cors(),
	}),
);
setup(app);

export { app };
