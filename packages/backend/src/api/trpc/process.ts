import fs from 'node:fs';
import {
	type ModelType,
	type ProcessStatus,
	type TrainingPhase,
	availableModels,
} from 'core';
import { PythonShell } from 'python-shell';
import { publicProcedure, pythonPath, router } from '.';
import { getOutDir } from '..';
import { logger } from '../..';
import {
	createProcess,
	deleteProcess,
	listProcesses,
	setProcessPhase,
} from '../../process';
import {
	type FrameworkConfig,
	configSchema,
	evaluationResultSchema,
} from '../../schema';
import type { ProcessMessage } from '../http';

const phaseLogSentinel = btoa('\t\tPHASE: ');

async function makeId(config: FrameworkConfig): Promise<string> {
	const type = config.timeseries_models_to_execute[0];

	const allIds = await fs.promises.readdir('./Save');
	const withMatchingType = (
		await Promise.all(
			allIds
				.map(async id =>
					fs.promises
						.readFile(`./Save/${id}/config.json`)
						.then(b => b.toString()),
				)
				.map(async cfgPromise =>
					configSchema.parseAsync(JSON.parse(await cfgPromise)),
				),
		)
	).filter(c => c.timeseries_models_to_execute[0] === type);

	const nextId = withMatchingType.length + 1;
	const typeShort = availableModels.find(
		m => m.class_name === type,
	)?.short_name;

	if (!typeShort) throw new Error('Model not found');

	return `MLF-${typeShort}-${nextId.toString().padStart(4, '0')}`;
}

export const processesRouter = router({
	runFramework: publicProcedure
		.input(configSchema)
		.mutation(async ({ input }) => {
			const id = await makeId(input);

			const sublogger = logger.child({
				name: 'Framework Process',
				process_id: id,
			});
			input.out_dir = getOutDir(id);
			sublogger.info(
				{ outdir: input.out_dir },
				'Starting framework instance',
				input.out_dir,
			);
			const json = JSON.stringify(input);

			const shell = new PythonShell('mlp-framework/src/main.py', {
				args: ['-c', json],
				pythonPath,
				pythonOptions: ['-u'],
			});

			const process = {
				id: id.toString(),
				shell,
				listeners: 0,
				sublogger,
				messages: [] as ProcessMessage[],
				started_at: new Date(),
			};

			shell.on('message', message => {
				sublogger.debug({ message }, 'Process message');

				if ((message as string).startsWith(phaseLogSentinel)) {
					const phase = (message as string).slice(phaseLogSentinel.length);
					sublogger.info({ phase }, 'Phase change');
					setProcessPhase(id.toString(), phase as TrainingPhase);
				}

				process.messages.push({
					kind: 'message',
					channel: 'stdout',
					message: message.toString(),
				});
			});
			shell.on('stderr', message => {
				sublogger.error({ message }, 'Process stderr');

				process.messages.push({
					kind: 'message',
					channel: 'stderr',
					message: message.toString(),
				});
			});
			shell.on('error', err => sublogger.error({ err }, 'Process error'));
			shell.on('pythonError', err =>
				sublogger.error({ err }, 'Process Python error'),
			);
			shell.on('close', () => {
				sublogger.info(
					{
						exitSignal: shell.exitSignal,
						exitCode: shell.exitCode,
					},
					'Process closed. Removing from running list.',
					id,
				);
				deleteProcess(id.toString());
			});

			createProcess(process);

			return {
				id: id.toString(),
			};
		}),

	processes: publicProcedure.query(async () => {
		async function parseConfiguration(id: string) {
			const configRaw = await fs.promises.readFile(
				`./Save/${id}/config.json`,
				'utf-8',
			);
			const config = await configSchema.parseAsync(JSON.parse(configRaw));

			const executed = config.timeseries_models_to_execute[0];
			const model_type = availableModels.find(
				m => m.class_name === executed,
			)?.type;
			if (!model_type) throw new Error('Model not found');

			return {
				output: {
					dataset_path: config.data.timeseries_file_path,
					model_type: model_type as ModelType,
				},
				model_name: config.timeseries_models_to_execute[0],
			};
		}

		const running = await Promise.all(
			listProcesses()
				.filter(p => !p.shell.terminated)
				.filter(p => fs.existsSync(`./Save/${p.id}/config.json`))
				.map<Promise<ProcessStatus>>(async p => ({
					id: p.id,
					listeners: p.listeners,
					phase: p.phase,
					started_at: p.started_at,
					state: 'running',
					last_updated: new Date(),
					...(await parseConfiguration(p.id).then(c => c.output)),
				})),
		);

		const parseFinished = (await fs.promises.readdir('./Save'))
			.filter(id => !listProcesses().some(p => p.id === id))
			.filter(id => fs.existsSync(`./Save/${id}/config.json`))
			.map<Promise<ProcessStatus>>(async id => {
				const state = await fs.promises
					.stat(`./Save/${id}/results.json`)
					.then(() => 'succeeded' as const)
					.catch(() => 'failed' as const);
				const last_updated = await fs.promises
					.stat(`./Save/${id}/results.json`)
					.then(s => s.mtime)
					.catch(() => null);

				const configData = await parseConfiguration(id);

				if (state === 'succeeded') {
					const resultsRaw = await fs.promises.readFile(
						`./Save/${id}/results.json`,
						'utf-8',
					);
					const results = await evaluationResultSchema.parseAsync(
						JSON.parse(resultsRaw),
					);

					const modelName = configData.model_name
						.split('_')
						.map(w => w.charAt(0).toUpperCase() + w.slice(1))
						.join(' ');

					return {
						id,
						state,
						last_updated,
						f1: results[modelName]?.f1 ?? null,
						...configData.output,
					};
				}

				return {
					id,
					state,
					last_updated,
					error: 'Error message', // TODO: Actually parse
					...configData.output,
				};
			});
		const finished = await Promise.all(parseFinished);

		return [...running, ...finished] as ProcessStatus[];
	}),
});
