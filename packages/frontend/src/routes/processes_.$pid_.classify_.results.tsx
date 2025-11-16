import { H2 } from '@/components/ui/h2';
import { Link } from '@/components/ui/link';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { trpc } from '@/trpc';
import { createFileRoute } from '@tanstack/react-router';
import { BrainCircuit } from 'lucide-react';

function ResultPage() {
	const { pid } = Route.useParams();

	const [results] = trpc.classify.listClassificationResults.useSuspenseQuery({
		id: pid,
	});

	return (
		<div className="space-y-4">
			{results.length > 0 && <H2>Classified Patients</H2>}
			<Table>
				{/* Not using shadcn/ui here to prevent the styling from showing */}
				<thead>
					<td className="w-full" />
					<td />
				</thead>
				<TableBody>
					{results.length === 0 && (
						<div className="flex flex-col h-full items-center justify-center text-center">
							<BrainCircuit className="h-10 w-10 text-muted-foreground mb-4" />
							<p className="text-lg font-medium mb-2">No patients classified</p>
							<p className="text-sm text-muted-foreground mb-4">
								<Link
									to="/processes/$pid/classify"
									params={{ pid }}
									className="px-0">
									Click here
								</Link>{' '}
								to classify new data
							</p>
						</div>
					)}
					{results.map(r => (
						<TableRow key={r.name}>
							<TableCell>{r.name}</TableCell>
							<TableCell>
								<Link
									to="/processes/$pid/classify/results/$filename"
									params={{ pid, filename: r.name }}>
									See results &rarr;
								</Link>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}

export const Route = createFileRoute('/processes/$pid/classify/results')({
	component: ResultPage,
});
