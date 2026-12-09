<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Icon from './Icon.svelte';

	/**
	 * Campo de contraseña con botón para mostrar u ocultar lo que se escribe.
	 *
	 * El ojo es un control de accesibilidad, no un adorno: quien tiene
	 * dificultad para escribir sin errores necesita ver la contraseña antes de
	 * confirmarla. El valor nunca sale del componente: va y viene enlazado con
	 * `bind:value`, igual que un `<input>` normal.
	 */
	type Props = {
		/** Identificador compartido por la etiqueta y el input. */
		id: string;
		/** Etiqueta visible. */
		label?: string;
		/** Valor enlazado desde el padre (`bind:value`). */
		value: string;
		/** Nombre del campo en el formulario. */
		name?: string;
		/** `current-password` al entrar, `new-password` al crear o cambiar. */
		autocomplete?: HTMLInputAttributes['autocomplete'];
		placeholder?: string;
		minlength?: number;
		required?: boolean;
		disabled?: boolean;
		/** Ayuda breve bajo el campo. */
		hint?: string;
	};

	let {
		id,
		label = 'Contraseña',
		value = $bindable(''),
		name,
		autocomplete,
		placeholder,
		minlength,
		required = false,
		disabled = false,
		hint
	}: Props = $props();

	/** `true` mientras la contraseña se muestra en claro. */
	let visible = $state(false);

	/** Id del texto de ayuda, solo si hay ayuda que asociar. */
	const idAyuda = $derived(hint ? `${id}-ayuda` : undefined);
</script>

<div>
	<label class="field-label" for={id}>{label}</label>

	<div class="relative mt-1.5">
		<input
			{id}
			{name}
			class="field pr-12"
			type={visible ? 'text' : 'password'}
			bind:value
			autocomplete={autocomplete}
			minlength={minlength}
			required={required}
			disabled={disabled}
			placeholder={placeholder}
			aria-describedby={idAyuda}
		/>

		<button
			type="button"
			class="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-ink-soft transition-colors hover:text-accent focus-visible:text-accent focus-visible:outline-none"
			onclick={() => (visible = !visible)}
			aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
			aria-pressed={visible}
			title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
			{disabled}
		>
			<Icon name={visible ? 'eyeOff' : 'eye'} size={18} />
		</button>
	</div>

	{#if hint}
		<p id={idAyuda} class="mt-1.5 text-xs leading-relaxed text-muted">
			{hint}
		</p>
	{/if}
</div>
