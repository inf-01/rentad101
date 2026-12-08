<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import Icon from '$lib/components/Icon.svelte';
	import SiteHeader from '$lib/components/SiteHeader.svelte';
	import SiteFooter from '$lib/components/SiteFooter.svelte';
	import { auth } from '$lib/auth.svelte';
	import { AVISO_PROFESIONAL } from '$lib/aviso-profesional';
	import { textoLimite } from '$lib/planes';
	import { asegurarSesion } from '$lib/sesion';
	import { getSupabase } from '$lib/supabase';

	interface Declaracion {
		id: string;
		empresa_nombre: string;
		cedula: string;
		periodo: string;
		tipo_contribuyente: string;
		renta_bruta: number;
		renta_neta: number;
		impuesto_determinado: number;
		total_deuda: number;
		estado: string;
		creado_en: string;
	}

	const moneda = new Intl.NumberFormat('es-CR', {
		style: 'currency',
		currency: 'CRC',
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	});

	const fechaHora = new Intl.DateTimeFormat('es-CR', {
		dateStyle: 'medium',
		timeStyle: 'short'
	});

	let declaraciones = $state<Declaracion[]>([]);
	let empresasUsadas = $state(0);
	let cargando = $state(true);
	let errorCarga = $state('');

	const limite = $derived(auth.plan?.limite_empresas ?? null);
	const restantes = $derived(limite === null ? null : Math.max(0, limite - empresasUsadas));

	const estadoClase: Record<string, string> = {
		borrador: 'bg-surface-sunk text-muted',
		validado: 'bg-ok-soft text-ok',
		exportado: 'bg-accent-soft text-accent'
	};

	function crc(valor: number): string {
		return moneda.format(valor ?? 0);
	}

	function fecha(valor: string): string {
		if (!valor) return '—';
		const fechaObj = new Date(valor);
		return Number.isNaN(fechaObj.getTime()) ? '—' : fechaHora.format(fechaObj);
	}

	function tipoTexto(valor: string): string {
		return valor === 'persona' ? 'Persona física' : 'Sociedad';
	}

	async function cargar(): Promise<void> {
		if (!(await asegurarSesion())) return;
		cargando = true;
		errorCarga = '';
		try {
			const sb = getSupabase();
			const [{ data, error }, empresas] = await Promise.all([
				sb
					.from('declaraciones')
					.select(
						'id, empresa_nombre, cedula, periodo, tipo_contribuyente, renta_bruta, renta_neta, impuesto_determinado, total_deuda, estado, creado_en'
					)
					.order('creado_en', { ascending: false })
					.limit(200),
				auth.contarEmpresas()
			]);
			if (error) {
				errorCarga = 'No pudimos cargar tu historial. Intenta de nuevo.';
			} else {
				declaraciones = (data ?? []) as Declaracion[];
			}
			empresasUsadas = empresas;
		} finally {
			cargando = false;
		}
	}

	async function salir(): Promise<void> {
		await auth.salir();
		await goto('/');
	}

	onMount(() => {
		cargar();
	});
</script>

<svelte:head>
	<title>Mi cuenta — Cierre Fiscal y Borrador de Renta (D-101)</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<SiteHeader />

