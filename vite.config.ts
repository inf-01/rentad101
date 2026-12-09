import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	// Vite solo inyecta en `import.meta.env` las variables cuyo prefijo figura
	// aquí, y por omisión es únicamente `VITE_`. SvelteKit usa `PUBLIC_` como
	// prefijo seguro para el navegador, de modo que hay que declararlo para que
	// las credenciales públicas de Supabase lleguen al cliente. Si no existen,
	// el acceso devuelve `undefined`, `SUPABASE_CONFIGURADO` queda en `false` y
	// la aplicación sigue funcionando en modo demostración.
	envPrefix: ['VITE_', 'PUBLIC_']
});
