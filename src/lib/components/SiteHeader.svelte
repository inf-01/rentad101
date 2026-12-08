<script lang="ts">
	import { fly } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { auth } from '$lib/auth.svelte';
	import Icon from './Icon.svelte';

	let menuAbierto = $state(false);
	let botonCerrarMenu = $state<HTMLButtonElement | null>(null);

	function alternarMenu(): void {
		menuAbierto = !menuAbierto;
	}

	function cerrarMenu(): void {
		menuAbierto = false;
	}

	$effect(() => {
		if (typeof document === 'undefined') return;
		document.body.style.overflow = menuAbierto ? 'hidden' : '';
		return () => {
			document.body.style.overflow = '';
		};
	});

	$effect(() => {
		if (menuAbierto) botonCerrarMenu?.focus();
	});

	async function cerrarSesion(): Promise<void> {
		cerrarMenu();
		await auth.salir();
		await goto('/');
	}
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape') cerrarMenu();
	}}
/>

<header class="sticky top-0 z-40 bg-[#13161F] backdrop-blur-sm shadow-[0_8px_22px_-18px_rgba(0,0,0,0.7)]">
	<div class="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
		<a
			href="/"
			class="relative block h-[35px] w-[38px] shrink-0 overflow-hidden"
			aria-label="Data Zero System, ir al inicio"
		>
			<img
				src="/logo_barra_navegadora.webp"
				alt="Data Zero System"
				class="absolute left-1/2 top-1/2 block w-[222px] max-w-none -translate-x-1/2 -translate-y-1/2"
			/>
		</a>

		<nav class="hidden items-center gap-1 md:flex" aria-label="Navegación principal">
			<a href="/#servicio" class="rounded-lg px-3 py-2 text-sm font-medium text-white/70 hover:text-white">
				Servicio
			</a>
			<a href="/#por-que" class="rounded-lg px-3 py-2 text-sm font-medium text-white/70 hover:text-white">
				¿Por qué?
			</a>
			<a href="/#precios" class="rounded-lg px-3 py-2 text-sm font-medium text-white/70 hover:text-white">
				Precios
			</a>
			<a href="/#faq" class="rounded-lg px-3 py-2 text-sm font-medium text-white/70 hover:text-white">
				Preguntas Frecuentes
			</a>
		</nav>

		<div class="flex shrink-0 items-center gap-2">
			{#if auth.autenticado}
				<a href="/historial" class="btn btn-secondary hidden sm:inline-flex">Mi cuenta</a>
				<button type="button" class="btn-quiet hidden text-sm sm:inline-flex" onclick={cerrarSesion}>
					Salir
				</button>
			{:else}
				<a href="/login" class="btn btn-secondary hidden sm:inline-flex">Iniciar Sesión</a>
			{/if}
			<a href="/demo" class="btn btn-primary">Probar Demo</a>
			<button
				type="button"
				class="icon-btn md:hidden"
				aria-label="Abrir menú de navegación"
				aria-expanded={menuAbierto}
				aria-controls="menu-movil"
				onclick={alternarMenu}
			>
				<Icon name="menu" size={20} />
			</button>
		</div>
	</div>
</header>

{#if menuAbierto}
	<button
		type="button"
		class="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[2px]"
		aria-label="Cerrar menú"
		onclick={cerrarMenu}
	></button>

	<div
		id="menu-movil"
		role="dialog"
		aria-modal="true"
		aria-label="Menú de navegación"
		transition:fly={{ x: -32, duration: 220 }}
		class="fixed left-0 top-0 z-50 flex h-full w-72 max-w-[85vw] flex-col rounded-r-3xl bg-[#13161F] p-5"
		style="box-shadow: 18px 0 44px -18px rgba(0, 0, 0, 0.7);"
	>
		<div class="flex items-center justify-between gap-3">
			<div class="relative block h-[35px] w-[38px] shrink-0 overflow-hidden">
				<img
					src="/logo_barra_navegadora.webp"
					alt="Data Zero System"
					class="absolute left-1/2 top-1/2 block w-[222px] max-w-none -translate-x-1/2 -translate-y-1/2"
				/>
			</div>
			<button
				type="button"
				class="icon-btn"
				aria-label="Cerrar menú"
				onclick={cerrarMenu}
				bind:this={botonCerrarMenu}
			>
				<Icon name="close" size={18} />
			</button>
		</div>

		<nav class="mt-6 flex flex-col gap-0.5 rounded-2xl bg-white/5 p-2" aria-label="Navegación del menú">
			<a
				href="/#servicio"
				class="rounded-xl px-4 py-3 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
				onclick={cerrarMenu}
			>
				Servicio
			</a>
			<a
				href="/#por-que"
				class="rounded-xl px-4 py-3 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
				onclick={cerrarMenu}
			>
				¿Por qué?
			</a>
			<a
				href="/#precios"
				class="rounded-xl px-4 py-3 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
				onclick={cerrarMenu}
			>
				Precios
			</a>
			<a
				href="/#faq"
				class="rounded-xl px-4 py-3 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
				onclick={cerrarMenu}
			>
				Preguntas Frecuentes
			</a>
		</nav>

		<div class="mt-auto flex flex-col gap-3 border-t border-white/10 pt-5">
			{#if auth.autenticado}
				<a href="/historial" class="btn btn-secondary w-full" onclick={cerrarMenu}>Mi cuenta</a>
				<button type="button" class="btn btn-secondary w-full" onclick={cerrarSesion}>Salir</button>
			{:else}
				<a href="/login" class="btn btn-secondary w-full" onclick={cerrarMenu}>Iniciar Sesión</a>
			{/if}
			<a href="/demo" class="btn btn-primary w-full" onclick={cerrarMenu}>Probar Demo</a>
		</div>
	</div>
{/if}
