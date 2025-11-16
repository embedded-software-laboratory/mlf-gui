import { ErrorPage } from '@/components/error-page';
import { ActivityIndicator } from '@/components/ui/activity-indicator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { H2 } from '@/components/ui/h2';
import { Link } from '@/components/ui/link';
import { useEventSource } from '@/lib/useEventSource';
import { cn } from '@/lib/utils';
import { createFileRoute } from '@tanstack/react-router';
import type { ProcessMessage } from 'backend/src/api/http';
import { BrainCircuit, Database, Hourglass } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { TrainingProgress, getDataset, showPhase } from '.';
import { trpc } from '@/trpc';
import type { TrainingPhase } from 'core';
import { Skeleton } from '@/components/ui/skeleton';

const baseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

// Sent by the backend to indicate process phase
const sentinel = 'CQlQSEFTRTog';

function ProcessPage() {
	const { pid } = Route.useParams();
	// TODO: Be smarter about the whole endpoint handling
	const messages = useEventSource<ProcessMessage>(`${baseUrl}/process/${pid}`);
	const [processes, { refetch, isRefetching }] =
		trpc.process.processes.useSuspenseQuery();
	const process = processes.find(p => p.id === pid);

	useEffect(() => {
		if (!process && !isRefetching) refetch();
	}, [process, isRefetching, refetch]);

	const isDone =
		messages.find(m => m.kind === 'control' && m.message === 'stop') !==
		undefined;

	const [phase, setPhase] = useState<TrainingPhase | 'done'>('loading_data');
	useEffect(() => {
		let newPhase: TrainingPhase | undefined = undefined;
		for (const message of messages) {
			if (message.message.startsWith(sentinel)) {
				newPhase = message.message.slice(sentinel.length) as TrainingPhase;
			}
		}

		if (newPhase) {
			setPhase(newPhase);
		}
	}, [messages]);

	const navigate = Route.useNavigate();
	useEffect(() => {
		if (process && process.state !== 'running')
			navigate({ to: '/processes/$pid', params: { pid } });
	}, [process, pid, navigate]);

	useEffect(() => {
		if (isDone) setPhase('done');
	}, [isDone]);

	return (
		<div className="h-full flex flex-col overflow-y-hidden">
			<H2 className="flex items-center gap-2">
				Training Model {pid}
				<ActivityIndicator
					size="large"
					className={cn('pl-2 transition-opacity', isDone && 'opacity-0')}
				/>
			</H2>
			<div className="flex flex-col-reverse lg:flex-row h-[calc(100%-12rem)] gap-4 mt-4">
				{!process && (
					<>
						<Skeleton className="h-96 lg:h-48 lg:w-[48rem] flex-grow" />
						<Skeleton className="h-96 lg:h-48 lg:w-[28rem]" />
					</>
				)}
				{process && process.state === 'running' && (
					<>
						<Stdout messages={messages} />
						<ModelInfo
							id={pid}
							type={process.model_type}
							dataset={process.dataset_path}
							started_at={process.started_at}
							messages={messages}
							phase={phase}
						/>
					</>
				)}
			</div>
		</div>
	);
}

function Stdout({ messages }: { messages: ProcessMessage[] }) {
	const containerRef = useRef<HTMLDivElement>(null);
	// biome-ignore lint/correctness/useExhaustiveDependencies: should run every time messages change
	useEffect(() => {
		containerRef.current?.scrollIntoView({ behavior: 'smooth' });
	}, [messages]);

	return (
		<Card className="lg:w-[48rem] text-nowrap h-full overflow-x-scroll flex-grow bg-muted">
			<CardContent className="font-mono pt-3">
				{messages.map((m, i) => {
					if (m.kind === 'control') return null;

					if (m.message.startsWith(sentinel)) {
						const phase = m.message.slice(sentinel.length);
						return (
							<p className="-mx-6 mt-4 border-muted-foreground ">
								<em className="ml-6">Phase: {showPhase(phase)}</em>
							</p>
						);
					}

					return (
						<p
							// biome-ignore lint/suspicious/noArrayIndexKey: sorting is stable
							key={i}
							className={cn(
								'text-muted-foreground',
								m.channel === 'stderr' && 'font-medium italic text-red-600',
							)}>
							{m.message}
						</p>
					);
				})}
				<div ref={containerRef} />
			</CardContent>
		</Card>
	);
}

