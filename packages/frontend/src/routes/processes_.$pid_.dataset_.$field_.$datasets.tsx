import { ErrorPage } from '@/components/error-page';
import { useComputedTheme } from '@/components/theme-provider';
import { Button } from '@/components/ui/button';
import { H3 } from '@/components/ui/h3';
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { darkTheme, baseTheme } from '@/lib/vegaTheme';
import { trpc } from '@/trpc';
import { createFileRoute } from '@tanstack/react-router';
import { getVariable } from 'backend/src/api/trpc/variables';
import { XIcon, Columns2 } from 'lucide-react';
import { Suspense, useState } from 'react';
import { VegaLite } from 'react-vega';
import { Handler } from 'vega-tooltip';
import { assign } from 'radash';
import { useCommandActions } from '@/components/command-menu';
import { type Dataset, datasetValues, datasetNames } from 'backend/src/schema';
import type { descriptiveStats } from 'backend/src/api/trpc/results';
import { usePersistentState } from '@/lib/usePersistentState';
import { Slider } from '@/components/ui/slider';

function DatasetSelect({
	datasets,
	index,
	onChange,
}: {
	datasets: Dataset[];
	index: number;
	onChange: (val: Dataset[]) => void;
}) {
	return (
		<Select
			value={datasets[index]}
			onValueChange={val =>
				onChange([
					...datasets.slice(0, index),
					val,
					...datasets.slice(index + 1),
				] as Dataset[])
			}>
			<SelectTrigger className="w-[180px]">
				<SelectValue>{datasetNames[datasets[index]]}</SelectValue>
			</SelectTrigger>
			<SelectContent>
				{Object.entries(datasetNames).map(([key, value]) => (
					<SelectItem
						key={key}
						value={key}
						disabled={datasets.includes(key as Dataset)}>
						{value}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}

function ProcessDatasetFieldStatsPage() {
	const { pid, field, datasets: datasets_str } = Route.useParams();
	const datasets = datasets_str.split(',') as Dataset[];

	const navigate = Route.useNavigate();
	function setDataset(val: Dataset[]) {
		navigate({
			to: '/processes/$pid/dataset/$field/$datasets',
			params: { pid, field, datasets: val.join(',') },
		});
	}

	useCommandActions(
		[
			{
				id: 'set_primary_dataset',
				heading: 'Dataset',
				title: 'Set Primary Dataset...',
				selectPage: 'set_prim_dataset',
			},
			...datasetValues.map(dataset => ({
				id: `set_primary_dataset_${dataset}`,
				page: 'set_prim_dataset',
				title: datasetNames[dataset],
				action: () => setDataset([dataset, ...datasets.slice(1)]),
			})),
			{
				id: 'set_secondary_dataset',
				heading: 'Dataset',
				title: 'Set Secondary Dataset...',
				selectPage: 'set_sec_dataset',
			},
			...datasetValues.map(dataset => ({
				id: `set_secondary_dataset_${dataset}`,
				page: 'set_sec_dataset',
				title: datasetNames[dataset],
				action: () => setDataset([datasets[0], dataset, ...datasets.slice(2)]),
			})),
			{
				id: 'remove_secondary_dataset',
				page: 'set_sec_dataset',
				title: <em className="text-muted-foreground">None</em>,
				action: () => setDataset([datasets[0]]),
			},
		],
		[...datasets],
	);

	return (
		<div className="h-full">
			<div className="space-between -mt-4 flex items-end border-b pb-2">
				<H3 as="h1" className="pb-1">
					{getVariable(field).name}
				</H3>
				<div className="grow" />
				<div>
					<Label>Dataset</Label>
					<div className="flex items-center gap-2">
						<DatasetSelect
							datasets={datasets}
							index={0}
							onChange={setDataset}
						/>
						{datasets.length > 1 && (
							<>
								<p className="text-sm text-gray-500">compared to</p>
								<div className="flex">
									<DatasetSelect
										datasets={datasets}
										index={1}
										onChange={setDataset}
									/>
									<Button
										onClick={() => setDataset(datasets.slice(0, 1))}
										variant="ghost"
										className="-px-4"
										hint="Stop comparison">
										<XIcon />
									</Button>
								</div>
							</>
						)}
						{datasets.length === 1 && (
							<Button
								onClick={() => setDataset([datasets[0], 'test'])}
								variant="ghost"
								hint="Compare datasets">
								<Columns2 />
							</Button>
						)}
					</div>
				</div>
			</div>
			<div className="pt-4 pb-12">
				<Suspense fallback={<Skeleton className="h-2/3 min-h-64 w-full" />}>
					<Plots pid={pid} field={field} datasets={datasets} />
				</Suspense>
			</div>
			<Suspense>
				<Stats pid={pid} field={field} datasets={datasets} />
			</Suspense>
		</div>
	);
}

export type StatKeys = (typeof descriptiveStats)[number];
export const displayNames: Record<StatKeys, string> = {
	mean: 'Mean',
	median: 'Median',
	std: 'Standard Deviation',
	count_relative: 'Relative Count',
	count_absolute: 'Absolute Count',
	min: 'Minimum',
	max: 'Maximum',
	iqr: 'Interquartile Range',
};

function Stats({
	pid,
	field,
	datasets,
}: {
	pid: string;
	field: string;
	datasets: Dataset[];
}) {
	const [stats] = trpc.results.stats.useSuspenseQuery({ id: pid, field });
	const [keys, setKeys] = usePersistentState<StatKeys[]>('descriptive_stats', [
		'mean',
		'std',
		'count_relative',
		'count_absolute',
	]);

	return (
		<Table>
			<TableHeader>
				<TableRow>
					<TableHead />
					{keys.map((key, i) => (
						<TableHead key={key}>
							<Select
								onValueChange={val =>
									setKeys(keys => {
										keys[i] = val as StatKeys;
										return [...keys];
									})
								}>
								<SelectTrigger headless>{displayNames[key]}</SelectTrigger>
								<SelectContent>
									{Object.entries(displayNames).map(([key, value]) => (
										<SelectItem
											key={key}
											className="text-right"
											value={key as StatKeys}
											disabled={keys.includes(key as StatKeys)}>
											{value}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</TableHead>
					))}
				</TableRow>
			</TableHeader>
			<TableBody>
				{Object.entries(stats).map(([dataset, values]) => (
					<TableRow
						key={dataset}
						className={cn(
							datasets.includes(dataset as Dataset) && 'bg-secondary',
						)}>
						<TableCell
							className={cn(
								'text-muted-foreground',
								datasets.includes(dataset as Dataset) &&
									'text-secondary-foreground font-bold',
							)}>
							{datasetNames[dataset as Dataset]}
						</TableCell>
						{keys.map(key => (
							<TableCell key={key} className="text-right">
								{values[key]?.toFixed(key === 'count_absolute' ? 0 : 2)}
								{key === 'count_relative' && '%'}
							</TableCell>
						))}
					</TableRow>
				))}
			</TableBody>
		</Table>
	);
}

function Plots({
	pid,
	field,
	datasets,
}: {
	pid: string;
	field: string;
	datasets: Dataset[];
}) {
	const theme = useComputedTheme();
	const [boxplot] = trpc.results.plot.useSuspenseQuery({
		id: pid,
		field,
		datasets,
		kind: 'boxplot',
		title: `${getVariable(field).name} distribution`,
	});
	const [histogram] = trpc.results.plot.useSuspenseQuery({
		id: pid,
		field,
		datasets,
		kind: 'histogram',
		title: `${getVariable(field).name} distribution`,
	});

	type Dataset = { bin_start: number; bin_end: number };
	const dataset = Object.values(histogram.datasets)[0] as Dataset;

	const binWidth = dataset.bin_end - dataset.bin_start;
	const rangeUpper = Math.max(
		...(Object.values(histogram.datasets) as Dataset[]).map(s => s.bin_end),
	);
	const rangeLower = Math.min(
		...(Object.values(histogram.datasets) as Dataset[]).map(s => s.bin_start),
	);
	const [range, setRange] = useState<[number, number]>([
		rangeLower,
		rangeUpper,
	]);

	const dynamicTheme = theme === 'dark' ? darkTheme : {};
	const vegaTheme = assign(baseTheme, dynamicTheme);
	const boxplotThemed = assign(boxplot, { config: vegaTheme });
	const histogramThemed = assign(histogram, { config: vegaTheme });

	const transform = [
		{
			filter: `datum.bin_start >= ${range[0]} && datum.bin_end <= ${range[1]}`,
		},
	];

	return (
		<div className="grid gap-x-6 md:grid-cols-2">
			<VegaLite
				tooltip={new Handler().call}
				spec={boxplotThemed}
				width={'container' as unknown as number} // VegaLite typing is wrong, "container" is a valid value
				className="[&_details]:hidden -pr-4"
			/>
			<VegaLite
				width={'container' as unknown as number} // VegaLite typing is wrong, "container" is a valid value
				spec={{
					...histogramThemed,
					layer: (histogramThemed.layer as object[]).map(l => ({
						...l,
						transform,
					})),
				}}
				className="[&_details]:hidden"
			/>
			<div />
			<div className="space-y-2">
				<Label>Histogram bin range</Label>
				<Slider
					value={range}
					onValueChange={r => setRange(r as [number, number])}
					showThumbLabels
					minStepsBetweenThumbs={binWidth}
					min={rangeLower}
					max={rangeUpper}
				/>
			</div>
		</div>
	);
}

export const Route = createFileRoute(
	'/processes/$pid/dataset/$field/$datasets',
)({
	component: () => <ProcessDatasetFieldStatsPage />,
	errorComponent: ErrorPage,
});
