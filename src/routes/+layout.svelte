<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { auth } from '$lib/auth.svelte';

	let { children } = $props();

	onMount(() => {
		auth.init();
	});
</script>

<a
	href="#contenido"
	class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-white"
>
	Saltar al contenido principal
</a>

<div class="flex min-h-screen flex-col">
	{@render children()}
</div>
