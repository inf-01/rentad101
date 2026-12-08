<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import SiteHeader from '$lib/components/SiteHeader.svelte';
	import SiteFooter from '$lib/components/SiteFooter.svelte';
	import { reveal } from '$lib/actions/reveal';
	import { AVISO_PROFESIONAL } from '$lib/aviso-profesional';

	/*
	 * Tasa referencial USD → CRC para mostrar el equivalente en colones de los
	 * precios. Es un valor de mostrador, no el tipo de cambio que se aplica a
	 * los datos contables (ese lo resuelve el BCCR, indicadores 317/318, en el
	 * flujo autenticado). Se etiqueta siempre como referencial.
	 */
	const TASA_CRC_REFERENCIAL = 525;

	function crc(aproxUsd: number): string {
		const colones = Math.round(aproxUsd * TASA_CRC_REFERENCIAL);
		return new Intl.NumberFormat('es-CR', {
			style: 'currency',
			currency: 'CRC',
			maximumFractionDigits: 0
		}).format(colones);
	}

	const PASOS = [
		{
			n: '01',
			titulo: 'Identifica el contribuyente',
			texto:
				'Indica si es sociedad o persona física, el periodo fiscal, el nombre y la cédula. Con eso la herramienta ordena las casillas 01 a 06 del formulario D-101.'
		},
		{
			n: '02',
			titulo: 'Carga el cierre',
			texto:
				'Digita los activos, pasivos, ingresos y costos de tu contabilidad, o descarga la plantilla Excel y súbela llena. Todo se calcula en tu navegador.'
		},
		{
			n: '03',
			titulo: 'Revisa y exporta',
			texto:
				'Obtén el borrador con las casillas 20 a 85 calculadas, revise las alertas y descargue un Excel firmado por el contador responsable.'
		}
	];

	const PLANES = [
		{
			id: 'basic',
			nombre: 'Básico',
			para: 'Contador independiente',
			precioUsdDesde: 19,
			precioUsdHasta: null,
			limite: '1 servicio · 10 empresas',
			incluye: [
				'Cierre fiscal D-101',
				'Cálculo automático de casillas',
				'Plantilla Excel de entrada',
				'Exportación del borrador a Excel',
				'1 usuario incluido'
			],
			destacado: false
		},
		{
			id: 'pro',
			nombre: 'Profesional',
			para: 'Despacho contable',
			precioUsdDesde: 49,
			precioUsdHasta: null,
			limite: '1 servicio · 50 empresas',
			incluye: [
				'Todo lo del plan Básico',
				'Hasta 50 empresas/mes',
				'Historial de borradores validados',
				'Soporte prioritario',
				'1 usuario incluido'
			],
			destacado: true
		},
		{
			id: 'enterprise',
			nombre: 'Enterprise',
			para: 'Firma de gran volumen',
			precioUsdDesde: 129,
			precioUsdHasta: null,
			limite: '1 servicio · ilimitado',
			incluye: [
				'Todo lo del plan Profesional',
				'Empresas ilimitadas',
				'Onboarding asistido',
				'Soporte dedicado',
				'1 usuario incluido'
			],
			destacado: false
		},
		{
			id: 'suite',
			nombre: 'Suite Completa',
			para: 'Los 3 servicios juntos',
			precioUsdDesde: 249,
			precioUsdHasta: null,
			limite: '3 servicios · ilimitado',
			incluye: [
				'Acceso ilimitado a XML IVA, Cierre D-101 y Conta-NIIF 18',
				'Todo lo del plan Enterprise',
				'Empresas ilimitadas en los 3 servicios',
				'Soporte dedicado',
				'1 usuario incluido'
			],
			destacado: false
		}
	];

	/** Usuario extra sobre el incluido en el plan. El IVA solo se declara. */
	const USUARIO_ADICIONAL = '$15 USD/mes + IVA';

	const SECCIONES = [
		{
			codigo: '20–26',
			titulo: 'Activos, pasivos y capital',
			detalle: 'Efectivo, inventarios, activos fijos, pasivos y capital neto.'
		},
		{
			codigo: '27–35',
			titulo: 'Ingresos del periodo',
			detalle: 'Ventas, servicios, comisiones, intereses, dividendos y alquileres.'
		},
		{
			codigo: '36–46',
			titulo: 'Costos y renta neta',
			detalle: 'Inventarios, compras, gastos, depreciación y renta neta.'
		},
		{
			codigo: '46 bis–49',
			titulo: 'Base imponible y tarifa',
			detalle: 'Monto no sujeto, tarifa editable y subtotal del impuesto.'
		},
		{
			codigo: '50–60',
			titulo: 'Exoneraciones y créditos',
			detalle: 'Turismo, zona franca, exportación, créditos familiares y otros.'
		},
		{
			codigo: '61–66 y 82–85',
			titulo: 'Retenciones y liquidación',
			detalle: 'Descuento, retenciones, pagos parciales, intereses y total a pagar.'
		}
	];

	const FAQS = [
		{
			p: '¿Qué calcula exactamente la herramienta?',
			r: 'Ordena las casillas del formulario D-101 en seis bloques: activos y pasivos, ingresos, costos, base imponible, exoneraciones y créditos, y liquidación de la deuda. Las casillas de totales se calculan solas y quedan visibles para revisión.'
		},
		{
			p: '¿Sirve para sociedades y personas físicas?',
			r: 'Sí. El selector de tipo de contribuyente cambia la tarifa sugerida (30 % para sociedades) y la casilla 47 siempre queda editable para que el contador aplique la tarifa que corresponda. Para personas físicas también se puede usar el importe manual.'
		},
		{
			p: '¿Qué es la casilla 46 bis?',
			r: 'Es el monto no sujeto aplicado al impuesto al salario, acumulado en el año. Es informativa: se registra en el borrador y en el Excel, pero no altera el cálculo automático del impuesto sobre la renta.'
		},
		{
			p: '¿Puedo importar mi contabilidad desde Excel?',
			r: 'Sí. La app descarga una plantilla propia con las casillas de entrada. Usted llena solo los valores, la sube y la herramienta valida el archivo. No se aceptan Excel libres para evitar lecturas ambiguas.'
		},
		{
			p: '¿Guarda los datos en la nube?',
			r: 'Los cálculos ocurren en su navegador. Si decide guardar el borrador en su cuenta, se almacena únicamente el resultado validado dentro del esquema privado de D-101, aislado por usuario con Row Level Security.'
		},
		{
			p: '¿Genera la declaración oficial?',
			r: 'No. Genera un borrador de trabajo con las casillas y fórmulas del D-101 para que el profesional lo revise y luego lo digite o lo presente en los canales oficiales. No es un formulario oficial ni sustituye la firma del contador.'
		},
		{
			p: '¿Quién es responsable de las cifras?',
			r: 'Siempre el profesional en contabilidad. La herramienta asiste, calcula y alerta, pero antes de exportar o guardar exige cinco confirmaciones, el nombre y el número de colegiado del responsable.'
		},
		{
			p: '¿Puedo cambiar de plan cuando quiera?',
			r: 'Sí. Puedes cambiar de plan desde tu cuenta. Los límites de uso se reinician cada mes con el periodo de tu suscripción.'
		}
	];

	let faqAbierto = $state<number | null>(0);
