import { ErrorPage } from '@/components/error-page';
import { ActivityIndicator } from '@/components/ui/activity-indicator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
	FileInput,
	FileUploader,
	FileUploaderContent,
	FileUploaderItem,
} from '@/components/ui/file-input';
import { H2 } from '@/components/ui/h2';
import { Link } from '@/components/ui/link';
import { P } from '@/components/ui/p';
import { cn } from '@/lib/utils';
import { trpc } from '@/trpc';
import { createFileRoute } from '@tanstack/react-router';
import { AlertCircle } from 'lucide-react';
import { useState } from 'react';
import type { DropzoneOptions } from 'react-dropzone';
import { z } from 'zod';

const dropzone = {
	accept: {
		'text/*': ['.csv'],
	},
	multiple: false,
} satisfies DropzoneOptions;

function ProcessResultsPage() {
	const { pid } = Route.useParams();
	const navigate = Route.useNavigate();
	const [files, setFiles] = useState<File[]>([]);
	const { mutate, isPending } = trpc.classify.classifyPatients.useMutation();

	const [error, setError] = useState<string | null>(null);

	async function submit() {
		const formattedFiles = await Promise.all(
			(files ?? []).map(async file => {
				const text = await file.text();
				return { name: file.name, content: text };
			}),
		);

		mutate(
			{
				id: pid,
				files: formattedFiles,
			},
			{
				onError: e => setError(e.message),
				onSuccess: result => {
					if (result.state === 'error') {
						setError(result.message);
						return;
					}

					navigate({
						to: '/processes/$pid/classify/results/$filename',
						params: {
							pid,
							filename: files[0].name,
						},
					});
				},
			},
		);
	}

	function reset() {
		setFiles([]);
		setError(null);
	}

	return (
		<div>
			<H2>Classify new Patients</H2>
			<div className="mb-2" />
			<P className="text-muted-foreground">
				Please upload one file per variable type - in the same format as the{' '}
				<code>Data Extractor</code> output.
			</P>
			<div className="mb-8" />
			{!error && (
				<>
					<FileUploader
						className="max-w-xl"
						value={files}
						onValueChange={f => setFiles(f ?? [])}
						dropzoneOptions={dropzone}>
						<FileInput>
							<div className="flex items-center justify-center h-32 w-full border bg-background rounded-md">
								<p className="text-gray-400">Click or drag here</p>
							</div>
						</FileInput>
						<FileUploaderContent>
							{files?.map((file, i) => (
								<FileUploaderItem key={file.name} index={i}>
									{file.name}
								</FileUploaderItem>
							))}
						</FileUploaderContent>
					</FileUploader>
					<div className="mb-8" />
					<Button
						onClick={submit}
						className="max-w-xl w-full"
						disabled={isPending}>
						{isPending && <ActivityIndicator className="mr-2" inverted />}
						{isPending && 'Running Classifier...'}
						{!isPending && 'Run Classifier'}
					</Button>
				</>
			)}
			{error && (
				<Alert variant="destructive">
					<AlertCircle className="h-4 w-4" />
					<AlertTitle>An error occured!</AlertTitle>
					<AlertDescription>
						<p>The following error occured while running the classifier:</p>
						<code>{error}</code>
					</AlertDescription>
				</Alert>
			)}
			<div>
				{error && <Button onClick={reset}>Retry</Button>}
				<Link
					to="/processes/$pid/classify/results"
					params={{ pid }}
					variant="ghost"
					className={cn('mt-2', !error && 'block max-w-xl text-center')}>
					See previous results &rarr;
				</Link>
			</div>
		</div>
	);
}

export const Route = createFileRoute('/processes/$pid/classify')({
	component: () => <ProcessResultsPage />,
	validateSearch: z.object({ showConfig: z.boolean().optional() }),
	errorComponent: ErrorPage,
});
