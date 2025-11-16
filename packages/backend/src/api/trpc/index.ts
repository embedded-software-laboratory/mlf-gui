import { publicProcedure, router } from '../../trpc';
import { processesRouter as processRouter } from './process';
import { resultsRouter } from './results';
import { classifyRouter } from './classify';

export { publicProcedure, router };
export const pythonPath = process.env.PYTHON_PATH || 'python';
export const appRouter = router({
	process: processRouter,
	results: resultsRouter,
	classify: classifyRouter,
});

export type AppRouter = typeof appRouter;
