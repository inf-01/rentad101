<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Icon from '$lib/components/Icon.svelte';
	import SiteHeader from '$lib/components/SiteHeader.svelte';
	import SiteFooter from '$lib/components/SiteFooter.svelte';
	import { auth } from '$lib/auth.svelte';
	import { rutaSegura } from '$lib/sesion';

	const destino = $derived(rutaSegura(page.url.searchParams.get('next')));

	let email = $state('');
	let password = $state('');
	let error = $state('');
	let enviando = $state(false);

	onMount(async () => {
		await auth.init();
		if (auth.autenticado) await goto(destino);
	});

	async function enviar(evento: SubmitEvent): Promise<void> {
		evento.preventDefault();
		error = '';

		if (!email.trim() || !password) {
			error = 'Escribe tu correo y tu contraseña.';
			return;
		}

		enviando = true;
		try {
			const mensaje = await auth.entrar(email, password);
			if (mensaje) {
				error = mensaje;
				return;
			}
			await goto(destino);
		} finally {
			enviando = false;
		}
	}
</script>

<svelte:head>
	<title>Iniciar Sesión — Cierre Fiscal y Borrador de Renta (D-101)</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<SiteHeader />

<main
	id="contenido"
	class="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-16 sm:px-6 lg:px-8"
>
	<div class="card mx-auto w-full max-w-md px-6 py-8">
		<div class="text-center">
			<span
				class="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft text-accent"
			>
				<Icon name="lock" size={24} />
			</span>
			<h1 class="mt-4 text-xl font-semibold text-ink">Iniciar sesión</h1>
			<p class="mt-2 text-sm leading-relaxed text-muted">
				Entra para ver tus empresas y el historial de borradores D-101.
			</p>
		</div>

		{#if !auth.configurado}
			<div class="mt-6 rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn" role="alert">
				El acceso todavía no está activado. Puedes seguir usando la
				<a href="/demo" class="font-semibold underline">demostración</a>.
			</div>
		{:else}
			<form class="mt-6 space-y-4" onsubmit={enviar}>
				<div>
					<label class="field-label" for="correo">Correo electrónico</label>
					<input
						id="correo"
						class="field mt-1.5"
						type="email"
						autocomplete="email"
						placeholder="nombre@despacho.com"
						bind:value={email}
						required
					/>
				</div>

				<div>
					<label class="field-label" for="clave">Contraseña</label>
					<input
						id="clave"
						class="field mt-1.5"
						type="password"
						autocomplete="current-password"
						placeholder="Tu contraseña"
						bind:value={password}
						required
					/>
				</div>

				{#if error}
					<div
						class="flex items-start gap-2 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger"
						role="alert"
					>
						<span class="mt-0.5 shrink-0" aria-hidden="true">
							<Icon name="alertTriangle" size={16} />
						</span>
						<p>{error}</p>
					</div>
				{/if}

				<button type="submit" class="btn btn-primary btn-lg w-full" disabled={enviando}>
					{#if enviando}
						Entrando…
					{:else}
						Entrar
						<Icon name="arrowRight" size={18} />
					{/if}
				</button>
			</form>

			<p class="mt-6 text-center text-sm text-muted">
				¿No tienes cuenta?
				<a href="/register" class="font-semibold text-accent hover:underline">Crear cuenta</a>
			</p>
			<p class="mt-2 text-center text-sm text-muted">
				¿Solo quieres probar?
				<a href="/demo" class="font-semibold text-accent hover:underline">Ir a la demo</a>
			</p>
		{/if}
	</div>
</main>

<SiteFooter />
