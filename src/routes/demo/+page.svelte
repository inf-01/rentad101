<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from '$lib/components/Icon.svelte';
	import SiteHeader from '$lib/components/SiteHeader.svelte';
	import SiteFooter from '$lib/components/SiteFooter.svelte';
	import { AVISO_PROFESIONAL } from '$lib/aviso-profesional';
	import {
		ENTRADAS_CERO,
		construirBorradorD101,
		crc,
		entradasEjemplo,
		identificacionEjemplo,
		identificacionVacia,
		type EntradasD101,
		type IdentificacionD101,
		type TipoContribuyente
	} from '$lib/d101';
	import { exportarBorradorD101, nombreArchivoD101 } from '$lib/excel-export';
	import { descargarPlantillaD101, importarPlantillaD101 } from '$lib/plantilla-d101';
	import { auth } from '$lib/auth.svelte';
	import { getSupabase } from '$lib/supabase';

	type ClaveNumerica = {
		[K in keyof EntradasD101]: EntradasD101[K] extends number ? K : never;
	}[keyof EntradasD101];

	interface CampoNumero {
		casilla: string;
		campo: ClaveNumerica;
		label: string;
	}

	const PASOS = [
		{ n: 1, titulo: 'Identificación', desc: 'Contribuyente y periodo' },
		{ n: 2, titulo: 'Balance', desc: 'Activos y pasivos' },
		{ n: 3, titulo: 'Resultados', desc: 'Ingresos y costos' },
		{ n: 4, titulo: 'Impuesto', desc: 'Tarifa y liquidación' },
		{ n: 5, titulo: 'Validar', desc: 'Revisión y Excel' }
	];

	const CAMPOS_ACTIVOS: CampoNumero[] = [
		{ casilla: '20', campo: 'efectivo', label: 'Efectivo, bancos, inversiones transitorias, documentos y cuentas por cobrar' },
		{ casilla: '21', campo: 'acciones', label: 'Acciones y aportes en sociedades' },
		{ casilla: '22', campo: 'inventarios', label: 'Inventarios' },
		{ casilla: '23', campo: 'activosFijos', label: 'Activos fijos, descontada la depreciación acumulada' }
	];

	const CAMPOS_INGRESOS: CampoNumero[] = [
		{ casilla: '27', campo: 'ventaBienes', label: 'Venta de bienes y servicios, excepto servicios profesionales' },
		{ casilla: '28', campo: 'serviciosProfesionales', label: 'Servicios profesionales y honorarios' },
		{ casilla: '29', campo: 'comisiones', label: 'Comisiones' },
		{ casilla: '30', campo: 'ingresosIntereses', label: 'Interés y rendimientos financieros' },
		{ casilla: '31', campo: 'dividendos', label: 'Dividendos y participaciones' },
		{ casilla: '32', campo: 'alquileres', label: 'Alquileres' },
		{ casilla: '33', campo: 'otrosIngresos', label: 'Otros ingresos diferentes a los anteriores' },
		{ casilla: '34', campo: 'ingresosNoGravables', label: 'Ingresos no gravables' }
	];

	const CAMPOS_COSTOS: CampoNumero[] = [
		{ casilla: '36', campo: 'inventarioInicial', label: 'Inventario inicial' },
		{ casilla: '37', campo: 'compras', label: 'Compras' },
		{ casilla: '38', campo: 'inventarioFinal', label: 'Inventario final' },
		{ casilla: '40', campo: 'gastosFinancieros', label: 'Intereses y gastos financieros' },
		{ casilla: '41', campo: 'gastosAdministrativos', label: 'Gastos de ventas y administrativos' },
		{ casilla: '42', campo: 'depreciacion', label: 'Depreciaciones, amortización y agotamiento' },
		{ casilla: '43', campo: 'aportePensiones', label: 'Aporte a pensiones complementarias (máximo 10 % de la renta bruta)' },
		{ casilla: '44', campo: 'otrosGastos', label: 'Otros costos, gastos y deducciones permitidos por ley' }
	];

	const CAMPOS_EXONERACIONES: CampoNumero[] = [
		{ casilla: '50', campo: 'exoneracionTuristica', label: 'Exoneración contrato turístico' },
		{ casilla: '51', campo: 'exoneracionZonaFranca', label: 'Exoneración zona franca' },
		{ casilla: '52', campo: 'exoneracionExportacion', label: 'Exoneración contrato de exportación' },
		{ casilla: '53', campo: 'exoneracionOtros', label: 'Exoneración otros conceptos' }
	];

	const CAMPOS_CREDITOS: CampoNumero[] = [
		{ casilla: '55', campo: 'creditoTurismo', label: 'Crédito por inversión contrato turismo' },
		{ casilla: '56', campo: 'creditoProduccion', label: 'Crédito por inversión contrato producción' },
		{ casilla: '57', campo: 'creditoForestal', label: 'Crédito por inversión contrato forestal' },
		{ casilla: '58', campo: 'creditosFamiliares', label: 'Créditos familiares (solo personas físicas)' },
		{ casilla: '59', campo: 'otrosCreditos', label: 'Otros créditos' }
	];

	const CAMPOS_RETENCIONES: CampoNumero[] = [
		{ casilla: '63', campo: 'retenciones2', label: 'Retenciones 2 %' },
		{ casilla: '64', campo: 'otrasRetenciones', label: 'Otras retenciones' },
		{ casilla: '65', campo: 'pagosParciales', label: 'Pagos parciales' }
	];

	let paso = $state(1);
	let ident = $state<IdentificacionD101>(identificacionVacia());
	let entradas = $state<EntradasD101>({ ...ENTRADAS_CERO });
	let aviso = $state('');
	let esEjemplo = $state(false);
	let modoManual = $state(false);
	let importando = $state(false);
	let importado = $state(0);
	let errorImportacion = $state('');

	let revision = $state({
		responsabilidad: false,
		identificacion: false,
		periodo: false,
		cifras: false,
		alertas: false
	});
	let nombreContador = $state('');
	let colegiado = $state('');
	let validadoEn = $state<Date | null>(null);

	let exportando = $state(false);
	let exportado = $state(false);
	let errorExportacion = $state('');
	let guardando = $state(false);
	let guardadoId = $state('');
	let errorGuardado = $state('');

	onMount(async () => {
		await auth.init();
		const nombrePerfil = auth.perfil?.nombre?.trim();
		if (!nombreContador && nombrePerfil) nombreContador = nombrePerfil;
	});

	const borrador = $derived(construirBorradorD101(ident, entradas));
	const errores = $derived(borrador.alertas.filter((a) => a.nivel === 'error'));
	const alertas = $derived(borrador.alertas.filter((a) => a.nivel !== 'info'));
	const revisionCompleta = $derived(
		revision.responsabilidad &&
			revision.identificacion &&
			revision.periodo &&
			revision.cifras &&
			revision.alertas
	);
	const confirmaciones = $derived(Object.values(revision).filter(Boolean).length);
	const validado = $derived(
		revisionCompleta &&
			nombreContador.trim().length > 0 &&
			colegiado.trim().length > 0 &&
			errores.length === 0
	);

	// Cualquier cambio en los datos invalida la firma anterior del contador.
	$effect(() => {
		JSON.stringify(ident);
		JSON.stringify(entradas);
		revision = {
			responsabilidad: false,
			identificacion: false,
			periodo: false,
			cifras: false,
			alertas: false
		};
		validadoEn = null;
	});

	const nombreArchivo = $derived(nombreArchivoD101(borrador));

	function identificacionLista(): boolean {
		if (!ident.empresa.trim() || !ident.cedula.trim()) {
			aviso = 'Completa el nombre y la cédula del contribuyente.';
			return false;
		}
		if (!/^\d{4}$/.test(ident.periodo)) {
			aviso = 'El periodo fiscal debe ser un año de cuatro dígitos.';
			return false;
		}
		return true;
	}

	function irA(n: number): void {
		if (n >= 2 && !identificacionLista()) return;
		if (n === 5 && errores.length > 0) {
			aviso = 'Corrige los errores del borrador antes de validar.';
			return;
		}
		aviso = '';
		paso = n;
	}

	function cambiarTipo(): void {
		entradas.tarifa = ident.tipo === 'sociedad' ? 30 : 0;
		entradas.impuestoManual = null;
		modoManual = false;
	}

	function alternarManual(): void {
		entradas.impuestoManual = modoManual ? 0 : null;
	}

	function cargarEjemplo(): void {
		ident = identificacionEjemplo();
		entradas = entradasEjemplo();
		esEjemplo = true;
		modoManual = false;
		aviso = '';
		paso = 4;
	}

	function reiniciar(): void {
		ident = identificacionVacia();
		entradas = { ...ENTRADAS_CERO };
		esEjemplo = false;
		modoManual = false;
		aviso = '';
		importado = 0;
		errorImportacion = '';
		exportado = false;
		errorExportacion = '';
		guardadoId = '';
		errorGuardado = '';
		paso = 1;
	}

	async function importar(evento: Event): Promise<void> {
		const input = evento.currentTarget as HTMLInputElement;
		const archivo = input.files?.[0];
		if (!archivo) return;
		importando = true;
		errorImportacion = '';
		aviso = '';
		try {
			const resultado = await importarPlantillaD101(archivo, ident);
			ident = resultado.identificacion;
			entradas = resultado.entradas;
			modoManual = entradas.impuestoManual !== null;
			importado = resultado.casillasLeidas;
			esEjemplo = false;
			paso = 4;
		} catch (error) {
			errorImportacion = error instanceof Error ? error.message : 'No pudimos importar el archivo.';
		} finally {
			importando = false;
			input.value = '';
		}
	}

	function traducirErrorGuardado(mensaje: string): string {
		const texto = mensaje.toLowerCase();
		if (texto.includes('límite de empresas')) {
			return 'Tu plan ya llegó al máximo de empresas. Mejora tu plan para guardar otra.';
		}
		if (texto.includes('duplicate key')) {
			return 'Ese borrador ya existe para esta empresa y periodo.';
		}
		return 'No pudimos guardar el borrador. Intenta de nuevo.';
	}

	async function guardarBorrador(): Promise<void> {
		if (!validado || !auth.autenticado) return;
		const usuario = auth.usuario;
		if (!usuario) return;

		guardando = true;
		errorGuardado = '';
		guardadoId = '';

		try {
			const sb = getSupabase();
			const cedulaLimpia = ident.cedula.trim();
			const empresaLimpia = ident.empresa.trim();

			const { data: existente } = await sb
				.from('empresas')
				.select('id')
				.eq('cedula', cedulaLimpia)
				.maybeSingle();

			let empresaId: string | null = existente?.id ?? null;

			if (!empresaId) {
				const limite = auth.plan?.limite_empresas ?? null;
				if (limite !== null) {
					const usadas = await auth.contarEmpresas();
					if (usadas >= limite) {
						errorGuardado = `Tu plan permite ${limite} empresas. Mejora tu plan para guardar otra.`;
						return;
					}
				}

				const { data: nueva, error: errorEmpresa } = await sb
					.from('empresas')
					.insert({ usuario_id: usuario.id, nombre: empresaLimpia, cedula: cedulaLimpia })
					.select('id')
					.single();

				if (errorEmpresa) {
					errorGuardado = traducirErrorGuardado(errorEmpresa.message);
					return;
				}
				empresaId = nueva?.id ?? null;
			}

			const { data: declaracion, error } = await sb
				.from('declaraciones')
				.insert({
					usuario_id: usuario.id,
					empresa_id: empresaId,
					empresa_nombre: empresaLimpia,
					cedula: cedulaLimpia,
					periodo: ident.periodo,
					tipo_contribuyente: ident.tipo,
					numero_declaracion: ident.numeroDeclaracion,
					datos: JSON.parse(JSON.stringify({ identificacion: ident, entradas })),
					total_activo: borrador.calculo.c24,
					total_pasivo: entradas.totalPasivos,
					capital_neto: borrador.calculo.c26,
					renta_bruta: borrador.calculo.c35,
					renta_neta: borrador.calculo.c46,
					impuesto_determinado: borrador.calculo.c47,
					total_deuda: borrador.calculo.c85,
					estado: 'validado',
					validado_por: nombreContador.trim(),
					colegiado: colegiado.trim(),
					validado_en: new Date().toISOString()
				})
				.select('id')
				.single();

			if (error) {
				errorGuardado = traducirErrorGuardado(error.message);
				return;
			}
			guardadoId = declaracion.id as string;
		} catch {
			errorGuardado = 'No pudimos guardar el borrador. Revisa tu conexión e intenta de nuevo.';
		} finally {
			guardando = false;
		}
	}

	async function descargarExcel(): Promise<void> {
		if (!validado) return;
		exportando = true;
		exportado = false;
		errorExportacion = '';
		try {
			await exportarBorradorD101(borrador, {
				nombreContador: nombreContador.trim(),
				colegiado: colegiado.trim(),
				fechaValidacion: validadoEn
					? validadoEn.toLocaleString('es-CR', { dateStyle: 'medium', timeStyle: 'short' })
					: undefined,
				confirmaciones: { ...revision }
			});
			exportado = true;
		} catch {
			errorExportacion = 'No se pudo generar el Excel. Revisa la conexión e intenta de nuevo.';
		} finally {
			exportando = false;
		}
	}

	function continuarAValidacion(): void {
		if (errores.length > 0) {
			aviso = 'Corrige los errores del borrador antes de validar.';
			return;
		}
		validadoEn = new Date();
		irA(5);
	}
