import fs from 'node:fs';
import { parse as parseCSV } from 'papaparse';
import { PythonShell } from 'python-shell';
import { z } from 'zod';
import { publicProcedure, pythonPath, router } from '.';
import { getOutDir } from '..';
import { logger } from '../..';
import { configSchema } from '../../schema';
import { VariableInformation, getVariable, tryGetVariable } from './variables';
import { availableModels } from 'core';

const processProcedure = publicProcedure
	.input(z.object({ id: z.string() }))
	.use(async ({ input, next }) => {
		const outDir = `${getOutDir(input.id)}`;

		return next({ ctx: { outDir } });
	});

export const classifyRouter = router({
	classifyPatients: processProcedure
		.input(
			z.object({
				files: z.array(z.object({ name: z.string(), content: z.string() })),
			}),
		)
		.output(
			z.union([
				z.object({ state: z.literal('success') }),
				z.object({ state: z.literal('error'), message: z.string() }),
			]),
		)
		.mutation(async ({ input, ctx }) => {
			const sublogger = logger.child({
				name: 'Classification Process',
				process_id: input.id,
				outdir: ctx.outDir,
			});

			sublogger.debug('Creating output directory');
			await fs.promises.mkdir(`${ctx.outDir}classify/`, { recursive: true });

			// TODO: Validate file contents
			sublogger.debug(`Writing ${input.files.length} file(s) to disk`);
			await Promise.all(
				input.files.map(async file => {
					await fs.promises.mkdir(`${ctx.outDir}classify/${file.name}`, {
						recursive: true,
					});
					await fs.promises.writeFile(
						`${ctx.outDir}classify/${file.name}/input.csv`,
						file.content,
					);
				}),
			);

			const modelConfig = await configSchema.parseAsync(
				JSON.parse(
					await fs.promises
						.readFile(`${ctx.outDir}config.json`)
						.then(b => b.toString()),
				),
			);
			const modelName = modelConfig.timeseries_models_to_execute[0];
			const model = availableModels.find(m => m.class_name === modelName);
			if (!model) throw new Error(`Model ${modelName} not found`);

			for (const file of input.files) {
				sublogger.info(`Classifying ${file.name}`);
				const config: z.infer<typeof configSchema> =
					structuredClone(defaultConfig);
				config.data.timeseries_file_path = `${ctx.outDir}classify/${file.name}/input.csv`;
				config.algorithm_base_path[model.internal_name] =
					`${ctx.outDir}${model.internal_name}`;
				config.timeseries_models_to_execute = [model.class_name];
				config.out_dir = `${ctx.outDir}classify/${file.name}/results/`;

				sublogger.info('Running framework');
				const shell = new PythonShell('mlp-framework/src/main.py', {
					args: ['-c', JSON.stringify(config)],
					pythonPath,
				});
				shell.on('message', message => sublogger.info(message));
				shell.on('stderr', message => sublogger.error(message));

				let error: string | undefined;
				shell.on('error', err => {
					sublogger.error(err);
					error = err.toString();
				});
				await new Promise(resolve => shell.on('close', resolve));
				if (error) return { state: 'error', message: error };
			}

			return { state: 'success' };
		}),
	listClassificationResults: processProcedure.query(async ({ ctx }) => {
		const dir = `${ctx.outDir}classify/`;
		if (!fs.existsSync(dir)) return [];

		const files = await fs.promises.readdir(dir);

		return files
			.filter(f => fs.statSync(`${dir}${f}`).isDirectory())
			.map(f => ({ name: f }));
	}),
	classificationResult: processProcedure
		.input(
			z.object({
				file: z.string(),
			}),
		)
		.query(async ({ input, ctx }) => {
			const modelConfig = await configSchema.parseAsync(
				JSON.parse(
					await fs.promises
						.readFile(`${ctx.outDir}config.json`)
						.then(b => b.toString()),
				),
			);
			const modelName = modelConfig.timeseries_models_to_execute[0];
			const model = availableModels.find(
				m => m.class_name === modelName,
			)?.internal_name;
			if (!model) throw new Error(`Model ${modelName} not found`);

			const file = `${ctx.outDir}classify/${input.file}/results/prediction_${model}.csv`;
			const datasetRaw = (await fs.promises.readFile(file)).toString();
			const dataset = parseCSV(datasetRaw, {
				header: true,
				transform: (value, field) => {
					// For some reason, SAP rendering gets messed up if not parsed
					// But all other fields are fine
					if (field === 'sap') return Number.parseFloat(value);
					return value;
				},
			});

			const fields =
				dataset.meta.fields?.map(f => tryGetVariable(f)).filter(Boolean) ?? [];
			fields.push({
				...getVariable('ards'),
				name: 'ARDS Predicted',
				id: 'ards_diagnosed',
			});

			return { raw: dataset, fields: fields as VariableInformation[] };
		}),
});

const defaultConfig: z.infer<typeof configSchema> = {
	process: {
		load_models: true,
		load_timeseries_data: true,
		perform_timeseries_classification: true,
		load_image_data: false,
		train_image_models: false,
		test_image_models: false,
		save_models: false,
		perform_filtering: false,
		perform_imputation: false,
		perform_unit_conversion: false,
		calculate_missing_params: false,
		perform_cross_validation: false,
		perform_data_segregation: false,
		perform_feature_selection: false,
		perform_timeseries_training: false,
		calculate_evaluation_metrics: false,
		perform_ards_onset_detection: false,
	},
	data: {
		timeseries_file_path: '',
		image_file_path: '',
		database: '',
		pneumonia_dataset: '',
		ards_dataset: '',
	},
	evaluation: {
		cross_validation: {
			shuffle: false,
			n_splits: -1,
		},
	},
	processing: {
		filtering: {
			filter: [],
		},
		imputation: {
			impute_empty_cells: false,
			default_imputation_method: 'forward',
			params_to_impute: [],
		},
		params_to_calculate: [],
		ards_onset_detection: {
			detection_rule: '4h',
			impute_missing_rows: false,
			remove_ards_patients_without_onset: false,
			return_rule: 'datapoint',
			series_end_point: -1,
			series_start_point: -1,
			update_ards_values: false,
		},
	},
	loading_paths: {},
	data_segregation: {
		percentage_of_ards_patients: -1,
		training_test_ratio: -1,
	},
	feature_selection: {
		k: -1,
		method: 'low_variance',
		variance: -1,
	},
	image_model_parameters: {
		method: '',
		mode: '',
		path: '',
		k_folds: -1,
		SEED_ards: -1,
		SEED_pneumonia: -1,
		learning_rate: -1,
		num_epochs_ards: -1,
		num_epochs_pneumonia: -1,
		batch_size_ards: -1,
		batch_size_pneumonia: -1,
	},
	image_models_to_execute: null,
	timeseries_models_to_execute: [],
};
