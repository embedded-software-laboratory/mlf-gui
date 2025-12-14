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

function extractActiveModels(cfg: FrameworkConfig): string[] {
	const ms = cfg.models?.timeseries_models as any | undefined;
	const res: string[] = [];

	if (!ms) return res;

	const collectFrom = (rec: any) => {
		if (!rec) return [] as string[];
		if (Array.isArray(rec)) return rec as string[];
		if (rec && typeof rec === 'object') {
			return (Object.entries(rec) as [string, any][])
				.filter(([, v]) => v && (v.Active === true || v.Active === 'true'))
				.map(([k, v]) => (v && v.Names && v.Names.length ? v.Names[0] : k));
		}
		return [] as string[];
	};

	// Collect active models from all known model maps
	const keys = ['to_execute', 'to_train', 'to_evaluate', 'to_cross_validate'];
	for (const k of keys) {
		res.push(...collectFrom(ms[k]));
	}

	// Deduplicate while preserving order
	return Array.from(new Set(res));
}

async function makeId(config: FrameworkConfig): Promise<string> {
	const activeTypes = extractActiveModels(config);
	const type = activeTypes[0];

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
	).filter(c => {
		try {
			const ms = c.models?.timeseries_models as any | undefined;
			if (!ms) return false;
			const rec = ms.to_execute ?? ms.to_train;
			if (Array.isArray(rec)) return rec.includes(type);
			if (rec && typeof rec === 'object') {
				return (Object.entries(rec) as [string, any][]).some(([, v]) => {
					if (!v) return false;
					if (v.Active === true || v.Active === 'true') {
						if (v.Names && v.Names.length) return v.Names[0] === type;
						return true && type === (v && v.name ? v.name : undefined);
					}
					return false;
				});
			}
			return false;
		} catch {
			return false;
		}
	});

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

			// Extract active model name(s) from new object-shaped config
			const modelNames = extractActiveModels(config);

			const executed = modelNames.length ? modelNames[0] : undefined;
			const model_type = availableModels.find(m => m.class_name === executed)?.type;
			if (!model_type) throw new Error('Model not found');

			return {
				output: {
					dataset_path: config.data.timeseries_file_path,
					model_type: model_type as ModelType,
				},
				model_names: modelNames,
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

					const rawName = (configData as any).model_names && (configData as any).model_names.length
						? (configData as any).model_names[0]
						: (configData as any).model_name ?? '';
					const candidates = [
						rawName,
						rawName ? rawName.replace(/_/g, ' ') : rawName,
						rawName ? rawName.replace(/([a-z])([A-Z])/g, '$1 $2') : rawName,
						rawName
							? rawName
								.split('_')
								.map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
								.join(' ')
							: rawName,
					];

					const found = candidates.find(c => c && typeof c === 'string' && results[c]);

					return {
						id,
						state,
						last_updated,
						f1: (found && results[found]?.f1) ?? null,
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
