import { useCommandActions } from '@/components/command-menu';
import { ErrorPage } from '@/components/error-page';
import { Badge } from '@/components/ui/badge';
import { H2 } from '@/components/ui/h2';
import { Link } from '@/components/ui/link';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { trpc } from '@/trpc';
import { createFileRoute } from '@tanstack/react-router';
import type { ProcessStatus } from 'core';

type Status = ProcessStatus['state'];
function StatusBadge({ state }: { state: Status }) {
	if (state === 'running') return <Badge variant="outline">Running</Badge>;
	if (state === 'succeeded') return <Badge variant="success">Success</Badge>;
	if (state === 'failed') return <Badge variant="destructive">Failed</Badge>;
}

function ProcessListPage() {
	const [processes] = trpc.process.processes.useSuspenseQuery(undefined, {
		refetchInterval: 1000,
		refetchIntervalInBackground: true,
	});
	const navigate = Route.useNavigate();

	useCommandActions([
		{
			id: 'select_process',
			title: 'Go To Process...',
			selectPage: 'goto_process',
		},
	]);
	useCommandActions(
		processes
			.filter(p => ['running', 'succeeded'].includes(p.state))
			.map(p => ({
				id: `goto_process_${p.id}`,
				page: 'goto_process',
				title: (
					<div className="space-x-4">
						<StatusBadge state={p.state} /> {p.id}
					</div>
				),
				action: () => {
					if (p.state === 'running')
						navigate({ to: '/processes/$pid/live', params: { pid: p.id } });
					if (p.state === 'succeeded')
						navigate({ to: '/processes/$pid/results', params: { pid: p.id } });
				},
			})),
		processes.map(p => p.id),
	);

	return (
		<div>
			<H2>Processes</H2>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Process ID</TableHead>
						<TableHead>State</TableHead>
						<TableHead />
					</TableRow>
				</TableHeader>
				<TableBody>
					{processes.map(process => (
						<TableRow key={process.id}>
							<TableCell>{process.id}</TableCell>
							<TableCell>
								<StatusBadge state={process.state} />
							</TableCell>
							<TableCell>
								{process.state === 'running' && (
									<Link to={`/processes/${process.id}/live`}>Live</Link>
								)}
								{process.state === 'succeeded' && (
									<Link to={`/processes/${process.id}/results`}>Results</Link>
								)}
								{process.state === 'failed' && <Link to="/" className="w-0" />}{' '}
								{/* Keep the same height */}
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}

export const Route = createFileRoute('/processes')({
	component: () => <ProcessListPage />,
	errorComponent: ErrorPage,
});
