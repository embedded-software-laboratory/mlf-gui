import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/processes/$pid')({
	beforeLoad: async ({ params }) => {
		throw redirect({ to: `/processes/${params.pid}/results`, replace: true });
	},
});
