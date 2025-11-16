import { sentryVitePlugin } from '@sentry/vite-plugin';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { TanStackRouterVite } from '@tanstack/router-vite-plugin';
import path from 'node:path';

// https://vitejs.dev/config/
export default defineConfig({
	plugins: [react(), TanStackRouterVite(), sentryVitePlugin({
        org: 'alexander-baron',
        project: 'ml-framework',
    }), sentryVitePlugin({
        org: "alexander-baron",
        project: "ml-framework"
    })],

	resolve: {
		alias: {
			'@': path.resolve(__dirname, './src'),
		},
	},

	build: {
		sourcemap: true,
	},
	server: {
		headers: {
			'Document-Policy': 'js-profiling',
		},
	},
});