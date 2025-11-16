export const trainingPhases = [
	'loading_data',
	'preprocessing',
	'training',
	'evaluating',
	'storing_results',
] as const;
export type TrainingPhase = (typeof trainingPhases)[number];

export const modelTypes = [
	'bayesian_network',
	'random_forest',
	'support_vector_machine',
	'recurrent_neural_network',
] as const;
export type ModelType = (typeof modelTypes)[number];

export const availableModels = [
	{
		type: 'bayesian_network',
		display_name: 'Bayesian Network',
		internal_name: 'Bayesian Network',
		class_name: 'Bayesian_network',
		short_name: 'BN',
	},
	{
		type: 'random_forest',
		display_name: 'Random Forest',
		internal_name: 'Random Forest',
		class_name: 'Random_forest',
		short_name: 'RF',
	},
	{
		type: 'support_vector_machine',
		display_name: 'Support Vector Machine',
		internal_name: 'Support Vector Machine',
		class_name: 'Support_vector_machine',
		short_name: 'SVM',
	},
	{
		type: 'recurrent_neural_network',
		display_name: 'Recurrent Neural Network',
		internal_name: 'Recurrent neural network',
		class_name: 'Recurrent_neural_network',
		short_name: 'RNN',
	},
];

export type ProcessStatus = {
	id: string;
	model_type: ModelType;
	dataset_path: string | null;
	last_updated: Date | null;
} & (
		| {
			state: 'running';
			listeners: number;
			phase: TrainingPhase | undefined;
			started_at: Date;
		}
		| {
			state: 'succeeded';
			f1: number;
		}
		| { state: 'failed'; error: string }
	);

export const availableDatasets = [
	{ file_name: 'uka_min.npy', display_name: 'Minimized', hidden: true },
	{ file_name: 'uka_min.csv', display_name: 'Minimized', hidden: false },
	{ file_name: '2024-05-29.csv', display_name: 'Full', hidden: false },
	{ file_name: 'mimic4.csv', display_name: 'MIMIC-IV', hidden: false },
];
export type Dataset = (typeof availableDatasets)[number];
