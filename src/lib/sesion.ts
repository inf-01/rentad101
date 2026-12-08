import { goto } from '$app/navigation';
import { auth } from './auth.svelte';

/** Solo permite destinos internos para evitar redirecciones abiertas. */
export function rutaSegura(valor: string | null | undefined): string {
	if (!valor || !valor.startsWith('/') || valor.startsWith('//')) return '/historial';
	return valor;
}

/** Espera a que cargue la sesión y, si no hay, manda a iniciar sesión. */
export async function asegurarSesion(): Promise<boolean> {
	await auth.init();
	if (!auth.autenticado) {
		const destino =
			typeof location !== 'undefined' ? location.pathname + location.search : '/historial';
		await goto(`/login?next=${encodeURIComponent(destino)}`);
		return false;
	}
	return true;
}
