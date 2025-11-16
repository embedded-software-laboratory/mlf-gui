import type { ErrorRouteComponent } from '@tanstack/react-router';
import { H1 } from './ui/h1';
import { P } from './ui/p';
import { Button } from './ui/button';

type ErrorPageProps = Parameters<ErrorRouteComponent>[0];
export function ErrorPage({ error, reset }: ErrorPageProps) {
	return (
		<div className="mx-auto flex max-w-4xl flex-col">
			<H1>An error occurred</H1>
			<P className="text-muted-foreground mt-2 text-2xl font-bold">
				{error.name}: {error.message}
			</P>
			{error.stack && (
				<pre className="mt-4 overflow-x-scroll rounded bg-red-600 px-4 py-2 text-sm text-white">
					{error.stack}
				</pre>
			)}
			<Button variant="outline" onClick={reset} className="mt-2">
				Reset
			</Button>
		</div>
	);
}
