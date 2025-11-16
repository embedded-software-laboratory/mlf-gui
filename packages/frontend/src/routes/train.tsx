import { ErrorPage } from '@/components/error-page';
import { Formik, Form, useFormikContext } from 'formik';
import { trpc } from '@/trpc';
import { FormButton } from '@/components/ui/button';
import default_config from '@/default_config.json';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { z } from 'zod';
import { toFormikValidationSchema } from 'zod-formik-adapter';
import { configSchema } from 'backend/src/schema';
import {
	FormSelect,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import { FormToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Label } from '@/components/ui/label';
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from '@/components/ui/accordion';
import { FormSwitch } from '@/components/ui/switch';
import { FormInput } from '@/components/ui/input';
import { FormSlider } from '@/components/ui/slider';
import { Help } from '@/components/ui/help';
import { availableDatasets } from 'core';

const FormSchema = z.object({
	config: configSchema,
});

function TrainPage() {
	const navigate = useNavigate();
	const runFramework = trpc.process.runFramework.useMutation();

	const run = async (values: { config: unknown }) => {
		// biome-ignore lint/suspicious/noExplicitAny: this really doesn't need a type
		const { id } = await runFramework.mutateAsync(values.config as any);
		navigate({ to: `/processes/${id}/live` });
	};

	return (
		<div>
			<Formik
				initialValues={{ config: default_config }}
				validationSchema={toFormikValidationSchema(FormSchema)}
				onSubmit={run}>
				<ConfigForm />
			</Formik>
		</div>
	);
}
export const Route = createFileRoute('/train')({
	component: TrainPage,
	errorComponent: ErrorPage,
});

function ConfigForm() {
	const { values } = useFormikContext<z.infer<typeof FormSchema>>();

	return (
		<Form className="grid grid-cols-1 gap-x-4 xl:grid-cols-2">
			<Accordion
				className="space-y-8"
				type="multiple"
				defaultValue={['general']}>
				<AccordionItem value="general">
					<AccordionTrigger>General</AccordionTrigger>
					<AccordionContent className="space-y-4 px-1">
						<FormSelect label="Dataset" name="config.data.timeseries_file_path">
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{availableDatasets
									.filter(d => !d.hidden)
									.map(({ file_name, display_name }) => (
										<SelectItem
											key={file_name}
											value={`mlp-framework/Data/${file_name}`}>
											{display_name}
										</SelectItem>
									))}
							</SelectContent>
						</FormSelect>
						<FormSelect
							label="Model Type"
							name="config.timeseries_models_to_execute[0]">
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="Random_forest">Random Forest</SelectItem>
								<SelectItem value="Bayesian_network">
									Bayesian Network
								</SelectItem>
								<SelectItem value="Support_vector_machine">
									Support Vector Machine
								</SelectItem>
								<SelectItem value="Recurrent_neural_network">
									Recurrent Neural Network
								</SelectItem>
							</SelectContent>
						</FormSelect>
					</AccordionContent>
				</AccordionItem>
				<AccordionItem value="data_processing">
					<AccordionTrigger>Data Processing</AccordionTrigger>
					<AccordionContent className="space-y-4 px-1">
						<div className="flex items-center gap-4">
							<div className="flex-grow">
								<FormToggleGroup
									type="multiple"
									label="Filters"
									name="config.processing.filtering.filter"
									enabledIf="config.process.perform_filtering">
									<ToggleGroupItem value="A">A</ToggleGroupItem>
									<ToggleGroupItem value="B">B</ToggleGroupItem>
									<ToggleGroupItem value="C">C</ToggleGroupItem>
								</FormToggleGroup>
							</div>
							<Help className="mt-4">
								Filter out data points that don't match the criteria. The
								following filters are available:
								<div className="mt-2" />
								<ul>
									<li>
										<strong>A:</strong> Discard admissions with{' '}
										<i>horovitz &lt; 200mmHg</i>
									</li>
									<li>
										<strong>B:</strong> Discard admissions with{' '}
										<i>horovitz &lt; 200mmHg</i> only if{' '}
										<i>
											no diagnosis of heart failure, pulmonary edema or
											hypovolemia{' '}
										</i>
										is present
									</li>
									<li>
										<strong>C:</strong> Discard admissions with{' '}
										<i>horovitz &gt; 300mmHg</i> if an <i>ARDS diagnosis</i> is
										present
									</li>
								</ul>
							</Help>
							<FormSwitch
								name="config.process.perform_filtering"
								className="mt-4"
							/>
						</div>

						{/* TODO: Support per-field overrides */}
						<div className="flex items-center gap-4">
							<FormSelect
								label="Imputation Method"
								name="config.processing.imputation.default_imputation_method"
								enabledIf="config.process.perform_imputation"
								className="flex-grow">
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="forward">Forward</SelectItem>
									<SelectItem value="backfill">Backfill</SelectItem>
									<SelectItem value="mean">Mean</SelectItem>
									<SelectItem value="linear_interpolation">
										Linear Interpolation
									</SelectItem>
								</SelectContent>
							</FormSelect>
							<Help className="mt-4">
								Impute missing values in the dataset. The following methods are
								available:
								<div className="mt-2" />
								<ul>
									<li>
										<strong>Forward:</strong> Fill missing values with the
										previous value
									</li>
									<li>
										<strong>Backfill:</strong> Fill missing values with the next
										value
									</li>
									<li>
										<strong>Mean:</strong> Fill missing values with the mean
									</li>
									<li>
										<strong>Linear Interpolation:</strong> Fill missing values
										using a linear interpolation
									</li>
								</ul>
							</Help>
							<FormSwitch
								name="config.process.perform_imputation"
								className="mt-4"
							/>
						</div>

						<div className="flex items-start gap-4">
							<div className="flex-grow">
								<FormToggleGroup
									type="multiple"
									label="Parameters to Calculate"
									name="config.processing.params_to_calculate"
									className="grid md:grid-cols-2 lg:grid-cols-3"
									enabledIf="config.process.calculate_missing_params">
									<ToggleGroupItem value="horovitz">Horovitz</ToggleGroupItem>
									<ToggleGroupItem value="delta-p">Delta P</ToggleGroupItem>
									<ToggleGroupItem value="tidal-vol-per-kg">
										Tidal-Vol. per KG
									</ToggleGroupItem>
									<ToggleGroupItem value="liquid-balance">
										Liquid Balance
									</ToggleGroupItem>
									<ToggleGroupItem value="lymphocytes (absolute)">
										Lymphocytes (absolute)
									</ToggleGroupItem>
									<ToggleGroupItem value="lymphocytes (percentage)">
										Lymphocytes (percentage)
									</ToggleGroupItem>
									<ToggleGroupItem value="i-e">I:E</ToggleGroupItem>
									<ToggleGroupItem value="age">Age</ToggleGroupItem>
									<ToggleGroupItem value="admission period">
										Admission Period
									</ToggleGroupItem>
								</FormToggleGroup>
							</div>
							<Help className="mt-6">
								Infer missing parameters from the dataset.
								<div className="mt-2" />
								For example, this would mean calculating the Horovitz index from
								the PaO2 and FiO2 values, or the age from date of birth and
								admission time.
							</Help>
							<FormSwitch
								name="config.process.calculate_missing_params"
								tooltip="Toggle parameter calculation"
								className="mt-6"
							/>
						</div>

						<div>
							<Label>ARDS Onset Detection</Label>
							<div className="flex items-start gap-4">
								<div className="flex-grow space-y-2">
									<FormSelect
										name="config.processing.ards_onset_detection.detection_rule"
										enabledIf="config.process.perform_ards_onset_detection">
										<SelectTrigger>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="4h">
												Horvitz &lt; 300mmHg for 4h
											</SelectItem>
											<SelectItem value="12h">
												Horvitz &lt; 300mmHg for 12h
											</SelectItem>
											<SelectItem value="24h">
												Horvitz &lt; 300mmHg for 24h
											</SelectItem>
											<SelectItem value="lowest_horovitz">
												Lowest Horovitz
											</SelectItem>
											<SelectItem value="first_horovitz">
												First Horovitz under 300mmHg
											</SelectItem>
											<SelectItem value="4h_50">
												50% of Horovitz-Values &lt; 300mmHg for 4h
											</SelectItem>
										</SelectContent>
									</FormSelect>
									<FormSelect
										name="config.processing.ards_onset_detection.return_rule"
										enabledIf="config.process.perform_ards_onset_detection">
										<SelectTrigger>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="datapoint">
												Return single datapoint
											</SelectItem>
											<SelectItem value="data_series_as_series">
												Return data series
											</SelectItem>
											<SelectItem value="data_series_as_datapoint">
												Return data series as single row
											</SelectItem>
										</SelectContent>
									</FormSelect>
									{/* TODO: Think of smart way to configure bounds for data_series return */}
								</div>
								<Help className="mt-1">
									Detect the onset of ARDS for each admission, and only include
									that timepoint (or time-range, depending on the setting). For
									negative patients, the most likely timepoint is used.
									<br />
									The following output options are available:
									<div className="mt-2" />
									<ul>
										<li>
											<strong>Return single datapoint:</strong> Only uses the
											exact timepoint at which ARDS was first detected
										</li>
										<li>
											<strong>Return data series:</strong> Returns a range of
											datapoints around the time ARDS was first detected.{' '}
											<i>Outputs multiple rows</i>.
										</li>
										<li>
											<strong>Return data series as single row:</strong> Returns
											a range of datapoints around the time ARDS was first
											detected. <i>Outputs a single row</i>. For example, a
											column called <code>i_e</code> would be expanded to{' '}
											<code>i_e_1</code>, <code>i_e_2</code>, <code>i_e_3</code>
											, etc.
										</li>
									</ul>
								</Help>
								<FormSwitch
									name="config.process.perform_ards_onset_detection"
									className="mt-1"
								/>
							</div>
						</div>
					</AccordionContent>
				</AccordionItem>
				<AccordionItem value="feature_selection">
					<AccordionTrigger>Feature Selection</AccordionTrigger>
					<AccordionContent className="space-y-4 px-1">
						<FormSwitch
							label="Enable Feature Selection"
							name="config.process.perform_feature_selection"
						/>
						<div className="flex gap-4">
							<FormSelect
								className="flex-grow"
								name="config.feature_selection.method"
								label="Method"
								enabledIf="config.process.perform_feature_selection">
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="low_variance">
										Remove Low Variance
									</SelectItem>
									<SelectItem value="univariate">
										Univariate Statistical Test
									</SelectItem>
									<SelectItem value="recursive">
										Recursive Feature Elimination
									</SelectItem>
									<SelectItem value="recursive_with_cv">
										Cross Validation + Recursive Feature Elimination
									</SelectItem>
									<SelectItem value="L1">L1-based</SelectItem>
									<SelectItem value="tree">Tree Based</SelectItem>
									<SelectItem value="sequential">Sequential</SelectItem>
								</SelectContent>
							</FormSelect>
							<Help className="mt-6">
								Select a method to reduce the number of features. The following
								methods are available:
								<div className="mt-2" />
								<ul>
									<li>
										<strong>Low Variance:</strong> Remove features with low
										variance
									</li>
									<li>
										<strong>Univariate Statistical Test:</strong> Select
										features based on univariate statistical tests
									</li>
									<li>
										<strong>Recursive Feature Elimination:</strong> Recursively
										remove features based on importance
									</li>
									<li>
										<strong>
											Cross Validation + Recursive Feature Elimination:
										</strong>{' '}
										Recursively remove features based on importance, using cross
										validation
									</li>
									<li>
										<strong>L1-based:</strong> Select features based on L1
										regularization
									</li>
									<li>
										<strong>Tree Based:</strong> Select features based on tree
										importance
									</li>
									<li>
										<strong>Sequential:</strong> Sequentially select features
									</li>
								</ul>
							</Help>
						</div>
						{values.config.feature_selection.method === 'low_variance' && (
							<div className="flex gap-4">
								<FormInput
									className="flex-grow"
									type="number"
									name="config.feature_selection.variance"
									label="Variance"
									enabledIf="config.process.perform_feature_selection"
								/>
								<Help className="mt-6">
									The threshold variance, below which features are discarded
								</Help>
							</div>
						)}
						{['univariate', 'recursive', 'recursive_with_cv'].includes(
							values.config.feature_selection.method,
						) && (
								<div className="flex gap-4">
									<FormInput
										className="flex-grow"
										type="number"
										name="config.feature_selection.k"
										label="Features to Select"
										enabledIf="config.process.perform_feature_selection"
									/>
									<Help className="mt-6">
										The amount of features to be kept after feature selection
									</Help>
								</div>
							)}
					</AccordionContent>
				</AccordionItem>
				<AccordionItem value="data_segregation">
					<AccordionTrigger>Data Segregation</AccordionTrigger>
					<AccordionContent className="space-y-4 px-1">
						<FormSwitch
							label="Enable Data Segregation"
							name="config.process.perform_data_segregation"
						/>
						{/* TODO: Add a 'description' below slider, which writes out distribution of training to test patients */}
						<div className="flex gap-4">
							<FormSlider
								className="flex-grow"
								label={`Training/Test Ratio: ${values.config.data_segregation.training_test_ratio.toFixed(2)}`}
								name="config.data_segregation.training_test_ratio"
								enabledIf="config.process.perform_data_segregation"
								max={1}
								step={0.01}
							/>
							<Help className="mt-4">
								Determine the percentage of patients that should be used for
								training. The remaining patients are used for testing.
							</Help>
						</div>
					</AccordionContent>
				</AccordionItem>
				<AccordionItem value="cross_validation">
					<AccordionTrigger>Cross Validation</AccordionTrigger>
					<AccordionContent className="space-y-4 px-1">
						<FormSwitch
							label="Enable Cross Validation"
							name="config.process.perform_cross_validation"
						/>
						<FormSlider
							label={`Number of Folds: ${values.config.evaluation.cross_validation.n_splits}`}
							name="config.evaluation.cross_validation.n_splits"
							enabledIf="config.process.perform_cross_validation"
							min={2}
							max={32}
						/>
						<FormSwitch
							label="Shuffle Dataset"
							name="config.evaluation.cross_validation.shuffle"
							enabledIf="config.process.perform_cross_validation"
						/>
					</AccordionContent>
				</AccordionItem>
				<div>
					<FormButton type="submit">Run</FormButton>
				</div>
			</Accordion>
			<ConfigPreview />
		</Form>
	);
}

function ConfigPreview() {
	const { values } = useFormikContext();

	// biome-ignore lint/suspicious/noExplicitAny: this really doesn't need a type
	const json = JSON.stringify((values as any).config, null, 2);

	if (process.env.NODE_ENV !== 'development') return null;

	return (
		<Accordion type="single" collapsible>
			<AccordionItem value="config">
				<AccordionTrigger>Config Preview</AccordionTrigger>
				<AccordionContent>
					<pre className="mb-96 max-h-screen overflow-y-scroll">{json}</pre>
				</AccordionContent>
			</AccordionItem>
		</Accordion>
	);
}
