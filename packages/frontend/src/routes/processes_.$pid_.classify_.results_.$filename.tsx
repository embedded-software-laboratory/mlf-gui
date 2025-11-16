import { useComputedTheme } from '@/components/theme-provider';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { H2 } from '@/components/ui/h2';
import { H3 } from '@/components/ui/h3';
import { Link } from '@/components/ui/link';
import { P } from '@/components/ui/p';
import { trpc } from '@/trpc';
import { GraphicWalker, type IMutField } from '@kanaries/graphic-walker';
import { createFileRoute } from '@tanstack/react-router';
import { AlertCircle } from 'lucide-react';
import {
	CartesianGrid,
	Legend,
	Line,
	LineChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from 'recharts';

const chartColors = ['#f59e0b', '#10b981', '#06b6d4', '#3b82f6', '#ec4899'];
function StatsChart({ data, fields }: { data: unknown[]; fields: string[] }) {
	return (
		<div className="h-44">
			<ResponsiveContainer>
				<LineChart data={data}>
					<CartesianGrid />
					<Tooltip />
					<Legend />
					{fields.map((field, i) => (
						<Line
							key={field}
							type="monotone"
							dot={false}
							dataKey={field}
							stroke={chartColors[i]}
						/>
					))}
					<XAxis dataKey="time" />
					<YAxis padding={{ top: 20, bottom: 20 }} />
				</LineChart>
			</ResponsiveContainer>
		</div>
	);
}

// TODO: Include units

function ResultPage() {
	const { pid, filename } = Route.useParams();
	const [results] = trpc.classify.classificationResult.useSuspenseQuery({
		id: pid,
		file: filename,
	});

	// @ts-expect-error
	const first_id = results.raw.data[0].patient_id;
	// @ts-expect-error
	const data = results.raw.data.filter(r => r.patient_id === first_id);

	const theme = useComputedTheme();

	return (
		<div className="space-y-16">
			<H2 className="flex justify-between items-center">
				<span>
					Classification Results for <code>{filename}</code>
				</span>
				<Link to="#custom-viz">Generate your own visualization</Link>
			</H2>
			<div className="flex gap-24">
				<div className="flex-grow w-full">
					<H3 className="pl-16 pb-1">ARDS Diagnosis</H3>
					<P className="pl-16 leading-snug pb-2 text-muted-foreground">
						The model is unable to issue a single diagnosis over the entirety of
						the dataset. Instead, it issues a diagnosis per data entry. Please
						note that here, <strong>1 = positive</strong>, and{' '}
						<strong>0 = negative</strong>.
					</P>
					<StatsChart data={data} fields={['ards_diagnosed']} />
					<H3 className="pl-16 pb-1">Hemodynamics</H3>
					<StatsChart data={data} fields={['sap', 'dap', 'hf']} />
					<H3 className="pl-16 pb-1 mt-2">Blood Gas Analysis</H3>
					<StatsChart data={data} fields={['spo2', 'sao2', 'pao2', 'paco2']} />
					<H3 className="pl-16 pb-1 mt-2">Ventilation Settings</H3>
					<StatsChart data={data} fields={['fio2', 'peep']} />
					<H3 className="pl-16 pb-1 mt-2">Acid-Base Balance</H3>
					<StatsChart
						data={data}
						fields={['bicarbonate', 'be', 'ph-art', 'lactate']}
					/>
					{/* Furosemid-Effekt */}
					<H3 className="pl-16 pb-1 mt-2">Furosemide Effect</H3>
					<StatsChart
						data={data}
						fields={['hematocrit', 'leukocytes', 'hemoglobin', 'albumin']}
					/>
					{/* Multiorganversagen */}
					<H3 className="pl-16 pb-1 mt-2">Multiorgan Failure</H3>
					<StatsChart
						data={data}
						fields={['creatinine', 'bilirubin', 'horovitz', 'thrombocytes']}
					/>
				</div>
			</div>
			<div id="custom-viz">
				<H2 className="mb-2">Custom Visualization</H2>
				<P className="text-muted-foreground mb-4">
					Use drag-and-drop to create your own visualizations.
				</P>
				<GraphicWalker
					data={data}
					fields={results.fields.map(
						f =>
							({
								fid: f.id,
								name: f.name,
								analyticType: f.analyticType,
								semanticType: f.semanticType,
							}) as IMutField,
					)}
					defaultConfig={{
						layout: {
							useSvg: true,
							size: { width: 400, height: 400, mode: 'full' },
						},
						config: {
							defaultAggregated: false,
						},
					}}
					appearance={theme}
				/>
			</div>
		</div>
	);
}

function ErrorComponent({ error }: { error: Error }) {
	return (
		<Alert variant="destructive">
			<AlertCircle className="h-4 w-4" />
			<AlertTitle>An error occured!</AlertTitle>
			<AlertDescription>
				<p>The following error occured while running the classifier:</p>
				<code>{error.name}</code>
				<br />
				<code>{error.message}</code>
			</AlertDescription>
		</Alert>
	);
}

export const Route = createFileRoute(
	'/processes/$pid/classify/results/$filename',
)({
	component: ResultPage,
	errorComponent: ErrorComponent,
});