</script>

<svelte:head>
	<title>Demo — Cierre Fiscal y Borrador de Renta (D-101)</title>
	<meta
		name="description"
		content="Arma el borrador D-101 con activos, pasivos, ingresos, costos y cálculo del impuesto sobre la renta."
	/>
</svelte:head>

<SiteHeader />

<main id="contenido" class="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div>
			<span class="inline-flex items-center gap-2 rounded-full bg-warn-soft px-3 py-1 text-xs font-semibold text-warn">
				<Icon name="info" size={14} />
				Modo demostración
			</span>
			<h1 class="mt-3 text-2xl font-semibold leading-tight tracking-tight text-ink sm:text-3xl">
				Cierre Fiscal y Borrador de Renta (D-101)
			</h1>
			<p class="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
				Ordena las casillas del formulario, calcula los totales y descarga un borrador para
				revisión profesional. Nada de lo que escribes se sube al servidor.
			</p>
		</div>
		<button type="button" class="btn btn-secondary" onclick={reiniciar}>
			<Icon name="refresh" size={16} />
			Reiniciar
		</button>
	</div>

	<!-- Progreso -->
	<ol class="mt-6 grid gap-2 sm:grid-cols-5">
		{#each PASOS as p (p.n)}
			<li>
				<button
					type="button"
					class="w-full rounded-xl border px-3 py-2 text-left transition-colors {paso === p.n
						? 'border-accent bg-accent-soft'
						: 'border-line bg-surface hover:border-line-strong'}"
					onclick={() => irA(p.n)}
					aria-current={paso === p.n ? 'step' : undefined}
				>
					<span class="flex items-center gap-2">
						<span
							class="tabular inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[0.7rem] font-bold {paso === p.n
								? 'bg-accent text-white'
								: 'bg-surface-sunk text-muted'}"
						>
							{p.n}
						</span>
						<span class="text-sm font-semibold text-ink">{p.titulo}</span>
					</span>
					<span class="mt-0.5 block pl-8 text-[0.7rem] text-muted">{p.desc}</span>
				</button>
			</li>
		{/each}
	</ol>

	{#if aviso}
		<div class="mt-4 flex items-start gap-2 rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn" role="alert">
			<Icon name="alertTriangle" size={17} class="mt-0.5 shrink-0" />
			<p>{aviso}</p>
		</div>
	{/if}

	<!-- Paso 1 -->
	{#if paso === 1}
		<section class="card mt-6 px-6 py-7">
			<div class="flex items-start gap-3">
				<span class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
					<Icon name="building" size={20} />
				</span>
				<div>
					<h2 class="text-lg font-semibold text-ink">Identificación del contribuyente</h2>
					<p class="mt-1 text-sm text-muted">
						Datos de las casillas 01 a 06. El periodo es el año que se declara.
					</p>
				</div>
			</div>

			<div class="mt-6 grid gap-4 sm:grid-cols-2">
				<label class="block">
					<span class="field-label">Tipo de contribuyente</span>
					<select class="field mt-1.5" bind:value={ident.tipo} onchange={cambiarTipo}>
						<option value="sociedad">Sociedad (tarifa sugerida 30 %)</option>
						<option value="persona">Persona física (tarifa editable)</option>
					</select>
				</label>
				<label class="block">
					<span class="field-label">Periodo fiscal (año)</span>
					<input
						class="field mt-1.5 tabular"
						type="number"
						min="2000"
						max="2100"
						placeholder="2025"
						bind:value={ident.periodo}
					/>
				</label>
				<label class="block">
					<span class="field-label">Nombre o razón social</span>
					<input class="field mt-1.5" type="text" placeholder="Comercial Ejemplo S.A." bind:value={ident.empresa} />
				</label>
				<label class="block">
					<span class="field-label">Cédula</span>
					<input class="field mt-1.5" type="text" placeholder="3-101-123456" bind:value={ident.cedula} />
				</label>
				<label class="block">
					<span class="field-label">Número de declaración (casilla 01)</span>
					<input class="field mt-1.5" type="text" placeholder="01" bind:value={ident.numeroDeclaracion} />
				</label>
				<label class="block">
					<span class="field-label">Declaración que corrige (casilla 05, opcional)</span>
					<input class="field mt-1.5" type="text" placeholder="Solo si es rectificativa" bind:value={ident.numeroCorreccion} />
				</label>
			</div>

			<div class="mt-6 flex flex-wrap items-center justify-between gap-3">
				<button type="button" class="btn btn-secondary" onclick={cargarEjemplo}>
					<Icon name="spreadsheet" size={16} />
					Cargar datos de ejemplo
				</button>
				<button type="button" class="btn btn-primary" onclick={() => irA(2)}>
					Continuar
					<Icon name="arrowRight" size={16} />
				</button>
			</div>
		</section>

		<section class="card mt-4 px-6 py-6">
			<div class="flex flex-wrap items-start justify-between gap-3">
				<div class="flex items-start gap-3">
					<span class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
						<Icon name="upload" size={20} />
					</span>
					<div>
						<h2 class="text-base font-semibold text-ink">Importar desde plantilla Excel</h2>
						<p class="mt-1 text-sm text-muted">
							Descarga la plantilla, llena solo las casillas de entrada y súbela aquí.
						</p>
					</div>
				</div>
				<button type="button" class="btn btn-secondary" onclick={descargarPlantillaD101} disabled={importando}>
					<Icon name="download" size={16} />
					Descargar plantilla
				</button>
			</div>

			<label class="sunk mt-4 flex cursor-pointer items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm">
				<span class="flex items-center gap-2 text-ink-soft">
					<Icon name="file" size={18} />
					{importando ? 'Leyendo archivo…' : 'Subir plantilla .xlsx'}
				</span>
				<span class="btn btn-primary btn-sm">Elegir archivo</span>
				<input class="sr-only" type="file" accept=".xlsx" onchange={importar} disabled={importando} />
			</label>
			{#if importado > 0}
				<p class="mt-3 text-sm text-ok">
					Se importaron {importado} casillas. Revisa los datos antes de continuar.
				</p>
			{/if}
			{#if errorImportacion}
				<div class="mt-3 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
					{errorImportacion}
				</div>
			{/if}
		</section>
	{/if}

	<!-- Paso 2 -->
	{#if paso === 2}
		<section class="card mt-6 px-6 py-7">
			<div class="flex items-start gap-3">
				<span class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
					<Icon name="coins" size={20} />
				</span>
				<div>
					<h2 class="text-lg font-semibold text-ink">I. Activos y pasivos</h2>
					<p class="mt-1 text-sm text-muted">Casillas 20 a 26. Los totales se calculan solos.</p>
				</div>
			</div>

			<div class="mt-6 grid gap-4 sm:grid-cols-2">
				{#each CAMPOS_ACTIVOS as campo (campo.casilla)}
					<label class="block">
						<span class="field-label flex items-start gap-2">
							<span class="tabular mt-0.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.7rem] font-bold text-accent">{campo.casilla}</span>
							<span>{campo.label}</span>
						</span>
						<input class="field tabular mt-1.5 text-right" type="number" step="0.01" bind:value={entradas[campo.campo]} />
					</label>
				{/each}
				<label class="block">
					<span class="field-label flex items-start gap-2">
						<span class="tabular mt-0.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.7rem] font-bold text-accent">25</span>
						<span>Total pasivos</span>
					</span>
					<input class="field tabular mt-1.5 text-right" type="number" step="0.01" bind:value={entradas.totalPasivos} />
				</label>
			</div>

			<div class="mt-5 grid gap-3 sm:grid-cols-2">
				<div class="sunk rounded-xl px-4 py-3">
					<p class="text-xs font-semibold uppercase tracking-wide text-muted">Casilla 24 · Total activo neto</p>
					<p class="tabular mt-1 text-lg font-bold text-ink">{crc(borrador.calculo.c24)}</p>
				</div>
				<div class="sunk rounded-xl px-4 py-3">
					<p class="text-xs font-semibold uppercase tracking-wide text-muted">Casilla 26 · Capital neto</p>
					<p class="tabular mt-1 text-lg font-bold {borrador.calculo.c26 < 0 ? 'text-danger' : 'text-ink'}">
						{crc(borrador.calculo.c26)}
					</p>
				</div>
			</div>

			<div class="mt-6 flex flex-wrap items-center justify-between gap-3">
				<button type="button" class="btn btn-secondary" onclick={() => irA(1)}>
					<Icon name="arrowLeft" size={16} />
					Volver
				</button>
				<button type="button" class="btn btn-primary" onclick={() => irA(3)}>
					Continuar
					<Icon name="arrowRight" size={16} />
				</button>
			</div>
		</section>
	{/if}

	<!-- Paso 3 -->
	{#if paso === 3}
		<section class="card mt-6 px-6 py-7">
			<div class="flex items-start gap-3">
				<span class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
					<Icon name="file" size={20} />
				</span>
				<div>
					<h2 class="text-lg font-semibold text-ink">II. Ingresos</h2>
					<p class="mt-1 text-sm text-muted">Casillas 27 a 35. La renta bruta se calcula con estos datos.</p>
				</div>
			</div>

			<div class="mt-6 grid gap-4 sm:grid-cols-2">
				{#each CAMPOS_INGRESOS as campo (campo.casilla)}
					<label class="block">
						<span class="field-label flex items-start gap-2">
							<span class="tabular mt-0.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.7rem] font-bold text-accent">{campo.casilla}</span>
							<span>{campo.label}</span>
						</span>
						<input class="field tabular mt-1.5 text-right" type="number" step="0.01" bind:value={entradas[campo.campo]} />
					</label>
				{/each}
			</div>

			<div class="sunk mt-5 rounded-xl px-4 py-3">
				<p class="text-xs font-semibold uppercase tracking-wide text-muted">Casilla 35 · Total renta bruta</p>
				<p class="tabular mt-1 text-lg font-bold text-ink">{crc(borrador.calculo.c35)}</p>
				<p class="mt-1 text-xs text-muted">Suma de las casillas 27 a 33, menos la 34.</p>
			</div>
		</section>

		<section class="card mt-4 px-6 py-7">
			<div class="flex items-start gap-3">
				<span class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
					<Icon name="calculator" size={20} />
				</span>
				<div>
					<h2 class="text-lg font-semibold text-ink">III. Costos, gastos y deducciones</h2>
					<p class="mt-1 text-sm text-muted">Casillas 36 a 46. El costo de ventas y la renta neta se calculan solos.</p>
				</div>
			</div>

			<div class="mt-6 grid gap-4 sm:grid-cols-2">
				{#each CAMPOS_COSTOS as campo (campo.casilla)}
					<label class="block">
						<span class="field-label flex items-start gap-2">
							<span class="tabular mt-0.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.7rem] font-bold text-accent">{campo.casilla}</span>
							<span>{campo.label}</span>
						</span>
						<input class="field tabular mt-1.5 text-right" type="number" step="0.01" bind:value={entradas[campo.campo]} />
					</label>
				{/each}
			</div>

			<div class="mt-5 grid gap-3 sm:grid-cols-3">
				<div class="sunk rounded-xl px-4 py-3">
					<p class="text-xs font-semibold uppercase tracking-wide text-muted">Casilla 39 · Costo de ventas</p>
					<p class="tabular mt-1 text-base font-bold text-ink">{crc(borrador.calculo.c39)}</p>
				</div>
				<div class="sunk rounded-xl px-4 py-3">
					<p class="text-xs font-semibold uppercase tracking-wide text-muted">Casilla 45 · Total costos</p>
					<p class="tabular mt-1 text-base font-bold text-ink">{crc(borrador.calculo.c45)}</p>
				</div>
				<div class="sunk rounded-xl px-4 py-3">
					<p class="text-xs font-semibold uppercase tracking-wide text-muted">Casilla 46 · Renta neta</p>
					<p class="tabular mt-1 text-base font-bold {borrador.calculo.c46 < 0 ? 'text-danger' : 'text-accent'}">
						{crc(borrador.calculo.c46)}
					</p>
				</div>
			</div>

			<div class="mt-6 flex flex-wrap items-center justify-between gap-3">
				<button type="button" class="btn btn-secondary" onclick={() => irA(2)}>
					<Icon name="arrowLeft" size={16} />
					Volver
				</button>
				<button type="button" class="btn btn-primary" onclick={() => irA(4)}>
					Continuar
					<Icon name="arrowRight" size={16} />
				</button>
			</div>
		</section>
	{/if}

	<!-- Paso 4 -->
	{#if paso === 4}
		<section class="card mt-6 px-6 py-7">
			<div class="flex items-start gap-3">
				<span class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
					<Icon name="percent" size={20} />
				</span>
				<div>
					<h2 class="text-lg font-semibold text-ink">IV. Base imponible y tarifa</h2>
					<p class="mt-1 text-sm text-muted">
						Casillas 46 bis a 49. La tarifa la confirma el contador; para sociedades se sugiere 30 %.
					</p>
				</div>
			</div>

			<div class="mt-6 grid gap-4 sm:grid-cols-3">
				<label class="block">
					<span class="field-label flex items-start gap-2">
						<span class="tabular mt-0.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.7rem] font-bold text-accent">46</span>
						<span>Renta neta (calculada)</span>
					</span>
					<input class="field tabular mt-1.5 text-right font-semibold" type="text" readonly value={crc(borrador.calculo.c46)} />
				</label>
				<label class="block">
					<span class="field-label flex items-start gap-2">
						<span class="tabular mt-0.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.7rem] font-bold text-accent">46 bis</span>
						<span>Monto no sujeto al impuesto al salario</span>
					</span>
					<input class="field tabular mt-1.5 text-right" type="number" step="0.01" bind:value={entradas.montoNoSujeto46bis} />
				</label>
				<label class="block">
					<span class="field-label flex items-start gap-2">
						<span class="tabular mt-0.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.7rem] font-bold text-accent">%</span>
						<span>Tarifa del impuesto</span>
					</span>
					<input class="field tabular mt-1.5 text-right" type="number" step="0.01" min="0" max="100" bind:value={entradas.tarifa} />
				</label>
			</div>

			<div class="mt-4 rounded-xl bg-accent-soft px-4 py-3 text-xs leading-relaxed text-accent" role="note">
				<p>
					La casilla 46 bis es informativa y no altera el cálculo automático. Para personas físicas,
					escriba la tarifa que corresponda o use el importe manual de la casilla 47.
				</p>
			</div>

			<div class="mt-4 flex flex-wrap items-center gap-3">
				<label class="flex items-center gap-2 text-sm text-ink-soft">
					<input type="checkbox" class="h-4 w-4 accent-[#002b7f]" bind:checked={modoManual} onchange={alternarManual} />
					Usar importe manual en la casilla 47
				</label>
				{#if modoManual}
					<input class="field tabular w-48 text-right" type="number" step="0.01" bind:value={entradas.impuestoManual} />
				{/if}
			</div>
			{#if entradas.impuestoManual === null && entradas.tarifa <= 0}
				<p class="mt-2 text-xs text-warn">Defina una tarifa mayor que cero o active el importe manual.</p>
			{/if}

			<div class="mt-3 grid gap-4 sm:grid-cols-2">
				<label class="block">
					<span class="field-label flex items-start gap-2">
						<span class="tabular mt-0.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.7rem] font-bold text-accent">48</span>
						<span>Impuesto extraordinario Ley 8343</span>
					</span>
					<input class="field tabular mt-1.5 text-right" type="number" step="0.01" bind:value={entradas.impuestoExtraordinario} />
				</label>
				<div class="sunk rounded-xl px-4 py-3">
					<p class="text-xs font-semibold uppercase tracking-wide text-muted">Casilla 47 · Impuesto</p>
					<p class="tabular mt-1 text-base font-bold text-ink">{crc(borrador.calculo.c47)}</p>
					<p class="mt-1 text-xs text-muted">
						{modoManual ? 'Importe manual' : `Renta neta × ${entradas.tarifa} %`}
					</p>
				</div>
			</div>
		</section>

		<section class="card mt-4 px-6 py-7">
			<h2 class="text-lg font-semibold text-ink">V. Exoneraciones y créditos</h2>
			<p class="mt-1 text-sm text-muted">Casillas 50 a 60. Si no aplica ninguna, déjalas en cero.</p>

			<h3 class="mt-5 text-sm font-semibold text-ink-soft">Exoneraciones</h3>
			<div class="mt-3 grid gap-4 sm:grid-cols-2">
				{#each CAMPOS_EXONERACIONES as campo (campo.casilla)}
					<label class="block">
						<span class="field-label flex items-start gap-2">
							<span class="tabular mt-0.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.7rem] font-bold text-accent">{campo.casilla}</span>
							<span>{campo.label}</span>
						</span>
						<input class="field tabular mt-1.5 text-right" type="number" step="0.01" bind:value={entradas[campo.campo]} />
					</label>
				{/each}
			</div>

			<div class="sunk mt-4 rounded-xl px-4 py-3">
				<p class="text-xs font-semibold uppercase tracking-wide text-muted">Casilla 54 · Impuesto después de exoneraciones</p>
				<p class="tabular mt-1 text-base font-bold text-ink">{crc(borrador.calculo.c54)}</p>
			</div>

			<h3 class="mt-6 text-sm font-semibold text-ink-soft">Créditos</h3>
			<div class="mt-3 grid gap-4 sm:grid-cols-2">
				{#each CAMPOS_CREDITOS as campo (campo.casilla)}
					<label class="block">
						<span class="field-label flex items-start gap-2">
							<span class="tabular mt-0.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.7rem] font-bold text-accent">{campo.casilla}</span>
							<span>{campo.label}</span>
						</span>
						<input class="field tabular mt-1.5 text-right" type="number" step="0.01" bind:value={entradas[campo.campo]} />
					</label>
				{/each}
			</div>

			<div class="sunk mt-4 rounded-xl px-4 py-3">
				<p class="text-xs font-semibold uppercase tracking-wide text-muted">Casilla 60 · Impuesto del periodo</p>
				<p class="tabular mt-1 text-base font-bold text-ink">{crc(borrador.calculo.c60)}</p>
				<p class="mt-1 text-xs text-muted">Casilla 54 menos la suma de las casillas 55 a 59. Si el resultado es negativo, se aplica cero.</p>
			</div>
		</section>

		<section class="card mt-4 px-6 py-7">
			<h2 class="text-lg font-semibold text-ink">VI. Retenciones y liquidación de la deuda</h2>
			<p class="mt-1 text-sm text-muted">Casillas 61 a 66 y 82 a 85.</p>

			<div class="mt-5 grid gap-4 sm:grid-cols-2">
				<label class="block">
					<span class="field-label flex items-start gap-2">
						<span class="tabular mt-0.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.7rem] font-bold text-accent">61</span>
						<span>Descuento por presentación y pago electrónico</span>
					</span>
					<input class="field tabular mt-1.5 text-right" type="number" step="0.01" bind:value={entradas.descuentoPresentacion} />
				</label>
				{#each CAMPOS_RETENCIONES as campo (campo.casilla)}
					<label class="block">
						<span class="field-label flex items-start gap-2">
							<span class="tabular mt-0.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.7rem] font-bold text-accent">{campo.casilla}</span>
							<span>{campo.label}</span>
						</span>
						<input class="field tabular mt-1.5 text-right" type="number" step="0.01" bind:value={entradas[campo.campo]} />
					</label>
				{/each}
				<label class="block">
					<span class="field-label flex items-start gap-2">
						<span class="tabular mt-0.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.7rem] font-bold text-accent">82</span>
						<span>Intereses</span>
					</span>
					<input class="field tabular mt-1.5 text-right" type="number" step="0.01" bind:value={entradas.intereses82} />
				</label>
				<label class="block">
					<span class="field-label flex items-start gap-2">
						<span class="tabular mt-0.5 rounded-md bg-accent-soft px-1.5 py-0.5 text-[0.7rem] font-bold text-accent">84</span>
						<span>Compensar con crédito a favor</span>
					</span>
					<input class="field tabular mt-1.5 text-right" type="number" step="0.01" bind:value={entradas.compensarCredito} />
				</label>
			</div>

			<div class="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
				<div class="sunk rounded-xl px-4 py-3">
					<p class="text-xs font-semibold uppercase tracking-wide text-muted">62 · Impuesto con descuento</p>
					<p class="tabular mt-1 text-base font-bold text-ink">{crc(borrador.calculo.c62)}</p>
				</div>
				<div class="sunk rounded-xl px-4 py-3">
					<p class="text-xs font-semibold uppercase tracking-wide text-muted">66 · Impuesto neto</p>
					<p class="tabular mt-1 text-base font-bold text-ink">{crc(borrador.calculo.c66)}</p>
				</div>
				<div class="sunk rounded-xl px-4 py-3">
					<p class="text-xs font-semibold uppercase tracking-wide text-muted">83 · Total deuda</p>
					<p class="tabular mt-1 text-base font-bold text-ink">{crc(borrador.calculo.c83)}</p>
				</div>
				<div class="rounded-xl bg-accent-soft px-4 py-3">
					<p class="text-xs font-semibold uppercase tracking-wide text-accent">85 · Total a pagar</p>
					<p class="tabular mt-1 text-lg font-bold text-accent">{crc(borrador.calculo.c85)}</p>
				</div>
			</div>

			{#if errores.length > 0}
				<div class="mt-5 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
					<p class="font-semibold">Hay {errores.length} error(es) que impiden validar:</p>
					<ul class="mt-1.5 space-y-1">
						{#each errores as error (error.mensaje)}
							<li>• {error.mensaje}</li>
						{/each}
					</ul>
				</div>
			{/if}

			<div class="mt-6 flex flex-wrap items-center justify-between gap-3">
				<button type="button" class="btn btn-secondary" onclick={() => irA(3)}>
					<Icon name="arrowLeft" size={16} />
					Volver
				</button>
				<button type="button" class="btn btn-primary" onclick={continuarAValidacion} disabled={errores.length > 0}>
					Continuar a validación
					<Icon name="arrowRight" size={16} />
				</button>
			</div>
		</section>

		{#if alertas.length > 0}
			<section class="card mt-4 px-6 py-6">
				<h2 class="text-base font-semibold text-ink">Revisiones sugeridas</h2>
				<ul class="mt-3 space-y-2">
					{#each alertas as alerta (alerta.mensaje)}
						<li class="flex items-start gap-2 text-sm {alerta.nivel === 'error' ? 'text-danger' : 'text-warn'}">
							<Icon name={alerta.nivel === 'error' ? 'alertCircle' : 'alertTriangle'} size={16} class="mt-0.5 shrink-0" />
							<span>{alerta.mensaje}</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	{/if}

	<!-- Paso 5 -->
	{#if paso === 5}
		<section class="card mt-6 px-6 py-7">
			<div class="flex items-start gap-3">
				<span class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
					<Icon name="scale" size={20} />
				</span>
				<div>
					<h2 class="text-lg font-semibold text-ink">Validación profesional obligatoria</h2>
					<p class="mt-1 text-sm text-muted">
						Marca las cinco confirmaciones y deja tus datos. Sin esto no se exporta ni se guarda como validado.
					</p>
				</div>
			</div>

			<div class="mt-5 flex items-start gap-3 rounded-xl bg-accent-soft px-4 py-3 text-sm leading-relaxed text-accent" role="note">
				<Icon name="info" size={18} class="mt-0.5 shrink-0" />
				<p>{AVISO_PROFESIONAL}</p>
			</div>

			<div class="mt-5 grid gap-4 sm:grid-cols-2">
				<label class="block">
					<span class="field-label">Nombre del contador</span>
					<input class="field mt-1.5" type="text" placeholder="Nombre y apellidos" bind:value={nombreContador} />
				</label>
				<label class="block">
					<span class="field-label">Número de colegiado</span>
					<input class="field mt-1.5" type="text" placeholder="CPA / CPI" bind:value={colegiado} />
				</label>
			</div>

			<fieldset class="mt-5">
				<legend class="field-label">Confirmaciones del contador</legend>
				<div class="mt-2 space-y-2.5">
					<label class="flex items-start gap-3 rounded-xl border border-line bg-surface-sunk/60 px-4 py-3 text-sm leading-relaxed text-ink-soft">
						<input class="mt-0.5 h-4 w-4 shrink-0 accent-[#002b7f]" type="checkbox" bind:checked={revision.responsabilidad} />
						<span>
							<strong class="font-semibold text-ink">Asumo la responsabilidad profesional.</strong>
							Entiendo que la herramienta es un asistente de cálculo y que la revisión, aprobación y firma final corresponden al profesional en contabilidad.
						</span>
					</label>
					<label class="flex items-start gap-3 rounded-xl border border-line bg-surface-sunk/60 px-4 py-3 text-sm leading-relaxed text-ink-soft">
						<input class="mt-0.5 h-4 w-4 shrink-0 accent-[#002b7f]" type="checkbox" bind:checked={revision.identificacion} />
						<span>La empresa y la cédula corresponden al contribuyente que voy a declarar.</span>
					</label>
					<label class="flex items-start gap-3 rounded-xl border border-line bg-surface-sunk/60 px-4 py-3 text-sm leading-relaxed text-ink-soft">
						<input class="mt-0.5 h-4 w-4 shrink-0 accent-[#002b7f]" type="checkbox" bind:checked={revision.periodo} />
						<span>El periodo fiscal es el correcto.</span>
					</label>
					<label class="flex items-start gap-3 rounded-xl border border-line bg-surface-sunk/60 px-4 py-3 text-sm leading-relaxed text-ink-soft">
						<input class="mt-0.5 h-4 w-4 shrink-0 accent-[#002b7f]" type="checkbox" bind:checked={revision.cifras} />
						<span>Revisé activos, pasivos, ingresos, costos y la renta neta contra la contabilidad.</span>
					</label>
					<label class="flex items-start gap-3 rounded-xl border border-line bg-surface-sunk/60 px-4 py-3 text-sm leading-relaxed text-ink-soft">
						<input class="mt-0.5 h-4 w-4 shrink-0 accent-[#002b7f]" type="checkbox" bind:checked={revision.alertas} />
						<span>Revisé las exoneraciones, créditos, retenciones y las alertas del borrador.</span>
					</label>
				</div>
			</fieldset>

			<p class="mt-3 text-xs text-muted">{confirmaciones} de 5 confirmaciones completadas.</p>

			{#if errores.length > 0}
				<div class="mt-5 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
					<p class="font-semibold">No se puede validar todavía:</p>
					<ul class="mt-1.5 space-y-1">
						{#each errores as error (error.mensaje)}
							<li>• {error.mensaje}</li>
						{/each}
					</ul>
				</div>
			{/if}

			<div class="mt-6 flex flex-wrap items-center justify-between gap-3">
				<button type="button" class="btn btn-secondary" onclick={() => irA(4)}>
					<Icon name="arrowLeft" size={16} />
					Volver
				</button>
				<button type="button" class="btn btn-primary" onclick={descargarExcel} disabled={!validado || exportando}>
					{#if exportando}
						Generando Excel…
					{:else}
						<Icon name="download" size={16} />
						Descargar borrador Excel
					{/if}
				</button>
			</div>
			{#if revisionCompleta && (!nombreContador.trim() || !colegiado.trim())}
				<p class="mt-3 text-right text-xs text-warn">Completa el nombre y el número de colegiado para continuar.</p>
			{:else if !revisionCompleta}
				<p class="mt-3 text-right text-xs text-muted">Faltan confirmaciones para habilitar la exportación.</p>
			{/if}
		</section>

		{#if validado}
			<section class="card mt-4 px-6 py-6">
				<div class="rounded-xl bg-ok-soft px-4 py-3 text-sm text-ok">
					<p class="font-semibold">Validación profesional registrada</p>
					<p class="mt-1 text-xs">
						{nombreContador} · colegiado {colegiado}{#if validadoEn} · {validadoEn.toLocaleString('es-CR', {
							dateStyle: 'medium',
							timeStyle: 'short'
						})}{/if}
					</p>
					<p class="mt-1 text-xs">
						Activo {crc(borrador.calculo.c24)} · Renta neta {crc(borrador.calculo.c46)} · Impuesto {crc(borrador.calculo.c47)} · Total a pagar {crc(borrador.calculo.c85)}
					</p>
				</div>

				{#if exportado}
					<div class="mt-4 flex items-start gap-3 rounded-xl bg-ok-soft px-4 py-3 text-sm text-ok" role="status">
						<Icon name="checkCircle" size={18} class="mt-0.5 shrink-0" />
						<p>Excel descargado. Revisa tu carpeta de descargas: <span class="font-semibold">{nombreArchivo}</span>.</p>
					</div>
				{/if}
				{#if errorExportacion}
					<div class="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{errorExportacion}</div>
				{/if}

				{#if auth.configurado}
					<div class="mt-5 rounded-2xl border border-line-strong bg-surface-sunk px-5 py-4">
						{#if !auth.autenticado}
							<div class="flex flex-wrap items-center justify-between gap-3">
								<div>
									<p class="text-sm font-semibold text-ink">¿Quieres guardar este borrador?</p>
									<p class="mt-1 text-xs text-muted">Crea una cuenta gratis y quedará en tu historial para la próxima vez.</p>
								</div>
								<div class="flex flex-wrap gap-2">
									<a href="/login" class="btn btn-secondary">Iniciar sesión</a>
									<a href="/register?plan=basic" class="btn btn-primary">Crear cuenta</a>
								</div>
							</div>
						{:else if guardadoId}
							<div class="flex flex-wrap items-center justify-between gap-3">
								<p class="flex items-center gap-2 text-sm font-semibold text-ok">
									<Icon name="checkCircle" size={18} />
									Borrador guardado en tu historial
								</p>
								<a href="/historial" class="btn btn-secondary">Ver mi historial</a>
							</div>
						{:else}
							<div class="flex flex-wrap items-center justify-between gap-3">
								<div>
									<p class="text-sm font-semibold text-ink">Guardar en mi historial</p>
									<p class="mt-1 text-xs text-muted">
										{auth.nombre ? auth.nombre + ' · ' : ''}{ident.empresa} · periodo {ident.periodo}
									</p>
								</div>
								<button type="button" class="btn btn-primary" onclick={guardarBorrador} disabled={guardando}>
									{#if guardando}
										Guardando…
									{:else}
										<Icon name="save" size={16} />
										Guardar borrador validado
									{/if}
								</button>
							</div>
						{/if}
						{#if errorGuardado}
							<p class="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger" role="alert">{errorGuardado}</p>
						{/if}
					</div>
				{/if}
			</section>
		{/if}

		<section class="card mt-4 px-6 py-6">
			<h2 class="text-base font-semibold text-ink">Resumen del borrador</h2>
			<div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
				<div class="sunk rounded-xl px-4 py-3">
					<p class="text-xs text-muted">Contribuyente</p>
					<p class="mt-1 text-sm font-semibold text-ink">{ident.empresa || '—'}</p>
					<p class="text-xs text-muted">{ident.cedula || '—'} · periodo {ident.periodo || '—'}</p>
				</div>
				<div class="sunk rounded-xl px-4 py-3">
					<p class="text-xs text-muted">Renta bruta (35)</p>
					<p class="tabular mt-1 text-sm font-semibold text-ink">{crc(borrador.calculo.c35)}</p>
				</div>
				<div class="sunk rounded-xl px-4 py-3">
					<p class="text-xs text-muted">Renta neta (46)</p>
					<p class="tabular mt-1 text-sm font-semibold text-ink">{crc(borrador.calculo.c46)}</p>
				</div>
				<div class="sunk rounded-xl px-4 py-3">
					<p class="text-xs text-muted">Impuesto (47)</p>
					<p class="tabular mt-1 text-sm font-semibold text-ink">{crc(borrador.calculo.c47)}</p>
				</div>
				<div class="sunk rounded-xl px-4 py-3">
					<p class="text-xs text-muted">Total deuda (83)</p>
					<p class="tabular mt-1 text-sm font-semibold text-ink">{crc(borrador.calculo.c83)}</p>
				</div>
				<div class="rounded-xl bg-accent-soft px-4 py-3">
					<p class="text-xs text-accent">Total a pagar (85)</p>
					<p class="tabular mt-1 text-sm font-bold text-accent">{crc(borrador.calculo.c85)}</p>
				</div>
			</div>
		</section>
	{/if}

	{#if esEjemplo}
		<p class="mt-4 text-xs text-muted">
			Estás viendo datos de ejemplo. Reemplázalos con la contabilidad real antes de validar.
		</p>
	{/if}
</main>

<SiteFooter />
