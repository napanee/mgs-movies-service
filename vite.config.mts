import {resolve} from 'path';

import react from '@vitejs/plugin-react';
import {defineConfig, loadEnv} from 'vite';


export default defineConfig(({command, mode}) => {
	const env = loadEnv(mode, import.meta.dirname, '');

	return {
		root: resolve(import.meta.dirname, 'client', 'src'),
		base: command === 'build' ? '/static/' : '/',
		envDir: import.meta.dirname,
		plugins: [react()],
		resolve: {
			tsconfigPaths: true,
		},
		define: {
			// TODO: The TMDB key ends up in the client bundle. Fetch images via the backend instead.
			'process.env.MOVIE_DB_KEY': JSON.stringify(env.MOVIE_DB_KEY),
		},
		server: {
			port: 5173,
			proxy: {
				'/auth': 'http://localhost:3000',
				'/graphql': 'http://localhost:3000',
				'/media': 'http://localhost:3000',
			},
		},
		build: {
			outDir: resolve(import.meta.dirname, 'dist', 'static'),
			emptyOutDir: true,
			sourcemap: true,
		},
	};
});
