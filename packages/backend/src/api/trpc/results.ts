import fs from 'node:fs';
import { z } from 'zod';
import { parse as parseCSV } from 'papaparse';
import { PythonShell } from 'python-shell';
import { publicProcedure, pythonPath, router } from '.';
import {
	type Dataset,
	configSchema,
	datasetTypes,
	datasetValues,
	resultsSchema,
	datasetNames,
} from '../../schema';
import { getOutDir } from '..';
import {
	type VariableCategory,
	type VariableInformation,
	getVariable,
	tryGetVariable,
} from './variables';

export const descriptiveStats = [
	'mean',
	'median',
	'std',
	'count_absolute',
	'count_relative',
	'min',
	'max',
	'iqr',
] as const;

export const availablePlots = ['boxplot', 'histogram'] as const;
export const ardsVariants = ['all', 'ards', 'non_ards'] as const;

async function getDatasetPath(
	processId: string,
	dataset: Dataset,
): Promise<string> {
	const configRaw = JSON.parse(
		await fs.promises.readFile(`${getOutDir(processId)}config.json`, 'utf-8'),
	);
	const config = configSchema.parse(configRaw);

	switch (dataset) {
		case 'training':
			return `${getOutDir(processId)}training_data.csv`;
		case 'test':
			return `${getOutDir(processId)}test_data.csv`;
		case 'preprocessed': {
			const datasetName = config.data.timeseries_file_path.split('/').pop();
			return `${getOutDir(processId)}${datasetName}_preprocessed.csv`;
		}
		case 'raw':
			return config.data.timeseries_file_path;
	}
}

const processProcedure = publicProcedure
	.input(z.object({ id: z.string() }))
	.use(async ({ input, next }) => {
		const outDir = getOutDir(input.id);

		return next({ ctx: { outDir } });
	});

export const resultsRouter = router({
	results: processProcedure
		.output(resultsSchema.or(z.null()))
		.query(async ({ ctx }) => {
			if (!fs.existsSync(`${ctx.outDir}/results.json`)) {
				return null;
			}

			const evaluation = JSON.parse(
				await fs.promises.readFile(`${ctx.outDir}/results.json`, 'utf-8'),
			);
			const config = JSON.parse(
				await fs.promises.readFile(`${ctx.outDir}/config.json`, 'utf-8'),
			);

			return { config, evaluation };
		}),
	datasetMeta: processProcedure.query(async ({ input }) => {
		// PERF: Have a metadata file that does not require reading the whole dataset
		const datasetRaw = await fs.promises.readFile(
			await getDatasetPath(input.id, 'preprocessed'),
			'utf-8',
		);
		const dataset = parseCSV(datasetRaw, { header: true });
		const fields =
			(dataset.meta.fields
				?.filter(f => f.length > 0) // For some reason, an empty string is included
				.filter(f => {
					const values = dataset.data.map(
						d => (d as Record<string, unknown>)[f],
					);
					if (f === 'ph-art') console.log(values);
					return values.some(
						v => !(['', null, undefined, '-100000.0'] as unknown[]).includes(v),
					);
				})
				.map(tryGetVariable)
				.filter(v => v !== undefined) as VariableInformation[]) ?? [];

		const fieldsByCategory = fields.reduce(
			(acc, field) => {
				const discriminator = field.category?.id ?? 'Other';
				if (!acc[discriminator]) {
					acc[discriminator] = { category: field.category, fields: [] };
				}
				acc[discriminator].fields.push(field);
				return acc;
			},
			{} as Record<
				string,
				{ category?: VariableCategory; fields: VariableInformation[] }
			>,
		);

		return {
			fields,
			fieldsByCategory,
		};
	}),
	dataset: processProcedure.query(async ({ input }) => {
		const datasetRaw = await fs.promises.readFile(
			await getDatasetPath(input.id, 'preprocessed'),
			'utf-8',
		);
		const dataset = parseCSV(datasetRaw, { header: true });

		return {
			data: dataset.data,
		};
	}),
	plot: processProcedure
		.input(
			z.object({
				kind: z.enum(availablePlots),
				datasets: z.array(datasetTypes),
				field: z.string(),
				title: z.string().optional(),
			}),
		)
		.query(async ({ input }) => {
			const paths = await Promise.all(
				input.datasets.map(d =>
					getDatasetPath(input.id, d).then(p => `${p}\t${datasetNames[d]}`),
				),
			);

			const args = [...paths.flatMap(p => ['--dataset', p])];
			if (input.title) args.push('--title', input.title);
			const field_name = getVariable(input.field).name;
			args.push(input.kind, '--field', input.field, '--field-name', field_name);

			const output = (
				await PythonShell.run('src_python/sirius/main.py', { pythonPath, args })
			).join('\n');
			return JSON.parse(output);
		}),
	stats: processProcedure
		.input(z.object({ id: z.string(), field: z.string() }))
		.output(
			z.record(datasetTypes, z.record(z.enum(descriptiveStats), z.number())),
		)
		.query(async ({ input }) => {
			const output: Record<string, unknown> = {};

			for (const dataset of datasetValues) {
				const path = await getDatasetPath(input.id, dataset);
				const dataset_output = (
					await PythonShell.run('src_python/stats.py', {
						pythonPath,
						args: ['stats', path, input.field],
					})
				).join('\n');
				output[dataset] = JSON.parse(dataset_output);
			}

			return output;
		}),
	populationAnalysis: processProcedure
		.input(
			z.object({
				field: z.string(),
				datasets: z.array(datasetTypes),
				kind: z.enum(availablePlots),
			}),
		)
		.query(async ({ input }) => {
			const paths = await Promise.all(
				input.datasets.map(d => getDatasetPath(input.id, d)),
			);
			const fieldName = getVariable(input.field).name;
			const args = [
				'--split-ards',
				'--title',
				`${fieldName}: Population Analysis`,
				...paths.flatMap(p => ['--dataset', p]),
				input.kind,
				'--field',
				input.field,
				'--field-name',
				fieldName,
			];
			const output = (
				await PythonShell.run('src_python/sirius/main.py', { pythonPath, args })
			).join('\n');
			return JSON.parse(output);
		}),
	populationStats: processProcedure
		.input(z.object({ field: z.string(), dataset: datasetTypes }))
		.output(
			z.record(
				z.enum(ardsVariants),
				z.record(z.enum(descriptiveStats), z.number()),
			),
		)
		.query(async ({ input }) => {
			const output: Record<string, unknown> = {};

			const path = await getDatasetPath(input.id, input.dataset);
			const base_args = ['stats', path, input.field];
			for (const variant of ardsVariants) {
				const args = [...base_args];
				switch (variant) {
					case 'ards':
						args.push('--ards');
						break;
					case 'non_ards':
						args.push('--non-ards');
						break;
				}

				const dataset_output = (
					await PythonShell.run('src_python/stats.py', {
						pythonPath,
						args,
					})
				).join('\n');

				output[variant] = JSON.parse(dataset_output);
			}

			return output;
		}),
});
