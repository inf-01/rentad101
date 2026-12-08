<script lang="ts">
	import { ICON_PATHS, type IconName } from './icons';

	type Props = {
		name: IconName;
		/** Etiqueta accesible. Si se omite, el icono se oculta a lectores de pantalla. */
		label?: string;
		size?: number;
		class?: string;
	};

	let { name, label, size = 18, class: className = '' }: Props = $props();

	const decorative = $derived(label === undefined);
</script>

<svg
	viewBox="0 0 24 24"
	width={size}
	height={size}
	fill="none"
	stroke="currentColor"
	stroke-width="1.6"
	stroke-linecap="round"
	stroke-linejoin="round"
	class={className}
	role={decorative ? undefined : 'img'}
	aria-hidden={decorative ? 'true' : undefined}
	aria-label={decorative ? undefined : label}
	focusable="false"
>
	{@html ICON_PATHS[name]}
</svg>
