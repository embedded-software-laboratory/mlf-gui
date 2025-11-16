import { ErrorPage } from '@/components/error-page';
import { useComputedTheme } from '@/components/theme-provider';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { H3 } from '@/components/ui/h3';
import { Skeleton } from '@/components/ui/skeleton';
import { trpc } from '@/trpc';
import { GraphicWalker, type IMutField } from '@kanaries/graphic-walker';
import { createFileRoute } from '@tanstack/react-router';
import { Clock } from 'lucide-react';
import { Suspense } from 'react';

function Explorer({ pid }: { pid: string }) {
	const [{ data }] = trpc.results.dataset.useSuspenseQuery({ id: pid });
	const [{ fields }] = trpc.results.datasetMeta.useSuspenseQuery({ id: pid });
	const theme = useComputedTheme();

	return (
		<GraphicWalker
			data={data}
			fields={fields.map(
				f =>
					({
						fid: f.id,
						analyticType: f.analyticType,
						semanticType: f.semanticType,
						name: f.name,
					}) as IMutField,
			)}
			defaultConfig={{ layout: { useSvg: true } }}
			appearance={theme}
		/>
	);
}

function ProcessDatasetPage() {
	const { pid } = Route.useParams();

	return (
		<div className="flex flex-col gap-4">
			<div className="space-y-4">
				<H3 className="mb-2">Dataset Explorer</H3>
				<Alert>
					<Clock className="size-4" />
					<AlertTitle>Note:</AlertTitle>
					<AlertDescription>
						In order to generate your own visualizations, the entire dataset has
						to be downloaded onto your device. This might take a moment!
					</AlertDescription>
				</Alert>
				<Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
					<Explorer pid={pid} />
				</Suspense>
			</div>
		</div>
	);
}

export const Route = createFileRoute('/processes/$pid/dataset/explorer')({
	component: () => <ProcessDatasetPage />,
	errorComponent: ErrorPage,
});
