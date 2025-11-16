import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { httpBatchLink } from '@trpc/client';
import { createTRPCReact } from '@trpc/react-query';
import type { AppRouter } from 'backend/src/api';
import { type PropsWithChildren, useState } from 'react';

export const trpc = createTRPCReact<AppRouter>();

function useTRPCClient() {
	const [queryClient] = useState(
		() =>
			new QueryClient({
				defaultOptions: {
					queries: {
						retry: false,
					},
				},
			}),
	);
	const [trpcClient] = useState(() =>
		trpc.createClient({
			links: [
				httpBatchLink({
					url: import.meta.env.VITE_TRPC_URL || 'http://localhost:3000/trpc',
				}),
			],
		}),
	);

	return { queryClient, trpcClient };
}

export function TRPCProvider({ children }: PropsWithChildren) {
	const { queryClient, trpcClient } = useTRPCClient();

	return (
		<trpc.Provider client={trpcClient} queryClient={queryClient}>
			<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
		</trpc.Provider>
	);
}
