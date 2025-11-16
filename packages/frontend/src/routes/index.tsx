import { ErrorPage } from '@/components/error-page';
import { Badge } from '@/components/ui/badge';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { trpc } from '@/trpc';
import { Link, createFileRoute } from '@tanstack/react-router';
import {
	type ModelType,
	type ProcessStatus,
	type TrainingPhase,
	trainingPhases,
	availableDatasets,
} from 'core';
import { Link as AppLink } from '@/components/ui/link';
import { type ReactNode, useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import {
	ChevronDown,
	ChevronsUpDown,
	Database,
	FileSpreadsheet,
	MoreHorizontal,
} from 'lucide-react';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import {
	type ColumnDef,
	type ColumnFiltersState,
	type SortingState,
	type VisibilityState,
	flexRender,
	getCoreRowModel,
	getFilteredRowModel,
	getPaginationRowModel,
	getSortedRowModel,
	useReactTable,
} from '@tanstack/react-table';
import { ActivityIndicator } from '@/components/ui/activity-indicator';

type Icon = typeof Database;

const modelNames: Record<ModelType, string> = {
	random_forest: 'Random Forest',
	support_vector_machine: 'Support Vector Machine',
	recurrent_neural_network: 'Recurrent Neural Network',
	bayesian_network: 'Bayesian Network',
};

export function getDataset(path: string | null) {
	if (!path) return null;

	const name = path.split('/').pop();
	const dataset = availableDatasets.find(d => d.file_name === name);

	return dataset;
}

function EmptyState({
	icon,
	title,
	children,
}: { icon: Icon; title: ReactNode; children: ReactNode }) {
	const Icon = icon;

	return (
		<div className="flex flex-col h-full items-center justify-center text-center">
			<Icon className="h-10 w-10 text-muted-foreground mb-4" />
			<p className="text-lg font-medium mb-2">{title}</p>
			<p className="text-sm text-muted-foreground mb-4">{children}</p>
		</div>
	);
}

function IndexPage() {
	const [processes, { refetch }] = trpc.process.processes.useSuspenseQuery();

	useEffect(() => {
		const timer = setInterval(refetch, 2000);
		return () => clearInterval(timer);
	}, [refetch]);

	const recentModels = processes
		.filter(p => p.state === 'succeeded' && p.last_updated !== null)
		.sort(
			(a, b) =>
				Date.parse(b.last_updated ?? '') - Date.parse(a.last_updated ?? ''),
		)
		.slice(0, 5) as unknown as (ProcessStatus & { state: 'succeeded' })[];
	const trainingModels = processes.filter(
		p => p.state === 'running',
	) as unknown as (ProcessStatus & { state: 'running' })[];

	return (
		<div className="grid gap-4 grid-cols-2 lg:grid-cols-7">
			<Card className="col-span-2 lg:col-span-4 flex flex-col">
				<CardHeader>
					<CardTitle>Recent Models</CardTitle>
					<CardDescription>
						The most recently successfully trained models
					</CardDescription>
				</CardHeader>
				<CardContent className="h-full">
					{recentModels.length === 0 && (
						<EmptyState title="No models trained yet" icon={Database}>
							Train a new model to see it here.
						</EmptyState>
					)}
					<div>
						{recentModels.map(process => (
							<Link
								key={process.id}
								to="/processes/$pid"
								params={{ pid: process.id }}
								className="flex items-center py-4 -mx-6 px-6 transition-colors hover:bg-muted">
								<div className="ml-4 space-y-1">
									<p className="text-sm font-medium leading-none">
										{process.id}
									</p>
									<p className="text-sm text-muted-foreground">
										{modelNames[process.model_type]} | Dataset:{' '}
										{getDataset(process.dataset_path)?.display_name ?? 'N/A'}
									</p>
								</div>
								<div className="ml-auto font-medium">
									F1 score: {process.f1.toFixed(1)}
								</div>
							</Link>
						))}
					</div>
				</CardContent>
			</Card>
			<Card className="col-span-2 lg:col-span-3 flex flex-col">
				<CardHeader>
					<CardTitle>Models in Training</CardTitle>
					<CardDescription>
						Current progress of active model training
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col justify-between flex-grow">
					{trainingModels.length === 0 && (
						<EmptyState
							title="No active training sessions"
							icon={FileSpreadsheet}>
							Start training your first ARDS detection model to see results
							here.
						</EmptyState>
					)}
					<div>
						{trainingModels.map(process => (
							<Link
								key={process.id}
								className="block space-y-2 py-4 -mx-6 px-6 transition-colors hover:bg-muted"
								to="/processes/$pid/live"
								params={{ pid: process.id }}>
								<div className="flex items-center justify-between">
									<div className="space-y-1">
										<p className="text-sm font-medium leading-none">
											<ActivityIndicator />
											{process.id}
										</p>
										<p className="text-sm text-muted-foreground">
											{modelNames[process.model_type]} | Dataset:{' '}
											{getDataset(process.dataset_path)?.display_name ?? 'N/A'}
										</p>
									</div>
									<Badge variant="outline">{showPhase(process.phase)}</Badge>
								</div>
								<TrainingProgress currentPhase={process.phase} />
							</Link>
						))}
					</div>
					<AppLink variant="default" className="mt-2 w-full" to="/train">
						Train a new model &rarr;
					</AppLink>
				</CardContent>
			</Card>
			<div className="col-span-2 lg:col-span-7">
				<FullProcessView />
			</div>
		</div>
	);
}

export const showPhase = (name?: string) =>
	name
		?.split('_')
		.map(w => w[0].toUpperCase() + w.slice(1))
		.join(' ') ?? 'N/A';
export const TrainingProgress = ({
	currentPhase,
	compact = false,
}: { currentPhase?: TrainingPhase | 'done'; compact?: boolean }) => {
	if (!currentPhase)
		return <div className="text-muted-foreground text-center">N/A</div>;

	const { progress, currentPhaseIndex } = (() => {
		if (currentPhase === 'done')
			return { progress: 100, currentPhaseIndex: trainingPhases.length };

		const currentPhaseIndex = trainingPhases.indexOf(currentPhase);
		const progress =
			((currentPhaseIndex + 1) / trainingPhases.length - 0.08) * 100;
		return { progress, currentPhaseIndex };
	})();

	// TODO: Add tooltip with current phase in compact mode
	return (
		<div className="w-full space-y-2">
			<Progress value={progress} className="w-full" />
			<div className="flex text-xs text-muted-foreground">
				{trainingPhases.map((phase, index) => (
					<div
						key={phase}
						className={cn(
							'flex-grow text-center px-1 break-words',
							index <= currentPhaseIndex && 'font-medium text-primary',
						)}>
						{!compact && showPhase(phase)}
						{compact && phase[0].toUpperCase()}
					</div>
				))}
			</div>
		</div>
	);
};

function FullProcessView() {
	const [processes] = trpc.process.processes.useSuspenseQuery();

	const [sorting, setSorting] = useState<SortingState>([]);
	const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
	const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
	const [rowSelection, setRowSelection] = useState({});
	const table = useReactTable({
		data: processes,
		columns: columns as ProcessStatus[],
		onSortingChange: setSorting,
		onColumnFiltersChange: setColumnFilters,
		getCoreRowModel: getCoreRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		getSortedRowModel: getSortedRowModel(),
		getFilteredRowModel: getFilteredRowModel(),
		onColumnVisibilityChange: setColumnVisibility,
		onRowSelectionChange: setRowSelection,
		state: {
			sorting,
			columnFilters,
			columnVisibility,
			rowSelection,
		},
		autoResetAll: false,
	});

	if (processes.length === 0) return null;

	return (
		<Card>
			<CardHeader>
				<CardTitle>All ML-Framework Models</CardTitle>
				<CardDescription>
					Comprehensive list of all trained and in-training models
				</CardDescription>
			</CardHeader>
			<CardContent>
				<div className="flex items-center py-4">
					<Input
						placeholder="Filter models..."
						value={(table.getColumn('id')?.getFilterValue() as string) ?? ''}
						onChange={event =>
							table.getColumn('id')?.setFilterValue(event.target.value)
						}
						className="mr-4"
					/>
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button variant="outline" className="ml-auto">
								Columns <ChevronDown className="ml-2 h-4 w-4" />
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end">
							{table
								.getAllColumns()
								.filter(column => column.getCanHide())
								.map(column => {
									return (
										<DropdownMenuCheckboxItem
											key={column.id}
											className="capitalize"
											checked={column.getIsVisible()}
											onCheckedChange={value =>
												column.toggleVisibility(!!value)
											}>
											{column.id}
										</DropdownMenuCheckboxItem>
									);
								})}
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
				<div className="rounded-md border">
					<Table>
						<TableHeader>
							{table.getHeaderGroups().map(headerGroup => (
								<TableRow key={headerGroup.id}>
									{headerGroup.headers.map(header => {
										return (
											<TableHead key={header.id}>
												{header.isPlaceholder
													? null
													: flexRender(
															header.column.columnDef.header,
															header.getContext(),
														)}
											</TableHead>
										);
									})}
								</TableRow>
							))}
						</TableHeader>
						<TableBody>
							{table.getRowModel().rows?.length ? (
								table.getRowModel().rows.map(row => (
									<TableRow
										key={row.id}
										data-state={row.getIsSelected() && 'selected'}>
										{row.getVisibleCells().map(cell => (
											<TableCell key={cell.id}>
												{flexRender(
													cell.column.columnDef.cell,
													cell.getContext(),
												)}
											</TableCell>
										))}
									</TableRow>
								))
							) : (
								<TableRow>
									<TableCell
										colSpan={columns.length}
										className="h-24 text-center">
										No results.
									</TableCell>
								</TableRow>
							)}
						</TableBody>
					</Table>
				</div>
				<div className="flex items-center justify-end space-x-2 py-4">
					<div className="flex-1 text-sm text-muted-foreground">
						{table.getFilteredSelectedRowModel().rows.length} of{' '}
						{table.getFilteredRowModel().rows.length} row(s) selected.
					</div>
					<div className="space-x-2">
						<Button
							variant="outline"
							size="sm"
							onClick={() => table.previousPage()}
							disabled={!table.getCanPreviousPage()}>
							Previous
						</Button>
						<Button
							variant="outline"
							size="sm"
							onClick={() => table.nextPage()}
							disabled={!table.getCanNextPage()}>
							Next
						</Button>
					</div>
				</div>
			</CardContent>
		</Card>
	);
}

const columns: ColumnDef<ProcessStatus>[] = [
	{
		accessorKey: 'id',
		header: 'ID',
		cell: ({ row }) => <div className="capitalize">{row.getValue('id')}</div>,
	},
	{
		accessorKey: 'model_type',
		header: 'Model Type',
		cell: ({ row }) => (
			<div className="capitalize">
				{row.getValue<string>('model_type').replace(/_/g, ' ')}
			</div>
		),
	},
	{
		accessorKey: 'dataset_path',

		header: 'Dataset',
		cell: ({ row }) => {
			const path = row.getValue('dataset_path') as string | null;
			if (!path) return <div className="text-muted-foreground">N/A</div>;

			const dataset = getDataset(path);

			if (!dataset)
				return (
					<div className="text-muted-foreground">
						Unkown: <code>{path.split('/').pop()}</code>
					</div>
				);
			return <div>{dataset.display_name}</div>;
		},
	},
	{
		accessorKey: 'state',
		header: 'Status',
		cell: ({ row }) => {
			const status = row.getValue('state') as string;
			return (
				<Badge
					variant={status === 'succeeded' ? 'default' : 'secondary'}
					className="capitalize">
					{status}
				</Badge>
			);
		},
	},
	{
		accessorKey: 'f1',
		header: ({ column }) => {
			return (
				<Button
					variant="ghost"
					onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
					F1 Score
					<ChevronsUpDown className="ml-2 h-4 w-4" />
				</Button>
			);
		},
		cell: ({ row }) => {
			const f1 = row.getValue('f1') as number | null;
			if (!f1) return <div className="text-muted-foreground">N/A</div>;
			return f1.toFixed(1);
		},
	},
	{
		accessorKey: 'phase',
		header: 'Current Phase',
		cell: ({ row }) => {
			const currentPhase = row.getValue('phase') as TrainingPhase | undefined;
			return currentPhase ? (
				<TrainingProgress currentPhase={currentPhase} compact />
			) : (
				'N/A'
			);
		},
	},
	{
		accessorKey: 'last_updated',
		header: 'Last Updated',
		// TODO: Show relatjve time
		cell: ({ row }) => (
			<div>
				{row.getValue('last_updated') ?? (
					<span className="text-muted-foreground">N/A</span>
				)}
			</div>
		),
	},
	{
		id: 'actions',
		enableHiding: false,
		cell: ({ row }) => {
			const model = row.original;
			const navigate = Route.useNavigate();

			return (
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button variant="ghost" className="h-8 w-8 p-0">
							<span className="sr-only">Open menu</span>
							<MoreHorizontal className="h-4 w-4" />
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end">
						<DropdownMenuLabel>Actions</DropdownMenuLabel>
						<DropdownMenuItem
							onClick={() =>
								navigate({ to: '/processes/$pid', params: { pid: model.id } })
							}>
							Open &rarr;
						</DropdownMenuItem>
						<DropdownMenuItem
							onClick={() =>
								navigator.clipboard.writeText(model.id.toString())
							}>
							Copy model ID
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			);
		},
	},
];

export const Route = createFileRoute('/')({
	component: () => <IndexPage />,
	errorComponent: ErrorPage,
});
