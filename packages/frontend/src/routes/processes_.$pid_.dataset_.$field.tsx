import { ErrorPage } from '@/components/error-page';
import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/processes/$pid/dataset/$field')({
	errorComponent: ErrorPage,
	beforeLoad: async ({ params }) => {
		throw redirect({
			to: '/processes/$pid/dataset/$field/$datasets',
			replace: true,
			params: { ...params, datasets: 'training' },
		});
	},
});
