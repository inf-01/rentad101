/**
 * Catálogo de planes de Cierre Fiscal D-101.
 *
 * Es idéntico al de Cruce de XML y Declaración 150 (IVA): mismos precios y
 * mismos límites. La fuente de verdad es la tabla `renta.planes` en Supabase.
 * Esta lista se usa como respaldo para que la interfaz nunca quede vacía si la
 * consulta falla o si todavía no hay sesión iniciada.
 */

export interface PlanInfo {
	codigo: string;
	nombre: string;
	limite_empresas: number | null;
	precio_usd: number;
}

export const PLANES_RESPALDO: PlanInfo[] = [
	{ codigo: 'basic', nombre: 'Básico', limite_empresas: 10, precio_usd: 19 },
	{ codigo: 'pro', nombre: 'Profesional', limite_empresas: 50, precio_usd: 49 },
	{ codigo: 'enterprise', nombre: 'Enterprise', limite_empresas: null, precio_usd: 129 },
	{ codigo: 'suite', nombre: 'Suite Completa', limite_empresas: null, precio_usd: 249 }
];

export const CODIGOS_PLAN = new Set(PLANES_RESPALDO.map((plan) => plan.codigo));

export function nombrePlan(codigo: string | null | undefined): string {
	if (!codigo) return 'Sin plan';
	return PLANES_RESPALDO.find((plan) => plan.codigo === codigo)?.nombre ?? codigo;
}

export function textoLimite(plan: PlanInfo | null): string {
	if (!plan) return '—';
	if (plan.limite_empresas === null) return 'Empresas ilimitadas';
	return `Hasta ${plan.limite_empresas} empresas`;
}
