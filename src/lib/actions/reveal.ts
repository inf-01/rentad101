import { browser } from '$app/environment';

/**
 * Aparición suave de un bloque al entrar en pantalla (IntersectionObserver).
 *
 * Es una mejora progresiva: en SSR o sin JS nada se oculta; la clase oculta
 * (`reveal-init`) solo se agrega en el cliente. Con `prefers-reduced-motion`
 * la acción no hace nada y el contenido se ve estático e inmediato.
 *
 * `delayMs` escalona la entrada de elementos hermanos (tarjetas, títulos).
 */
export function reveal(node: HTMLElement, delayMs = 0) {
	if (!browser) return {};
	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return {};

	node.classList.add('reveal-init');
	if (delayMs > 0) node.style.transitionDelay = `${delayMs}ms`;

	// El delay en línea se retira al terminar para no retrasar el hover.
	const limpiarDelay = window.setTimeout(() => {
		node.style.transitionDelay = '';
	}, delayMs + 800);

	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (entry.isIntersecting) {
					node.classList.add('reveal-in');
					observer.disconnect();
				}
			}
		},
		{ threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
	);
	observer.observe(node);

	return {
		destroy() {
			window.clearTimeout(limpiarDelay);
			observer.disconnect();
		}
	};
}
