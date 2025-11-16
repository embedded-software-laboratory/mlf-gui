import { ErrorPage } from '@/components/error-page';
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from '@/components/ui/accordion';
import { H3 } from '@/components/ui/h3';
import { Link } from '@/components/ui/link';
import { trpc } from '@/trpc';
import { createFileRoute } from '@tanstack/react-router';

function ProcessDatasetPage() {
	const { pid } = Route.useParams();
	const [{ fieldsByCategory }] = trpc.results.datasetMeta.useSuspenseQuery({
		id: pid,
	});

	return (
		<div className="flex flex-col gap-4">
			<div>
				<H3 className="mb-2">Variables</H3>
				<ul>
					<Accordion type="multiple">
						{Object.values(fieldsByCategory)
							.filter(f => f.category)
							.map(({ fields, category }) => (
								<li key={category?.id}>
									<AccordionItem value={category?.id ?? ''}>
										<AccordionTrigger>{category?.name}</AccordionTrigger>
										<AccordionContent className="grid md:grid-cols-2 lg:grid-cols-3">
											{fields
												.sort((a, b) => a.name.localeCompare(b.name))
												.map(field => (
													<Link
														key={field.id}
														to="/processes/$pid/dataset/$field"
														className="flex items-center gap-2 underline"
														params={{ pid, field: field.id }}>
														{field.name}
													</Link>
												))}
										</AccordionContent>
									</AccordionItem>
								</li>
							))}
					</Accordion>
				</ul>
			</div>
			<div className="flex gap-2">
				<Link
					variant="default"
					to="/processes/$pid/dataset/explorer"
					params={{ pid }}>
					Explore dataset
				</Link>
				<Link to="/processes/$pid/dataset/popanal" params={{ pid }}>
					Population analysis
				</Link>
				<Link to="/processes/$pid" params={{ pid }}>
					&larr; Back to process
				</Link>
			</div>
		</div>
	);
}

export const Route = createFileRoute('/processes/$pid/dataset')({
	component: () => <ProcessDatasetPage />,
	errorComponent: ErrorPage,
});
