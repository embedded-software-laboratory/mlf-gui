/**
 * A category used to group related variables.
 *
 * - `id`: stable identifier used in code and lookups.
 * - `name`: human-friendly label shown in UIs.
 */
export type VariableCategory = {
	id: string;
	name: string;
};

/**
 * Metadata describing a variable available in the system.
 *
 * - `id`: canonical machine-readable identifier for the variable.
 * - `name`: human-readable display name.
 * - `semanticType`: the type of data values represent (useful for visual encoding
 *   and statistical treatment).
 * - `analyticType`: whether the variable is a `dimension` (categorical or grouping)
 *   or a `measure` (typically an outcome or dependent variable).
 * - `category`: optional grouping metadata (see `VariableCategory`).
 */
export type VariableInformation = {
	id: string;
	name: string;
	semanticType: 'quantitative' | 'nominal' | 'ordinal' | 'interval' | 'ratio';
	analyticType: 'dimension' | 'measure';
	category?: VariableCategory;
};

export function tryGetVariable(id: string): VariableInformation | undefined {
	try {
		return getVariable(id);
	} catch {
		console.warn(`Variable '${id}' not found`);
		return undefined;
	}
}
/**
 * Safe lookup for a variable by `id`.
 *
 * Returns the `VariableInformation` when found, otherwise `undefined`.
 * This wrapper prevents throwing and logs a warning on missing variables.
 */
export function getVariable(id: string): VariableInformation {
	const variable = variables.find(v => v.id === id);
	if (!variable) {
		throw new Error(`Variable '${id}' not found`);
	}
	return variable;
}
/**
 * Get a variable by `id`.
 *
 * Throws an Error if the variable does not exist. Use `tryGetVariable` if
 * you prefer a non-throwing lookup.
 *
 * @param id - the canonical variable identifier
 * @returns the `VariableInformation` for the given id
 * @throws {Error} when no variable with the given id exists
 */
export function listVariables(): VariableInformation[] {
	return variables;
}
/**
 * Return the full list of known variables.
 * The returned array is the canonical in-memory dataset used by the backend
 * (it is not a defensive clone — callers should not mutate it).
 */
export function getVariableCategory(id: string): VariableCategory {
	const category = categories.find(c => c.id === id);
	if (!category) {
		throw new Error(`Category '${id}' not found`);
	}
	return category;
}
/**
 * Lookup a variable category by `id`.
 *
 * Throws if no matching category is found.
 *
 * @param id - the category identifier
 * @returns the `VariableCategory` matching the id
 * @throws {Error} when no category with the given id exists
 */
export function listVariableCategories(): VariableCategory[] {
	return categories;
}
/**
 * Return the full list of variable categories.
 * As with `listVariables`, this returns the internal array reference.
 */

// Canonical list of categories used to group and label variables.
// Categories are referenced by variables below (via `getVariableCategory`).
const categories: VariableCategory[] = [
	{ id: 'demographics', name: 'Demographics' },
	{ id: 'vital-signs', name: 'Vital Signs' },
	{ id: 'lab-results', name: 'Lab Results' },
	{ id: 'diagnoses', name: 'Diagnoses' },
	{ id: 'treatments', name: 'Treatments' },
	{ id: 'outcomes', name: 'Outcomes' },
];

// Canonical list of variables exposed by the backend API.
// Each entry contains metadata used by frontends for display, visualization
// decisions, and analytic behavior.
const variables: VariableInformation[] = [
	{
		id: 'time',
		name: 'Time',
		semanticType: 'quantitative',
		analyticType: 'dimension',
	},
	{
		id: 'patient_id',
		name: 'Patient ID',
		semanticType: 'nominal',
		analyticType: 'dimension',
	},
	{
		id: 'xray',
		name: 'X-Ray',
		semanticType: 'nominal',
		analyticType: 'dimension',
		category: getVariableCategory('diagnoses'),
	},
	{
		id: 'ards',
		name: 'ARDS',
		semanticType: 'nominal',
		analyticType: 'measure',
		category: getVariableCategory('diagnoses'),
	},
	{
		id: 'compliance',
		name: 'Compliance',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('vital-signs'),
	},
	{
		id: 'af',
		name: 'RF',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('vital-signs'),
	},
	{
		id: 'be',
		name: 'BE',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'albumin',
		name: 'Albumin',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'bilirubin',
		name: 'Bilirubin',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'bnp',
		name: 'BNP',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'ck',
		name: 'CK',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'ck-mb',
		name: 'CK-MB',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'crp',
		name: 'CRP',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'hemoglobin',
		name: 'Hemoglobin',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'hf',
		name: 'HF',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('vital-signs'),
	},
	{
		id: 'core-temp',
		name: 'Core Temperature',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('vital-signs'),
	},
	{
		id: 'creatinine',
		name: 'Creatinine',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'p-ei',
		name: 'P-EI',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('vital-signs'),
	},
	{
		id: 'paco2',
		name: 'PaCO2',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'pao2',
		name: 'PaO2',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'peep',
		name: 'PEEP',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('vital-signs'),
	},
	{
		id: 'ph-art',
		name: 'Art. pH',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'spo2',
		name: 'SpO2',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'thrombocytes',
		name: 'Thrombocytes',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'troponin',
		name: 'Troponin',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'bicarbonate',
		name: 'Bicarbonate',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'lactate',
		name: 'Lactate',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'leukocytes',
		name: 'Leukocytes',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'liquid-balance',
		name: 'Liquid Balance',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('vital-signs'),
	},
	{
		id: 'delta-p',
		name: 'Delta P',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('vital-signs'),
	},
	{
		id: 'got',
		name: 'AST/GOT',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'gpt',
		name: 'ALT/GPT',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'urea',
		name: 'Urea',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'heart-failure',
		name: 'Heartfailure',
		semanticType: 'nominal',
		analyticType: 'measure',
		category: getVariableCategory('diagnoses'),
	},
	{
		id: 'horovitz',
		name: 'Horovitz',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('vital-signs'),
	},
	{
		id: 'hypervolemia',
		name: 'Hypervolemia',
		semanticType: 'nominal',
		analyticType: 'dimension',
		category: getVariableCategory('diagnoses'),
	},
	{
		id: 'tidal-vol-per-kg',
		name: 'Tidal Volume per KG',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('vital-signs'),
	},
	{
		id: 'pulmonary-edema',
		name: 'Pulmonary Edema',
		semanticType: 'nominal',
		analyticType: 'measure',
		category: getVariableCategory('diagnoses'),
	},
	{
		id: 'lymphocytes',
		name: 'Lymphocytes',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'mech-vent',
		name: 'Mech Vent',
		semanticType: 'nominal',
		analyticType: 'measure',
		category: getVariableCategory('treatments'),
	},
	{
		id: 'nt-per-bnp',
		name: 'NT per BNP',
		semanticType: 'quantitative',
		analyticType: 'dimension',
		category: getVariableCategory('lab-results'),
	},
	{
		id: 'pneumonia',
		name: 'Pneumonia',
		semanticType: 'nominal',
		analyticType: 'measure',
		category: getVariableCategory('diagnoses'),
	},
	{
		id: 'sepsis',
		name: 'Sepsis',
		semanticType: 'nominal',
		analyticType: 'measure',
		category: getVariableCategory('diagnoses'),
	},
	{
		id: 'chest-injury',
		name: 'Chest Injury',
		semanticType: 'nominal',
		analyticType: 'measure',
		category: getVariableCategory('diagnoses'),
	},
];
