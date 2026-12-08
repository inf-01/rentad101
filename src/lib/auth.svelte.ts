import { browser } from '$app/environment';
import type { Session, SupabaseClient, User } from '@supabase/supabase-js';
import { CODIGOS_PLAN, PLANES_RESPALDO, type PlanInfo } from './planes';
import { getSupabase, SUPABASE_CONFIGURADO } from './supabase';

export interface Perfil {
	id: string;
	nombre: string | null;
	email: string | null;
	plan: string;
	plan_solicitado: string;
	activo: boolean;
}

function traducirError(mensaje: string): string {
	const texto = mensaje.toLowerCase();
	if (texto.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.';
	if (texto.includes('user already registered'))
		return 'Ese correo ya tiene una cuenta. Inicia sesión.';
	if (texto.includes('password should be at least'))
		return 'La contraseña debe tener al menos 6 caracteres.';
	if (texto.includes('email not confirmed'))
		return 'Primero confirma tu correo. Revisa tu bandeja de entrada.';
	if (texto.includes('invalid email')) return 'Ese correo no parece válido.';
	if (texto.includes('signups not allowed')) return 'El registro está desactivado por el momento.';
	if (texto.includes('rate limit'))
		return 'Demasiados intentos seguidos. Espera un minuto y vuelve a probar.';
	if (texto.includes('failed to fetch') || texto.includes('network'))
		return 'No pudimos conectar con el servidor. Revisa tu internet.';
	return mensaje;
}

class AuthStore {
	session = $state<Session | null>(null);
	perfil = $state<Perfil | null>(null);
	planes = $state<PlanInfo[]>([]);
	listo = $state(false);

	private promesa: Promise<void> | null = null;

	get configurado(): boolean {
		return SUPABASE_CONFIGURADO;
	}

	get autenticado(): boolean {
		return this.session !== null;
	}

	get usuario(): User | null {
		return this.session?.user ?? null;
	}

	get plan(): PlanInfo | null {
		const codigo = this.perfil?.plan ?? 'basic';
		return (
			this.planes.find((plan) => plan.codigo === codigo) ??
			PLANES_RESPALDO.find((plan) => plan.codigo === codigo) ??
			null
		);
	}

	get nombre(): string {
		return (
			this.perfil?.nombre?.trim() ||
			(this.usuario?.user_metadata?.nombre as string | undefined)?.trim() ||
			this.usuario?.email?.split('@')[0] ||
			''
		);
	}

	/** Carga la sesión una sola vez. Llamadas simultáneas comparten la promesa. */
	async init(): Promise<void> {
		if (!browser) return;
		if (!this.promesa) {
			this.promesa = this.iniciar();
		}
		return this.promesa;
	}

	private async iniciar(): Promise<void> {
		if (!SUPABASE_CONFIGURADO) {
			this.listo = true;
			return;
		}
		try {
			const sb = getSupabase();
			const { data } = await sb.auth.getSession();
			this.session = data.session;
			if (this.session) await this.refrescar(sb);
			sb.auth.onAuthStateChange((_evento, sesion) => {
				this.session = sesion;
				if (!sesion) this.perfil = null;
			});
		} catch {
			// Sin conexión o sin configuración: la app sigue en modo demostración.
		} finally {
			this.listo = true;
		}
	}

	private async refrescar(sb: SupabaseClient): Promise<void> {
		await this.asegurarPerfil(sb);
		const usuario = this.usuario;
		if (!usuario) {
			this.perfil = null;
			return;
		}
		const [{ data: perfil }, { data: planes }] = await Promise.all([
			sb
				.from('perfiles')
				.select('id, nombre, email, plan, plan_solicitado, activo')
				.eq('id', usuario.id)
				.maybeSingle(),
			sb
				.from('planes')
				.select('codigo, nombre, limite_empresas, precio_usd')
				.eq('activo', true)
				.order('precio_usd')
		]);
		if (perfil) this.perfil = perfil as Perfil;
		if (planes && planes.length > 0) this.planes = planes as PlanInfo[];
	}

	/** Crea el perfil de D-101 si es la primera vez que este usuario entra. */
	private async asegurarPerfil(sb: SupabaseClient): Promise<void> {
		const usuario = this.usuario;
		if (!usuario) return;
		const { data: existente, error } = await sb
			.from('perfiles')
			.select('id')
			.eq('id', usuario.id)
			.maybeSingle();
		if (error || existente) return;

		const metadatos = (usuario.user_metadata ?? {}) as Record<string, unknown>;
		const nombre =
			typeof metadatos.nombre === 'string' ? metadatos.nombre.trim() : '';
		const solicitado =
			typeof metadatos.plan_solicitado === 'string' ? metadatos.plan_solicitado : 'basic';

		await sb.from('perfiles').insert({
			id: usuario.id,
			nombre: nombre || null,
			email: usuario.email ?? null,
			plan_solicitado: CODIGOS_PLAN.has(solicitado) ? solicitado : 'basic'
		});
	}

	/** Devuelve null si entró, o el mensaje de error en español. */
	async entrar(email: string, password: string): Promise<string | null> {
		try {
			const sb = getSupabase();
			const { data, error } = await sb.auth.signInWithPassword({
				email: email.trim(),
				password
			});
			if (error) return traducirError(error.message);
			this.session = data.session;
			await this.refrescar(sb);
			return null;
		} catch {
			return 'No pudimos conectar con el servidor. Revisa tu internet.';
		}
	}

	async registrar(
		nombre: string,
		email: string,
		password: string,
		planSolicitado: string
	): Promise<{ error?: string; confirmarCorreo?: boolean }> {
		try {
			const sb = getSupabase();
			const plan = CODIGOS_PLAN.has(planSolicitado) ? planSolicitado : 'basic';
			const { data, error } = await sb.auth.signUp({
				email: email.trim(),
				password,
				options: { data: { nombre: nombre.trim(), plan_solicitado: plan } }
			});
			if (error) return { error: traducirError(error.message) };
			// Si el proyecto exige confirmar el correo, todavía no hay sesión.
			if (!data.session) return { confirmarCorreo: true };
			this.session = data.session;
			await this.refrescar(sb);
			return {};
		} catch {
			return { error: 'No pudimos conectar con el servidor. Revisa tu internet.' };
		}
	}

	async salir(): Promise<void> {
		try {
			const sb = getSupabase();
			await sb.auth.signOut();
		} catch {
			// Nada que hacer: igual limpiamos el estado local.
		}
		this.session = null;
		this.perfil = null;
	}

	async contarEmpresas(): Promise<number> {
		try {
			const sb = getSupabase();
			const { count } = await sb
				.from('empresas')
				.select('id', { count: 'exact', head: true });
			return count ?? 0;
		} catch {
			return 0;
		}
	}
}

export const auth = new AuthStore();
