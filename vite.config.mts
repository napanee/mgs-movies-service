import {resolve} from 'path';

import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';


export default defineConfig(({command}) => {
	return {
		root: resolve(import.meta.dirname, 'client', 'src'),
		base: command === 'build' ? '/static/' : '/',
		envDir: import.meta.dirname,
		plugins: [react()],
		resolve: {
			tsconfigPaths: true,
		},
		server: {
			port: 5173,
			proxy: {
				'/auth': 'http://localhost:3000',
				'/graphql': 'http://localhost:3000',
				'/media': 'http://localhost:3000',
				'/tmdb': 'http://localhost:3000',
			},
		},
		build: {
			outDir: resolve(import.meta.dirname, 'dist', 'static'),
			emptyOutDir: true,
			sourcemap: true,
		},
	};
});