function formatTimeAgo(since: Date, now = new Date()): string {
	const diffMs = Math.abs(now.getTime() - since.getTime());
	const diffSeconds = Math.round(diffMs / 1000); // milliseconds to seconds
	const diffMinutes = Math.round(diffMs / 60000); // milliseconds to minutes
	const diffHours = Math.round(diffMs / 3600000); // milliseconds to hours

	const diffMinutesWithoutHours = diffMinutes - diffHours * 60;

	if (diffSeconds < 60) {
		return diffSeconds === 1 ? '1 second' : `${diffSeconds} seconds`;
	}
	if (diffMinutes < 60) {
		return diffMinutes === 1 ? '1 minute' : `${diffMinutes} minutes`;
	}

	if (diffMinutesWithoutHours === 0)
		return diffHours === 1 ? '1 hour' : `${diffHours} hours`;
	if (diffMinutesWithoutHours === 1)
		return diffHours === 1
			? '1 hour, 1 minute'
			: `${diffHours} hours, 1 minute`;
	return diffHours === 1
		? `1 hour, ${diffMinutesWithoutHours} minutes`
		: `${diffHours} hours, ${diffMinutesWithoutHours} minutes`;
}
function PassedTime({
	since,
	until,
}: { since: Date | string | undefined; until: Date | null | undefined }) {
	const [_, forceUpdate] = useState(0);

	useEffect(() => {
		const interval = setInterval(() => {
			forceUpdate(n => n + 1);
		}, 500);

		return () => clearInterval(interval);
	}, []);

	if (!since) return 'unknown time';
	const sinceDate = typeof since === 'string' ? new Date(since) : since;
	return formatTimeAgo(sinceDate, until ?? undefined);
}

function ModelInfo({
	id,
	messages,
	type,
	dataset,
	phase,
	started_at,
}: {
	id: string;
	type: string;
	dataset: string | null;
	messages: ProcessMessage[];
	started_at: string;
	phase: TrainingPhase | 'done';
}) {
	const isDone =
		messages.find(m => m.kind === 'control' && m.message === 'stop') !==
		undefined;
	const [finishedAt, setFinishedAt] = useState<Date | null>(null);
	useEffect(() => {
		if (isDone) setFinishedAt(new Date());
	}, [isDone]);

	return (
		<div className="lg:max-w-lg">
			<Card>
				<CardHeader>
					<CardTitle>Model {id}</CardTitle>
				</CardHeader>
				<CardContent className="space-y-6">
					<TrainingProgress currentPhase={phase} />
					<div className="grid grid-cols-3 gap-8 justify-items-center text-sm">
						<div className="flex gap-2 items-center">
							<BrainCircuit className="text-muted-foreground size-5" />
							<span>{showPhase(type)}</span>
						</div>
						<div className="flex gap-2 items-center">
							<Hourglass className="text-muted-foreground size-5" />
							<span>
								{!finishedAt && 'Running for '}
								{finishedAt && 'Ran for '}
								<PassedTime since={started_at} until={finishedAt} />
							</span>
						</div>
						<div className="flex gap-2 items-center">
							<Database className="text-muted-foreground size-5" />
							<span>{getDataset(dataset)?.display_name ?? 'Unknown'}</span>
						</div>
					</div>
					<Link
						to="/processes/$pid/results"
						params={{ pid: id }}
						variant="default"
						disabled={!isDone}
						className={cn(
							'w-full',
							!isDone && 'opacity-50 pointer-events-none',
						)}>
						View Results &rarr;
					</Link>
				</CardContent>
			</Card>
		</div>
	);
}

export const Route = createFileRoute('/processes/$pid/live')({
	component: () => <ProcessPage />,
	errorComponent: ErrorPage,
});
