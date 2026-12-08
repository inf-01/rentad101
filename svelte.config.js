import adapter from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),

	kit: {
		// Adaptador fijo de Vercel. adapter-auto no siempre detecta el entorno
		// y deja la compilación sin salida, así que se declara explícitamente.
		adapter: adapter()
	}
};

export default config;
