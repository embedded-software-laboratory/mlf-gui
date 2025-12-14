import { z } from 'zod';

export const datasetValues = [
	'training',
	'test',
	'complete',
	'raw',
] as const;
export const datasetTypes = z.enum(datasetValues);
export type Dataset = z.infer<typeof datasetTypes>;
export const datasetNames: Record<Dataset, string> = {
	training: 'Training',
	test: 'Testing',
	raw: 'Raw',
	complete: 'Complete',
};

export const configSchema = z.object({
	// New config schema based on `config_new.json`
	storage_path: z.string(),
	process: z.object({
		load_models: z.boolean(),
		load_timeseries_data: z.boolean(),
		perform_anomaly_detection: z.boolean(),
		perform_imputation: z.boolean(),
		perform_unit_conversion: z.boolean(),
		calculate_missing_params: z.boolean(),
		perform_ards_onset_detection: z.boolean(),
		perform_filtering: z.boolean(),
		perform_feature_selection: z.boolean(),
		perform_data_segregation: z.boolean(),
		perform_timeseries_training: z.boolean(),
		perform_timeseries_classification: z.boolean(),
		perform_threshold_optimization: z.boolean(),
		calculate_evaluation_metrics: z.boolean(),
		perform_cross_validation: z.boolean(),
		save_models: z.boolean(),
		load_image_data: z.boolean(),
		train_image_models: z.boolean(),
		test_image_models: z.boolean(),
	}),
	supported_algorithms: z.object({
		timeseries_models: z.array(z.string()),
		image_models: z.any().nullable(),
	}),
	models: z.object({
		timeseries_models: z.object({
			base_path_config: z.record(z.string(), z.string()),
			// model entry shape used in new configs (Active flag, Names, Configs, ...)
			model_entry: z.object({
				Active: z.boolean().optional(),
				Configs: z.array(z.string()).optional(),
				Names: z.array(z.string()).optional(),
			}).passthrough(),
			to_train: z.record(z.string(), z.object({
				Active: z.boolean().optional(),
				Configs: z.array(z.string()).optional(),
				Names: z.array(z.string()).optional(),
			}).passthrough()),
			to_cross_validate: z.record(z.string(), z.object({
				Active: z.boolean().optional(),
				Configs: z.array(z.string()).optional(),
				Names: z.array(z.string()).optional(),
			}).passthrough()),
			to_evaluate: z.record(z.string(), z.object({
				Active: z.boolean().optional(),
				Names: z.array(z.string()).optional(),
			}).passthrough()),
			to_execute: z.record(z.string(), z.object({
				Active: z.boolean().optional(),
				Names: z.array(z.string()).optional(),
			}).passthrough()),
		}),
	}),
	algorithm_base_path: z.record(z.string(), z.string()),
	data: z.object({
		ards_dataset: z.string(),
		database: z.string(),
		pneumonia_dataset: z.string(),
		timeseries_file_path: z.string(),
		import_type: z.string(),
		image_file_path: z.any().nullable(),
	}),
	preprocessing: z.object({
		patients_per_process: z.number(),
		max_processes: z.number(),
		anomaly_detection: z.record(z.string(), z.any()),
		filtering: z.object({ filter: z.array(z.string()) }),
		imputation: z.object({
			default_imputation_method: z.string(),
			impute_empty_cells: z.boolean(),
			params_to_impute: z.array(z.string()),
		}),
		params_to_calculate: z.array(z.string()),
		ards_onset_detection: z.object({
			detection_rule: z.string(),
			impute_missing_rows: z.boolean(),
			remove_ards_patients_without_onset: z.boolean(),
			return_rule: z.string(),
			series_end_point: z.number(),
			series_start_point: z.number(),
			update_ards_values: z.boolean(),
		}),
	}),
	feature_selection: z.object({
		method: z.string(),
		variance: z.number(),
		k: z.number(),
	}),
	data_segregation: z.object({
		training_test_ratio: z.number(),
		percentage_of_ards_patients: z.number(),
		splitting_seed: z.number(),
	}),
	evaluation: z.object({
		cross_validation: z.object({
			n_splits: z.number(),
			random_state: z.number(),
			shuffle: z.boolean(),
		}),
		evaluation_metrics: z.array(z.string()),
		evaluation_name: z.string(),
		threshold_optimization_algorithms: z.array(z.string()),
	}),
	// keep compatibility: some configs still expose image model params or out_dir
	image_model_parameters: z.object({
		method: z.string(),
		mode: z.string(),
		num_epochs_pneumonia: z.number(),
		num_epochs_ards: z.number(),
		batch_size_pneumonia: z.number(),
		batch_size_ards: z.number(),
		SEED_pneumonia: z.number(),
		SEED_ards: z.number(),
		learning_rate: z.number(),
		k_folds: z.number(),
		path: z.string(),
	}),
	out_dir: z.string(),
});
export type FrameworkConfig = z.infer<typeof configSchema>;

export const evaluationResultSchema = z.record(
	z.string(),
	z.object({
		tprs: z.array(z.number()),
		fprs: z.array(z.number()),
		auc_scores: z.number(),
		acc: z.number(),
		sens: z.number(),
		spec: z.number(),
		f1: z.number(),
		mcc: z.number(),
		jaccard: z.number(),
		cross_validation: z.object({
			tprs: z.array(z.array(z.number())),
			fprs: z.array(z.array(z.number())),
			auc_scores: z.array(z.array(z.number())),
			acc: z.number(),
			sens: z.number(),
			spec: z.number(),
			f1: z.number(),
			mcc: z.number(),
		}),
	}),
);

export const resultsSchema = z.object({
	evaluation: evaluationResultSchema,
	config: configSchema,
});
