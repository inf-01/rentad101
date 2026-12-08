<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Icon from '$lib/components/Icon.svelte';
	import SiteHeader from '$lib/components/SiteHeader.svelte';
	import SiteFooter from '$lib/components/SiteFooter.svelte';
	import { auth } from '$lib/auth.svelte';
	import { CODIGOS_PLAN, PLANES_RESPALDO } from '$lib/planes';

	const planInicial = $derived.by(() => {
		const solicitado = page.url.searchParams.get('plan') ?? 'basic';
		return CODIGOS_PLAN.has(solicitado) ? solicitado : 'basic';
	});

	let nombre = $state('');
	let email = $state('');
	let password = $state('');
	let confirmar = $state('');
	let plan = $state('basic');
	let error = $state('');
	let aviso = $state('');
	let enviando = $state(false);
	let confirmarCorreo = $state(false);

	onMount(async () => {
		await auth.init();
		plan = planInicial;
		if (auth.autenticado) await goto('/historial');
	});

	async function enviar(evento: SubmitEvent): Promise<void> {
		evento.preventDefault();
		error = '';
		aviso = '';

		if (nombre.trim().length < 2) {
			error = 'Escribe tu nombre.';
			return;
		}
		if (!email.includes('@')) {
			error = 'Escribe un correo válido.';
			return;
		}
		if (password.length < 6) {
			error = 'La contraseña debe tener al menos 6 caracteres.';
			return;
		}
		if (password !== confirmar) {
			error = 'Las dos contraseñas no son iguales.';
			return;
		}

		enviando = true;
		try {
			const resultado = await auth.registrar(nombre, email, password, plan);
			if (resultado.error) {
				error = resultado.error;
				return;
			}
			if (resultado.confirmarCorreo) {
				confirmarCorreo = true;
				aviso = `Te enviamos un correo a ${email.trim()}. Ábrelo y confirma tu cuenta para entrar.`;
				return;
			}
			await goto('/historial');
		} finally {
			enviando = false;
		}
	}
</script>

<svelte:head>
	<title>Crear cuenta — Cierre Fiscal y Borrador de Renta (D-101)</title>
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
				<Icon name="user" size={24} />
			</span>
			<h1 class="mt-4 text-xl font-semibold text-ink">Crear cuenta</h1>
			<p class="mt-2 text-sm leading-relaxed text-muted">
				Guarda tus empresas y el historial de borradores D-101 en un solo lugar.
			</p>
		</div>

		{#if !auth.configurado}
			<div class="mt-6 rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn" role="alert">
				El registro todavía no está activado. Puedes seguir usando la
				<a href="/demo" class="font-semibold underline">demostración</a>.
			</div>
		{:else if confirmarCorreo}
			<div class="mt-6 rounded-xl bg-ok-soft px-4 py-3 text-sm text-ok" role="status">
				<p class="font-semibold">Cuenta creada</p>
				<p class="mt-1">{aviso}</p>
			</div>
			<a href="/login" class="btn btn-primary btn-lg mt-6 w-full">Ya confirmé, iniciar sesión</a>
		{:else}
			<form class="mt-6 space-y-4" onsubmit={enviar}>
				<div>
					<label class="field-label" for="nombre">Nombre y apellidos</label>
					<input
						id="nombre"
						class="field mt-1.5"
						type="text"
						autocomplete="name"
						placeholder="María Fernández"
						bind:value={nombre}
						required
					/>
				</div>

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

				<div class="grid gap-4 sm:grid-cols-2">
					<div>
						<label class="field-label" for="clave">Contraseña</label>
						<input
							id="clave"
							class="field mt-1.5"
							type="password"
							autocomplete="new-password"
							placeholder="Mínimo 6"
							bind:value={password}
							required
						/>
					</div>
					<div>
						<label class="field-label" for="confirmar">Repetir contraseña</label>
						<input
							id="confirmar"
							class="field mt-1.5"
							type="password"
							autocomplete="new-password"
							placeholder="Otra vez"
							bind:value={confirmar}
							required
						/>
					</div>
				</div>

				<div>
					<label class="field-label" for="plan">Plan que te interesa</label>
					<select id="plan" class="field mt-1.5" bind:value={plan}>
						{#each PLANES_RESPALDO as opcion (opcion.codigo)}
							<option value={opcion.codigo}>
								{opcion.nombre} — ${opcion.precio_usd}/mes
							</option>
						{/each}
					</select>
					<p class="mt-1.5 text-xs text-muted">
						El plan se activa cuando se confirma el pago. Mientras tanto, usas el plan Básico.
					</p>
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
						Creando cuenta…
					{:else}
						Crear cuenta
						<Icon name="arrowRight" size={18} />
					{/if}
				</button>
			</form>

			<p class="mt-6 text-center text-sm text-muted">
				¿Ya tienes cuenta?
				<a href="/login" class="font-semibold text-accent hover:underline">Iniciar sesión</a>
			</p>
		{/if}
	</div>
</main>

<SiteFooter />