</script>

<svelte:head>
	<title>Cierre Fiscal y Borrador de Renta (D-101) — Data Zero System</title>
	<meta
		name="description"
		content="Prepara el cierre fiscal y el borrador de la Declaración D-101 de Impuesto sobre la Renta en Costa Rica: activos, pasivos, ingresos, costos y casillas calculadas. Procesamiento local en tu navegador."
	/>
</svelte:head>

<SiteHeader />

<main id="contenido">
	<!-- Hero -->
	<section class="relative overflow-hidden">
		<div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
			<div class="mx-auto max-w-3xl text-left sm:text-center">
				<span
					class="hero-rise inline-flex items-center gap-2 rounded-full bg-accent-soft px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-accent"
				>
					Cierre fiscal • Declaración D-101
				</span>

				<h1 class="hero-rise hero-d1 mt-6 text-4xl font-bold leading-tight tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
					Cierra el año y arma el borrador D-101
					<span class="text-accent md:whitespace-nowrap">sin hojas sueltas</span>
				</h1>

				<p class="hero-rise hero-d2 mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted">
					Ordena el cierre fiscal de tus clientes y obtén un borrador de Impuesto sobre la
					renta con <strong class="font-semibold text-ink">activos</strong>,
					<strong class="font-semibold text-ink">ingresos</strong>,
					<strong class="font-semibold text-ink">costos</strong>, casillas calculadas y
					alertas para revisión profesional.
				</p>

				<div class="hero-rise hero-d3 mt-9 flex flex-wrap items-center justify-center gap-3">
					<a href="/demo" class="btn btn-primary btn-lg">
						Probar la herramienta
						<Icon name="arrowRight" size={18} />
					</a>
					<a href="#servicio" class="btn btn-secondary btn-lg">Ver cómo funciona</a>
				</div>

				<p class="hero-rise hero-d4 mt-6 text-sm text-muted">
					Para contadores y despachos de Costa Rica · Procesamiento local en tu navegador
				</p>
			</div>
		</div>
	</section>

	<!-- Servicio / 3 pasos -->
	<section id="servicio" class="border-t border-line bg-surface/40" aria-labelledby="servicio-titulo">
		<div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
			<div class="mx-auto max-w-2xl text-left sm:text-center" use:reveal>
				<h2 id="servicio-titulo" class="page-title">Cómo funciona</h2>
				<p class="page-description mx-auto">
					Tres pasos entre la contabilidad del cierre y el borrador D-101 listo para revisar.
				</p>
			</div>

			<ol class="mt-12 grid gap-6 md:grid-cols-3">
				{#each PASOS as paso, i (paso.n)}
					<li class="card landing-card relative px-6 py-7" use:reveal={i * 90}>
						<span
							class="tabular inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-sm font-bold text-white"
							aria-hidden="true"
						>
							{paso.n}
						</span>
						<h3 class="mt-4 text-base font-semibold text-ink">{paso.titulo}</h3>
						<p class="mt-2 text-sm leading-relaxed text-muted">{paso.texto}</p>
					</li>
				{/each}
			</ol>
		</div>
	</section>

	<!-- Por qué -->
	<section id="por-que" class="border-t border-line" aria-labelledby="por-que-titulo">
		<div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
			<div class="grid items-start gap-10 lg:grid-cols-2">
				<div use:reveal>
					<h2 id="por-que-titulo" class="page-title">¿Por qué ordenar el cierre en un solo lugar?</h2>
					<p class="mt-4 text-sm leading-relaxed text-muted">
						El D-101 resume el año completo: balance, resultados, tarifa y liquidación. Pasar
						esas cifras de una hoja a otra consume tiempo y multiplica los errores de arrastre.
						La herramienta ordena el cierre y deja el cálculo aritmético en un solo flujo.
					</p>
					<ul class="mt-6 space-y-3">
						<li class="flex items-start gap-3 text-sm text-ink-soft">
							<span class="mt-0.5 shrink-0 text-ok" aria-hidden="true"><Icon name="checkCircle" size={18} /></span>
							Casillas calculadas: 24, 26, 35, 39, 45, 46, 49, 54, 60, 62, 66, 83 y 85.
						</li>
						<li class="flex items-start gap-3 text-sm text-ink-soft">
							<span class="mt-0.5 shrink-0 text-ok" aria-hidden="true"><Icon name="checkCircle" size={18} /></span>
							Tarifa sugerida del 30 % para sociedades y casilla 47 editable.
						</li>
						<li class="flex items-start gap-3 text-sm text-ink-soft">
							<span class="mt-0.5 shrink-0 text-ok" aria-hidden="true"><Icon name="checkCircle" size={18} /></span>
							Alertas de coherencia: pasivos, costos, exoneraciones y compensaciones.
						</li>
						<li class="flex items-start gap-3 text-sm text-ink-soft">
							<span class="mt-0.5 shrink-0 text-ok" aria-hidden="true"><Icon name="checkCircle" size={18} /></span>
							Excel con el borrador, el detalle de fórmulas y la validación del contador.
						</li>
					</ul>
				</div>

				<div class="card landing-card px-6 py-7" use:reveal={120}>
					<h3 class="text-sm font-semibold uppercase tracking-wide text-muted">
						Bloques del formulario que cubre
					</h3>
					<div class="mt-5 grid gap-2">
						{#each SECCIONES as seccion (seccion.codigo)}
							<div class="sunk flex items-start justify-between gap-3 rounded-xl px-3 py-2.5">
								<div class="min-w-0">
									<p class="text-xs font-semibold text-ink">{seccion.titulo}</p>
									<p class="mt-0.5 text-[0.7rem] leading-relaxed text-muted">{seccion.detalle}</p>
								</div>
								<span
									class="tabular shrink-0 rounded-lg bg-accent-soft px-2 py-1 text-[0.7rem] font-bold text-accent"
								>
									{seccion.codigo}
								</span>
							</div>
						{/each}
					</div>
					<p class="mt-4 text-xs leading-relaxed text-muted">
						El motor también marca alertas cuando un gasto supera la renta bruta, cuando el
						pasivo supera el activo o cuando una compensación excede la deuda.
					</p>
				</div>
			</div>
		</div>
	</section>

	<!-- Aviso profesional -->
	<section class="border-t border-line" aria-labelledby="aviso-profesional-titulo">
		<div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
			<div
				class="flex flex-col gap-4 rounded-2xl border border-accent/20 bg-accent-soft px-6 py-5 text-accent sm:flex-row sm:items-start"
				role="note"
				use:reveal
			>
				<span
					class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/60"
					aria-hidden="true"
				>
					<Icon name="scale" size={22} />
				</span>
				<div>
					<h2 id="aviso-profesional-titulo" class="text-base font-semibold">
						Un asistente, no un sustituto del criterio profesional
					</h2>
					<p class="mt-2 text-sm leading-relaxed">{AVISO_PROFESIONAL}</p>
					<p class="mt-2 text-sm leading-relaxed">
						Antes de exportar o guardar como validado, la herramienta exige que el contador
						confirme contribuyente, periodo, cifras y alertas, y deje su nombre y número de
						colegiado. Sin esa validación humana no se genera el Excel ni se marca el borrador
						como validado.
					</p>
				</div>
			</div>
		</div>
	</section>

	<!-- Precios -->
	<section id="precios" class="border-t border-line bg-surface/40" aria-labelledby="precios-titulo">
		<div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
			<div class="mx-auto max-w-2xl text-left sm:text-center" use:reveal>
				<h2 id="precios-titulo" class="page-title">Precios</h2>
				<p class="page-description mx-auto">
					Elige el plan que se ajusta al volumen de tu despacho o de tu cartera de clientes.
				</p>
			</div>

			<div class="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
				{#each PLANES as plan, i (plan.id)}
					<div
						class="card landing-card relative flex flex-col px-6 py-7 {plan.destacado
							? 'landing-card-neon ring-2 ring-accent'
							: ''}"
						use:reveal={i * 90}
					>
						{#if plan.destacado}
							<span
								class="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-white shadow-[0_6px_14px_-6px_rgba(0,43,127,0.7)]"
							>
								Más elegido
							</span>
						{/if}

						<h3 class="text-lg font-semibold text-ink">{plan.nombre}</h3>
						<p class="mt-1 text-sm text-muted">{plan.para}</p>

						<div class="mt-5">
							<p class="tabular text-3xl font-bold text-ink">
								${plan.precioUsdDesde}
								{#if plan.precioUsdHasta}
									<span class="text-lg font-medium text-muted">– ${plan.precioUsdHasta}</span>
								{/if}
								<span class="text-base font-medium text-muted">/mes</span>
								<span class="ml-1 text-base font-semibold text-accent">+ IVA</span>
							</p>
							<p class="mt-1 text-xs text-muted">
								≈ {crc(plan.precioUsdDesde)} + IVA (referencial BCCR)
							</p>
						</div>

						<p class="mt-4 text-sm font-medium text-accent">{plan.limite}</p>

						<ul class="mt-5 flex-1 space-y-2.5">
							{#each plan.incluye as item (item)}
								<li class="flex items-start gap-2.5 text-sm text-ink-soft">
									<span class="mt-0.5 shrink-0 text-ok" aria-hidden="true"><Icon name="check" size={16} /></span>
									{item}
								</li>
							{/each}
						</ul>

						<a
							href={plan.id === 'suite'
								? 'mailto:contacto@datazerosystem.com?subject=Solicitud%20Suite%20Completa%20-%20Data%20Zero%20System'
								: `/register?plan=${plan.id}`}
							class="btn {plan.destacado ? 'btn-primary' : 'btn-secondary'} btn-lg mt-7 w-full"
						>
							{plan.id === 'suite' ? 'Solicitar Suite' : 'Seleccionar Plan'}
						</a>
					</div>
				{/each}
			</div>

			<p
				class="mx-auto mt-6 max-w-3xl text-left text-sm font-medium text-ink-soft sm:text-center"
				use:reveal={150}
			>
				Usuarios adicionales: {USUARIO_ADICIONAL} por usuario extra sobre el incluido en tu plan.
			</p>

			<p class="mx-auto mt-4 max-w-3xl text-left text-xs leading-relaxed text-muted sm:text-center" use:reveal={200}>
				Precios en dólares estadounidenses (USD) + IVA: el impuesto se agrega al facturar. El
				equivalente en colones es referencial y se muestra con fines informativos: el tipo de
				cambio aplicado en el flujo contable es el oficial del Banco Central de Costa Rica
				(indicadores 317 y 318).
			</p>
		</div>
	</section>

	<!-- Seguridad y privacidad -->
	<section class="border-t border-line" aria-labelledby="seguridad-titulo">
		<div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
			<div class="mx-auto max-w-2xl text-left sm:text-center" use:reveal>
				<h2 id="seguridad-titulo" class="page-title">Seguridad y privacidad</h2>
				<p class="page-description mx-auto">
					El cierre fiscal de tus clientes es información confidencial. Así la tratamos.
				</p>
			</div>

			<div class="mt-12 grid gap-6 md:grid-cols-3">
				<div class="card landing-card px-6 py-7" use:reveal>
					<span class="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent" aria-hidden="true">
						<Icon name="lock" size={22} />
					</span>
					<h3 class="mt-4 text-base font-semibold text-ink">Procesamiento local</h3>
					<p class="mt-2 text-sm leading-relaxed text-muted">
						Los cálculos y la lectura de la plantilla ocurren en tu navegador. Los archivos de
						entrada no se suben al servidor ni se almacenan en la nube.
					</p>
				</div>

				<div class="card landing-card px-6 py-7" use:reveal={90}>
					<span class="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent" aria-hidden="true">
						<Icon name="scale" size={22} />
					</span>
					<h3 class="mt-4 text-base font-semibold text-ink">Aislamiento por usuario</h3>
					<p class="mt-2 text-sm leading-relaxed text-muted">
						Cada cuenta tiene su propio espacio de trabajo con Row Level Security: una sesión
						solo ve sus datos. No existe camino para que un usuario acceda a los borradores de
						otro.
					</p>
				</div>

				<div class="card landing-card px-6 py-7" use:reveal={180}>
					<span class="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent" aria-hidden="true">
						<Icon name="user" size={22} />
					</span>
					<h3 class="mt-4 text-base font-semibold text-ink">Tu criterio manda</h3>
					<p class="mt-2 text-sm leading-relaxed text-muted">
						El borrador es preliminar: el sistema ordena, calcula y alerta, tú revisas, ajustas
						la tarifa y apruebas antes de usarlo para la Declaración D-101.
					</p>
				</div>
			</div>
		</div>
	</section>

	<!-- FAQ -->
	<section id="faq" class="border-t border-line bg-surface/40" aria-labelledby="faq-titulo">
		<div class="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
			<div class="text-left sm:text-center" use:reveal>
				<h2 id="faq-titulo" class="page-title">Preguntas Frecuentes</h2>
				<p class="page-description mx-auto">
					Resolvemos las dudas más comunes de contadores y despachos.
				</p>
			</div>

			<div class="mt-10 space-y-3">
				{#each FAQS as faq, i (faq.p)}
					<div
						class="card overflow-hidden landing-card {faqAbierto === i ? 'landing-card-open' : ''}"
						use:reveal={i * 60}
					>
						<button
							type="button"
							class="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
							onclick={() => (faqAbierto = faqAbierto === i ? null : i)}
							aria-expanded={faqAbierto === i}
						>
							<span class="text-sm font-semibold text-ink">{faq.p}</span>
							<span
								class="shrink-0 text-muted transition-transform {faqAbierto === i ? 'rotate-180' : ''}"
								aria-hidden="true"
							>
								<Icon name="chevronDown" size={18} />
							</span>
						</button>
						{#if faqAbierto === i}
							<div class="border-t border-line px-5 py-4">
								<p class="text-sm leading-relaxed text-muted">{faq.r}</p>
							</div>
						{/if}
					</div>
				{/each}
			</div>
		</div>
	</section>

	<!-- CTA final -->
	<section class="border-t border-line" aria-labelledby="cta-titulo">
		<div class="mx-auto max-w-3xl px-4 py-16 text-left sm:px-6 sm:py-20 sm:text-center lg:px-8">
			<h2 id="cta-titulo" class="page-title" use:reveal>
				Deja de armar el cierre a mano
			</h2>
			<p class="page-description mx-auto" use:reveal={90}>
				Prueba la herramienta con datos de ejemplo y obtén el borrador D-101 para revisión.
			</p>
			<div class="mt-8 flex flex-wrap items-center justify-center gap-3" use:reveal={180}>
				<a href="/demo" class="btn btn-primary btn-lg">
					Probar Demo
					<Icon name="arrowRight" size={18} />
				</a>
				<a href="/login" class="btn btn-secondary btn-lg">Iniciar Sesión</a>
			</div>
		</div>
	</section>
</main>

<!-- Footer -->
<SiteFooter />

<style>
	/*
	 * Efectos de la landing (solo este componente):
	 *  - Relieve neumórfico con sombra presente en los 4 bordes de las cajas
	 *    flotantes, elevación al pasar el cursor y hundido al abrir el FAQ.
	 *  - La tarjeta destacada ($49) suma un halo azul muy sutil tipo neón.
	 *  - Entrada del hero por CSS y de las secciones al hacer scroll vía la
	 *    acción `reveal` (agrega `reveal-init` únicamente en el cliente).
	 */
	.landing-card {
		box-shadow:
			16px 16px 34px #b7c1d5,
			-16px -16px 34px #ffffff,
			0 28px 48px -26px rgba(16, 29, 53, 0.38);
	}

	.landing-card-open {
		box-shadow:
			var(--neu-inset),
			10px 14px 30px -18px rgba(16, 29, 53, 0.45);
	}

	/* Luz azul de marca alrededor del borde del plan destacado. */
	.landing-card-neon {
		box-shadow:
			16px 16px 34px #b7c1d5,
			-16px -16px 34px #ffffff,
			0 28px 48px -26px rgba(16, 29, 53, 0.38),
			0 0 0 1px rgba(0, 43, 127, 0.16),
			0 0 16px rgba(0, 43, 127, 0.2),
			0 0 38px rgba(0, 43, 127, 0.1);
	}

	@media (hover: hover) and (pointer: fine) {
		.landing-card:not(.landing-card-open):hover {
			transform: translateY(-4px);
			box-shadow:
				22px 22px 44px #b7c1d5,
				-22px -22px 44px #ffffff,
				0 34px 56px -28px rgba(16, 29, 53, 0.45);
		}

		.landing-card-neon:not(.landing-card-open):hover {
			transform: translateY(-4px);
			box-shadow:
				22px 22px 44px #b7c1d5,
				-22px -22px 44px #ffffff,
				0 34px 56px -28px rgba(16, 29, 53, 0.45),
				0 0 0 1px rgba(0, 43, 127, 0.2),
				0 0 20px rgba(0, 43, 127, 0.28),
				0 0 46px rgba(0, 43, 127, 0.14);
		}
	}

	.landing-card:active {
		box-shadow:
			var(--neu-inset-sm),
			0 12px 24px -22px rgba(16, 29, 53, 0.5);
	}

	/* Transición compartida: relieve y aparición usan la misma propiedad.
	   `reveal-init`/`reveal-in` las agrega la acción en el cliente. */
	:global(.reveal-init),
	.landing-card {
		transition:
			box-shadow 0.28s ease,
			transform 0.38s ease,
			opacity 0.55s ease;
	}

	:global(.reveal-init) {
		opacity: 0;
		transform: translateY(16px);
	}

	:global(.reveal-in) {
		opacity: 1;
		transform: none;
	}

	@media (max-width: 639px) {
		:global(.reveal-init) {
			transform: translateY(9px);
		}
	}

	/* Entrada inicial del hero, escalonada. */
	.hero-rise {
		animation: hero-rise 0.65s ease both;
	}

	.hero-d1 {
		animation-delay: 0.08s;
	}

	.hero-d2 {
		animation-delay: 0.16s;
	}

	.hero-d3 {
		animation-delay: 0.24s;
	}

	.hero-d4 {
		animation-delay: 0.32s;
	}

	@keyframes hero-rise {
		from {
			opacity: 0;
			transform: translateY(18px);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	/* Preferencia de movimiento reducido: todo queda estático e inmediato. */
	@media (prefers-reduced-motion: reduce) {
		:global(.reveal-init),
		:global(.reveal-in),
		.hero-rise,
		.landing-card,
		.landing-card-open,
		.landing-card:hover,
		.landing-card:active,
		.landing-card-neon:not(.landing-card-open):hover {
			opacity: 1;
			transform: none;
			transition: none;
			animation: none;
		}
	}
</style>
