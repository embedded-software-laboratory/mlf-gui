import { ErrorPage } from '@/components/error-page';
import {
	CartesianGrid,
	Legend,
	Line,
	LineChart,
	PolarAngleAxis,
	PolarGrid,
	PolarRadiusAxis,
	Radar,
	RadarChart,
	ResponsiveContainer,
	Tooltip as ChartTooltip,
	XAxis,
	YAxis,
} from 'recharts';
import { z } from 'zod';
import { trpc } from '@/trpc';
import { Link, createFileRoute } from '@tanstack/react-router';
import { Link as AppLink } from '@/components/ui/link';
import { H2 } from '@/components/ui/h2';
import { zip } from '@/lib/zip';
import { H3 } from '@/components/ui/h3';
import { buttonVariants } from '@/components/ui/button';
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from '@/components/ui/sheet';
import { Score } from '@/components/ui/score';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

function mkRadar(name: string, key: number) {
	return { name, key };
}

function ProcessResultsPage() {
	const { pid } = Route.useParams();
	const [results] = trpc.results.results.useSuspenseQuery({
		id: pid,
	});

	const { showConfig } = Route.useSearch();
	const navigate = Route.useNavigate();

	const diagonalLine = [
		{ FPR: 0.0, TPR: 0.0 },
		{ FPR: 1.0, TPR: 1.0 },
	];

	if (!results)
		return (
			<div className="min-h-screen flex items-center justify-center -mt-16">
				<div className="max-w-md w-full px-4">
					<Alert variant="destructive" className="mb-4">
						<AlertCircle className="h-4 w-4" />
						<AlertTitle>Training Failed</AlertTitle>
						<AlertDescription>
							The training process has encountered an error and failed to
							complete.
						</AlertDescription>
					</Alert>
					<div className="flex gap-2">
						<AppLink variant="outline" to="/">
							Home
						</AppLink>
						<AppLink variant="default" className="flex-grow" to="/train">
							Train a new model
						</AppLink>
					</div>
				</div>
			</div>
		);

	const { evaluation, config } = results;

	return (
		<ul>
			{Object.entries(evaluation).map(([name, result]) => (
				<li key={name}>
					<H2 className="mb-4">{name}</H2>
					<div className="mb-8 flex gap-4">
						<Link className={buttonVariants()} to={`/processes/${pid}/dataset`}>
							Explore used dataset →
						</Link>
						<Link
							className={buttonVariants()}
							to={`/processes/${pid}/classify`}>
							Classify new data →
						</Link>
						<Sheet
							open={!!showConfig}
							onOpenChange={state =>
								navigate({
									search: prev => ({ ...prev, showConfig: state || undefined }),
								})
							}>
							<SheetTrigger className={buttonVariants({ variant: 'ghost' })}>
								Show configuration
							</SheetTrigger>
							<SheetContent className="lg:max-w-2xl">
								<SheetHeader>
									<SheetTitle>Process Configuration</SheetTitle>
								</SheetHeader>
								<p className="h-full overflow-scroll">
									<pre>{JSON.stringify(config, undefined, 2)}</pre>
								</p>
							</SheetContent>
						</Sheet>
					</div>
					<div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
						<Score
							title="AUC"
							value={result.auc_scores}
							hint="Area under curve. 0-1 where 1 is perfect."
						/>
						<Score
							title="F1"
							value={result.f1}
							hint="Harmonic Mean of Precision and Recall. 0-1 where 1 is perfect."
						/>
						<Score
							title="Accuracy"
							value={result.acc * 100}
							hint="Percentage of correct labels. 0-100 where 100 is perfect."
							suffix="%"
						/>
						<Score
							title="MCC"
							value={result.mcc}
							hint="Matthews Correlation Coefficient. -1-1 where 1 is perfect."
						/>
						<Score
							title="Sensitivity"
							value={result.sens * 100}
							hint="Percentage of correct positive labels. 0-100 where 100 is perfect."
							suffix="%"
						/>
						<Score
							title="Specificity"
							value={result.spec * 100}
							hint="Percentage of correct negative labels. 0-100 where 100 is perfect."
							suffix="%"
						/>
					</div>
					<div className="grid gap-6 md:grid-cols-2">
						<div className="aspect-square w-full max-w-md pt-8">
							<H3 className="mb-3">ROC Curve</H3>
							<ResponsiveContainer>
								<LineChart
									data={zip(result.fprs, result.tprs).map(([f, t]) => ({
										FPR: f,
										TPR: t,
									}))}>
									<CartesianGrid strokeDasharray="3 3" />
									<XAxis dataKey="FPR" type="number" domain={[0, 1]} />
									<YAxis dataKey="TPR" type="number" domain={[0, 1]} />
									<Legend />
									<Line
										type="monotone"
										name="ROC Curve"
										dataKey="TPR"
										stroke="#22c55e"
										dot={false}
									/>
									<Line
										type="monotone"
										name="No-Discrimination Line"
										data={diagonalLine}
										dataKey="TPR"
										stroke="#64748b"
										strokeDasharray="3 3"
										dot={false}
									/>
								</LineChart>
							</ResponsiveContainer>
						</div>
						<div className="aspect-square w-full max-w-md pt-8">
							<H3 className="mb-3">Polygon Area</H3>
							<ResponsiveContainer>
								<RadarChart
									data={[
										mkRadar('F1', result.f1),
										mkRadar('Jaccard', result.jaccard),
										mkRadar('AUC', result.auc_scores),
										mkRadar('SP', result.spec),
										mkRadar('SE', result.sens),
										mkRadar('ACC', result.acc),
									]}>
									<PolarGrid />
									<PolarAngleAxis dataKey="name" />
									<PolarRadiusAxis angle={30} domain={[0, 1]} />
									<Radar
										name="Score"
										dataKey="key"
										stroke="#82ca9d"
										fill="#82ca9d"
										fillOpacity={0.6}
									/>
									<ChartTooltip />
								</RadarChart>
							</ResponsiveContainer>
						</div>
					</div>
				</li>
			))}
		</ul>
	);
}

export const Route = createFileRoute('/processes/$pid/results')({
	component: () => <ProcessResultsPage />,
	validateSearch: z.object({ showConfig: z.boolean().optional() }),
	errorComponent: ErrorPage,
});
