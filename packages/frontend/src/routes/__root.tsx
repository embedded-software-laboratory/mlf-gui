import { ThemeToggle } from '@/components/theme-toggle';
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { useIsFetching } from '@tanstack/react-query';
import {
	Link,
	Outlet,
	createRootRoute,
	useRouterState,
} from '@tanstack/react-router';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import React, { Fragment, Suspense, useLayoutEffect } from 'react';
import { useDebounce } from '@/lib/useDebounce';
import { CommandMenu } from '@/components/command-menu';
import { cn } from '@/lib/utils';

const TanStackRouterDevtools =
	process.env.NODE_ENV === 'production'
		? () => null
		: React.lazy(() =>
				import('@tanstack/router-devtools').then(res => ({
					default: res.TanStackRouterDevtools,
				})),
			);

function makeTitle(title: string, params: Record<string, string>): string {
	if (title.startsWith('$')) {
		return params[title.slice(1)];
	}
	if (title.trim() === '') {
		return 'Home';
	}

	return title.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()); // Thanks, Copilot :D
}

function AppBreadcrumbs() {
	const { matches } = useRouterState();
	const route = matches[matches.length - 1];

	const parents = route.routeId === '/' ? [''] : route.routeId.split('/');
	const crumbs = parents.map((link, i) => (
		<Fragment key={link}>
			{i > 0 && <BreadcrumbSeparator />}
			<BreadcrumbItem>
				<BreadcrumbLink asChild>
					<Link
						to={`/${parents.slice(0, i + 1).join('/')}`}
						className="text-nowrap">
						{makeTitle(link, route.params)}
					</Link>
				</BreadcrumbLink>
			</BreadcrumbItem>
		</Fragment>
	));

	const container = React.useRef<HTMLDivElement>(null);
	const [width, setWidth] = React.useState(0);
	// biome-ignore lint/correctness/useExhaustiveDependencies: This is a bug in the linter
	useLayoutEffect(() => {
		if (!container.current) return;

		const observer = new ResizeObserver(() => {
			if (!container.current) return;
			setWidth(container.current.clientWidth);
		});
		observer.observe(container.current);

		return () => observer.disconnect();
	}, [container.current]);

	const [maxCrumbs, setMaxCrumbs] = React.useState(crumbs.length);
	// biome-ignore lint/correctness/useExhaustiveDependencies: Triggering on width change is intended
	useLayoutEffect(() => setMaxCrumbs(crumbs.length), [crumbs.length, width]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
	useLayoutEffect(() => {
		if (!container.current) return;
		const overflowing =
			container.current.scrollWidth > container.current.clientWidth;
		if (!overflowing) return;

		// Retry with one less crumb. Hook gets re-triggered automatically
		setMaxCrumbs(Math.max(1, maxCrumbs - 1));
	}, [maxCrumbs, width]);

	const firstCrumb = crumbs.slice(0, 1)[0];
	const sliceIndex = crumbs.length - maxCrumbs;
	const visibleCrumbs = crumbs.slice(sliceIndex);
	const hiddenCrumbs = crumbs.slice(1, sliceIndex);

	return (
		<Breadcrumb className="flex-grow overflow-scroll" ref={container}>
			<BreadcrumbList>
				{sliceIndex > 0 && firstCrumb}
				{hiddenCrumbs.length > 0 && (
					<>
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbLink asChild>
								<span className="text-nowrap pointer-events-none">...</span>
							</BreadcrumbLink>
						</BreadcrumbItem>
					</>
				)}
				{visibleCrumbs}
			</BreadcrumbList>
		</Breadcrumb>
	);
}

function LoadingIndicator() {
	const loading = useIsFetching() > 0;
	const loadingDebounced = useDebounce(loading, 500);

	if (!loadingDebounced) return null;
	return (
		<div className="bg-foreground animate-loading-indicator absolute -bottom-0.5 h-1 w-full" />
	);
}

function RootLayout() {
	const activeRoutes = useRouterState().matches;

	// HACK: development needs to be done tomorrow
	const shouldClip =
		activeRoutes.find(r => r.routeId === '/processes/$pid/live') !== undefined;

	return (
		<>
			<header className="bg-background sticky top-0 z-10 border-b py-2">
				<div className="mx-auto flex max-w-7xl gap-8 items-center px-8">
					<Link to="/" className="my-0 text-lg font-bold text-nowrap">
						ML Framework
					</Link>
					<AppBreadcrumbs />
					<div className="flex items-center justify-self-end">
						<ThemeToggle />
					</div>
				</div>
				<LoadingIndicator />
			</header>
			<div className="h-10" />
			<main
				className={cn(
					'mx-auto max-w-7xl px-8 h-full',
					shouldClip && 'max-h-[calc(100%-8rem)]',
				)}>
				<Outlet />
			</main>
			<CommandMenu />

			<Suspense>
				<TanStackRouterDevtools />
				<ReactQueryDevtools />
			</Suspense>
		</>
	);
}

export const Route = createRootRoute({
	component: () => <RootLayout />,
});
