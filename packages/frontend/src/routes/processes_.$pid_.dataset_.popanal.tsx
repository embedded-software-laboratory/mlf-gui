import { useComputedTheme } from '@/components/theme-provider';
import { H3 } from '@/components/ui/h3';
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectLabel,
	SelectTrigger,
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
import { usePersistentState } from '@/lib/usePersistentState';
import { usePersistenQueryState } from '@/lib/useQueryState';
import { cn } from '@/lib/utils';
import { darkTheme } from '@/lib/vegaTheme';
import { trpc } from '@/trpc';
import { createFileRoute } from '@tanstack/react-router';
import type { Dataset } from 'backend/src/schema';
import { assign } from 'radash';
import { Suspense, useEffect, useState } from 'react';
import { VegaLite } from 'react-vega';
import { Handler } from 'vega-tooltip';
import {
	type StatKeys,
	displayNames,
} from './processes_.$pid_.dataset_.$field_.$datasets';
import { Slider } from '@/components/ui/slider';

function PopulationAnalysis() {
	const { pid } = Route.useParams();

	const { data: metaData } = trpc.results.datasetMeta.useQuery({ id: pid });
	const [field, setField] = usePersistenQueryState('popanal_field', 'af');

	return (
		<div>
			<div className="space-between -mt-4 flex items-end border-b pb-2">
				<H3 as="h1">Population Analysis</H3>
				<div className="grow" />
				<div>
					<Label>Visualized Field</Label>
					<div className="flex items-center gap-2 w-[180px]">
						{metaData?.fieldsByCategory && (
							<Select value={field} onValueChange={setField}>
								<SelectTrigger className="w-full">
									{metaData.fields.find(f => f.id === field)?.name}
								</SelectTrigger>
								<SelectContent>
									{Object.values(metaData.fieldsByCategory).map(
										({ category, fields }) => (
											<SelectGroup key={category?.id ?? 'uncategorized'}>
												<SelectLabel key={category?.id ?? 'meta'}>
													{category?.name ?? 'Metadata'}
												</SelectLabel>
												{fields
													.sort((a, b) => a.name.localeCompare(b.name))
													.map(f => (
														<SelectItem key={f.id} value={f.id}>
															{f.name}
														</SelectItem>
													))}
											</SelectGroup>
										),
									)}
								</SelectContent>
							</Select>
						)}
						{!metaData && <Skeleton className="w-full h-10" />}
					</div>
				</div>
			</div>
			<div className="pt-4 pb-12">
				<Suspense fallback={<Skeleton className="h-2/3 min-h-64 w-full" />}>
					<Plots pid={pid} field={field} datasets={['preprocessed']} />
				</Suspense>
			</div>
			<Suspense>
				<Stats pid={pid} field={field} datasets={['preprocessed']} />
			</Suspense>
		</div>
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
	const [boxplot] = trpc.results.populationAnalysis.useSuspenseQuery({
		id: pid,
		field,
		datasets,
		kind: 'boxplot',
	});
	const [histogram] = trpc.results.populationAnalysis.useSuspenseQuery({
		id: pid,
		field,
		datasets,
		kind: 'histogram',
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

	// Update range when the bounds change
	// This generally happens when the visualized field changes
	useEffect(() => {
		setRange([rangeLower, rangeUpper]);
	}, [rangeLower, rangeUpper]);

	const vegaTheme = theme === 'dark' ? darkTheme : {};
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

type DatasetType = 'ards' | 'non_ards' | 'all';
const datasetDisplayNames: Record<DatasetType, string> = {
	ards: 'ARDS',
	non_ards: 'Non-ARDS',
	all: 'All',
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
	const [stats] = trpc.results.populationStats.useSuspenseQuery({
		id: pid,
		field,
		dataset: datasets[0],
	});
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
											className="text-right"
											key={key}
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
							{datasetDisplayNames[dataset as DatasetType]}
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

export const Route = createFileRoute('/processes/$pid/dataset/popanal')({
	component: PopulationAnalysis,
});
