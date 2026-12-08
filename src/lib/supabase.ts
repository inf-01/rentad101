/**
 * Cliente de Supabase para Cierre Fiscal D-101.
 *
 * Todo el acceso a datos ocurre en el navegador y siempre dentro del schema
 * `renta`. El schema `public` (Conta-NIIF) y el schema `cruce` (IVA) no se
 * consultan ni se modifican desde esta aplicación.
 *
 * Si no hay clave pública configurada, la app sigue funcionando en modo
 * demostración: calcula el borrador localmente y no guarda nada.
 */

import { browser } from '$app/environment';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const URL_RESPALDO = 'https://wgswmvshhddaqtwmkprp.supabase.co';

const url: string =
	(import.meta.env.PUBLIC_SUPABASE_URL as string | undefined)?.trim() || URL_RESPALDO;

const clave: string =
	(import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
	'sb_publishable_XH_G_Z2GUCu-36uGKX9WYQ_u0KsF5O1';

/** true cuando existen URL y clave pública. */
export const SUPABASE_CONFIGURADO = Boolean(url && clave);

let cliente: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
	if (!browser) {
		throw new Error('El cliente de Supabase solo está disponible en el navegador.');
	}
	if (!SUPABASE_CONFIGURADO) {
		throw new Error('Falta configurar la clave pública de Supabase.');
	}
	if (!cliente) {
		// El cliente se crea apuntando al schema `renta`. El casteo solo evita
		// que TypeScript exija el schema `public` en el tipo genérico.
		cliente = createClient(url, clave, {
			db: { schema: 'renta' },
			auth: {
				persistSession: true,
				autoRefreshToken: true,
				detectSessionInUrl: true
			}
		}) as unknown as SupabaseClient;
	}
	return cliente;
}