<main id="contenido" class="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
	<div class="flex flex-wrap items-start justify-between gap-4">
		<div>
			<p class="text-xs font-semibold uppercase tracking-wide text-muted">Mi cuenta</p>
			<h1 class="mt-1 text-2xl font-semibold leading-tight tracking-tight text-ink sm:text-3xl">
				{auth.nombre || 'Mi historial'}
			</h1>
			<p class="mt-1 text-sm text-muted">{auth.usuario?.email ?? ''}</p>
		</div>
		<div class="flex flex-wrap gap-2">
			<a href="/demo" class="btn btn-primary">
				<Icon name="calculator" size={16} />
				Nuevo borrador
			</a>
			<button type="button" class="btn btn-secondary" onclick={salir}>Salir</button>
		</div>
	</div>

	<section class="mt-6 grid gap-4 sm:grid-cols-3">
		<div class="card px-5 py-4">
			<p class="text-xs font-semibold uppercase tracking-wide text-muted">Plan actual</p>
			<p class="mt-1 text-lg font-semibold text-ink">{auth.plan?.nombre ?? 'Básico'}</p>
			<p class="mt-1 text-xs text-muted">{textoLimite(auth.plan)}</p>
		</div>
		<div class="card px-5 py-4">
			<p class="text-xs font-semibold uppercase tracking-wide text-muted">Empresas guardadas</p>
			<p class="tabular mt-1 text-lg font-semibold text-ink">
				{empresasUsadas}{#if limite !== null}<span class="text-sm font-medium text-muted"> / {limite}</span>{/if}
			</p>
			<p class="mt-1 text-xs text-muted">
				{#if restantes === null}
					Sin límite en tu plan
				{:else}
					Te {restantes === 1 ? 'queda' : 'quedan'} {restantes} {restantes === 1 ? 'espacio' : 'espacios'}
				{/if}
			</p>
		</div>
		<div class="card px-5 py-4">
			<p class="text-xs font-semibold uppercase tracking-wide text-muted">Borradores guardados</p>
			<p class="tabular mt-1 text-lg font-semibold text-ink">{declaraciones.length}</p>
			<p class="mt-1 text-xs text-muted">Los últimos 200 movimientos</p>
		</div>
	</section>

	{#if auth.plan?.codigo !== 'enterprise' && auth.plan?.codigo !== 'suite'}
		<div class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-accent-soft px-4 py-3 text-sm text-accent">
			<p>¿Necesitas más empresas o más usuarios? Puedes cambiar de plan cuando quieras.</p>
			<a href="/#precios" class="font-semibold underline">Ver planes</a>
		</div>
	{/if}

	<div
		class="mt-4 flex items-start gap-3 rounded-2xl bg-accent-soft px-4 py-3 text-sm leading-relaxed text-accent"
		role="note"
	>
		<Icon name="info" size={18} class="mt-0.5 shrink-0" />
		<p>{AVISO_PROFESIONAL}</p>
	</div>

	<section class="card mt-6 px-6 py-6">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<div>
				<h2 class="text-lg font-semibold text-ink">Historial de borradores D-101</h2>
				<p class="mt-1 text-sm text-muted">
					Cada borrador guarda el contribuyente, el periodo y los montos principales.
				</p>
			</div>
			<button type="button" class="btn-quiet text-sm font-medium" onclick={cargar} disabled={cargando}>
				<Icon name="refresh" size={15} />
				Actualizar
			</button>
		</div>

		{#if cargando}
			<p class="mt-6 text-sm text-muted">Cargando…</p>
		{:else if errorCarga}
			<div class="mt-6 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
				{errorCarga}
			</div>
		{:else if declaraciones.length === 0}
			<div class="mt-6 rounded-2xl border border-dashed border-line-strong bg-surface-sunk px-6 py-10 text-center">
				<span class="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft text-accent">
					<Icon name="calculator" size={22} />
				</span>
				<p class="mt-4 text-sm font-semibold text-ink">Todavía no tienes borradores guardados</p>
				<p class="mt-1 text-sm text-muted">
					Completa un cierre D-101 y guárdalo para verlo aquí.
				</p>
				<a href="/demo" class="btn btn-primary mt-5">Hacer mi primer borrador</a>
			</div>
		{:else}
			<div class="mt-5 overflow-auto rounded-xl border border-line">
				<table class="w-full min-w-[58rem] text-left text-sm">
					<thead class="bg-surface-sunk">
						<tr>
							<th class="table-head px-3 py-3">Guardado</th>
							<th class="table-head px-3 py-3">Contribuyente</th>
							<th class="table-head px-3 py-3">Periodo</th>
							<th class="table-head px-3 py-3">Tipo</th>
							<th class="table-head px-3 py-3 text-right">Renta bruta</th>
							<th class="table-head px-3 py-3 text-right">Renta neta</th>
							<th class="table-head px-3 py-3 text-right">Impuesto</th>
							<th class="table-head px-3 py-3 text-right">Total a pagar</th>
							<th class="table-head px-3 py-3">Estado</th>
						</tr>
					</thead>
					<tbody>
						{#each declaraciones as declaracion (declaracion.id)}
							<tr class="border-t border-line align-top">
								<td class="tabular whitespace-nowrap px-3 py-2.5 text-muted">{fecha(declaracion.creado_en)}</td>
								<td class="px-3 py-2.5">
									<span class="block max-w-56 truncate font-medium text-ink">{declaracion.empresa_nombre}</span>
									<span class="text-[0.7rem] text-muted">{declaracion.cedula}</span>
								</td>
								<td class="tabular whitespace-nowrap px-3 py-2.5 text-ink-soft">{declaracion.periodo}</td>
								<td class="whitespace-nowrap px-3 py-2.5 text-ink-soft">{tipoTexto(declaracion.tipo_contribuyente)}</td>
								<td class="tabular whitespace-nowrap px-3 py-2.5 text-right text-ink">{crc(declaracion.renta_bruta)}</td>
								<td class="tabular whitespace-nowrap px-3 py-2.5 text-right text-ink">{crc(declaracion.renta_neta)}</td>
								<td class="tabular whitespace-nowrap px-3 py-2.5 text-right text-ink">{crc(declaracion.impuesto_determinado)}</td>
								<td class="tabular whitespace-nowrap px-3 py-2.5 text-right font-semibold text-accent">{crc(declaracion.total_deuda)}</td>
								<td class="px-3 py-2.5">
									<span class="whitespace-nowrap rounded-full px-2 py-0.5 text-[0.7rem] font-medium {estadoClase[declaracion.estado] ?? 'bg-surface-sunk text-muted'}">
										{declaracion.estado}
									</span>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</section>
</main>

<SiteFooter />
