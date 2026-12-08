/**
 * Plantilla Excel del borrador D-101.
 *
 * El contador descarga la plantilla, llena únicamente las casillas de entrada
 * y la vuelve a subir. Las casillas calculadas no se digitan: las resuelve la
 * aplicación. Así se evita adivinar el formato de un Excel cualquiera.
 */

import type { EntradasD101, IdentificacionD101, TipoContribuyente } from './d101';
import { ENTRADAS_CERO, numeroSeguro } from './d101';

type CeldaPlantilla =
	| string
	| number
	| null
	| {
			value: string | number;
			fontWeight?: 'bold';
			fontSize?: number;
			textColor?: string;
			backgroundColor?: string;
			align?: 'center';
	  };
type Fila = CeldaPlantilla[];

interface DefinicionCasilla {
	casilla: string;
	campo: keyof EntradasD101;
	descripcion: string;
}

const CASILLAS: DefinicionCasilla[] = [
	{ casilla: '20', campo: 'efectivo', descripcion: 'Efectivo, bancos, inversiones transitorias, documentos y cuentas por cobrar' },
	{ casilla: '21', campo: 'acciones', descripcion: 'Acciones y aportes en sociedades' },
	{ casilla: '22', campo: 'inventarios', descripcion: 'Inventarios' },
	{ casilla: '23', campo: 'activosFijos', descripcion: 'Activos fijos (descontada la depreciación acumulada)' },
	{ casilla: '25', campo: 'totalPasivos', descripcion: 'Total pasivos' },
	{ casilla: '27', campo: 'ventaBienes', descripcion: 'Venta de bienes y servicios, excepto servicios profesionales' },
	{ casilla: '28', campo: 'serviciosProfesionales', descripcion: 'Servicios profesionales y honorarios' },
	{ casilla: '29', campo: 'comisiones', descripcion: 'Comisiones' },
	{ casilla: '30', campo: 'ingresosIntereses', descripcion: 'Interés y rendimientos financieros' },
	{ casilla: '31', campo: 'dividendos', descripcion: 'Dividendos y participaciones' },
	{ casilla: '32', campo: 'alquileres', descripcion: 'Alquileres' },
	{ casilla: '33', campo: 'otrosIngresos', descripcion: 'Otros ingresos diferentes a los anteriores' },
	{ casilla: '34', campo: 'ingresosNoGravables', descripcion: 'Ingresos no gravables' },
	{ casilla: '36', campo: 'inventarioInicial', descripcion: 'Inventario inicial' },
	{ casilla: '37', campo: 'compras', descripcion: 'Compras' },
	{ casilla: '38', campo: 'inventarioFinal', descripcion: 'Inventario final' },
	{ casilla: '40', campo: 'gastosFinancieros', descripcion: 'Intereses y gastos financieros' },
	{ casilla: '41', campo: 'gastosAdministrativos', descripcion: 'Gastos de ventas y administrativos' },
	{ casilla: '42', campo: 'depreciacion', descripcion: 'Depreciaciones, amortización y agotamiento' },
	{ casilla: '43', campo: 'aportePensiones', descripcion: 'Aporte a regímenes voluntarios de pensiones complementarias' },
	{ casilla: '44', campo: 'otrosGastos', descripcion: 'Otros costos, gastos y deducciones permitidos por ley' },
	{ casilla: '46 bis', campo: 'montoNoSujeto46bis', descripcion: 'Monto no sujeto aplicado al impuesto al salario (acumulado anual)' },
	{ casilla: '47', campo: 'impuestoManual', descripcion: 'Impuesto sobre la renta manual (opcional: si se deja vacío se calcula con la tarifa)' },
	{ casilla: '48', campo: 'impuestoExtraordinario', descripcion: 'Impuesto extraordinario sobre la renta, Ley 8343' },
	{ casilla: '50', campo: 'exoneracionTuristica', descripcion: 'Exoneración contrato turístico' },
	{ casilla: '51', campo: 'exoneracionZonaFranca', descripcion: 'Exoneración zona franca' },
	{ casilla: '52', campo: 'exoneracionExportacion', descripcion: 'Exoneración contrato de exportación' },
	{ casilla: '53', campo: 'exoneracionOtros', descripcion: 'Exoneración otros conceptos' },
	{ casilla: '55', campo: 'creditoTurismo', descripcion: 'Crédito por inversión contrato turismo' },
	{ casilla: '56', campo: 'creditoProduccion', descripcion: 'Crédito por inversión contrato producción' },
	{ casilla: '57', campo: 'creditoForestal', descripcion: 'Crédito por inversión contrato forestal' },
	{ casilla: '58', campo: 'creditosFamiliares', descripcion: 'Créditos familiares (solo personas físicas)' },
	{ casilla: '59', campo: 'otrosCreditos', descripcion: 'Otros créditos' },
	{ casilla: '61', campo: 'descuentoPresentacion', descripcion: 'Descuento por presentación y pago electrónico' },
	{ casilla: '63', campo: 'retenciones2', descripcion: 'Retenciones 2 %' },
	{ casilla: '64', campo: 'otrasRetenciones', descripcion: 'Otras retenciones' },
	{ casilla: '65', campo: 'pagosParciales', descripcion: 'Pagos parciales' },
	{ casilla: '82', campo: 'intereses82', descripcion: 'Intereses' },
	{ casilla: '84', campo: 'compensarCredito', descripcion: 'Solicito compensar con crédito a mi favor' }
];

function estiloTitulo() {
	return { fontWeight: 'bold' as const, fontSize: 15, textColor: '#101D35' };
}

function estiloSeccion() {
	return {
		fontWeight: 'bold' as const,
		fontSize: 11,
		textColor: '#002B7F',
		backgroundColor: '#E2E9F7'
	};
}

function estiloEncabezado() {
	return {
		fontWeight: 'bold' as const,
		textColor: '#FFFFFF',
		backgroundColor: '#002B7F',
		align: 'center' as const
	};
}

/** Construye las filas de la plantilla (función pura, se prueba aparte). */
export function filasPlantillaD101(): Fila[] {
	const filas: Fila[] = [];
	filas.push([{ value: 'Plantilla D-101 — Cierre Fiscal y Borrador de Renta', ...estiloTitulo() }]);
	filas.push(['Llene únicamente la columna Valor de las casillas de entrada. Las casillas calculadas se resuelven en la app.']);
	filas.push(['No cambie los números de casilla: la aplicación los usa para importar los datos.']);
	filas.push([]);
	filas.push([{ value: 'IDENTIFICACIÓN', ...estiloSeccion() }]);
	filas.push([{ value: 'Dato', ...estiloEncabezado() }, { value: 'Valor', ...estiloEncabezado() }]);
	filas.push(['Declaración N°', '01']);
	filas.push(['Periodo (año)', '']);
	filas.push(['Cédula', '']);
	filas.push(['Nombre o razón social', '']);
	filas.push(['Tipo de contribuyente', 'Sociedad']);
	filas.push(['Declaración que corrige', '']);
	filas.push([]);
	filas.push([{ value: 'CASILLAS DE ENTRADA', ...estiloSeccion() }]);
	filas.push([
		{ value: 'Casilla', ...estiloEncabezado() },
		{ value: 'Descripción', ...estiloEncabezado() },
		{ value: 'Valor CRC', ...estiloEncabezado() }
	]);
	for (const definicion of CASILLAS) {
		filas.push([
			definicion.casilla,
			definicion.descripcion,
			definicion.campo === 'impuestoManual' ? null : 0
		]);
	}
	filas.push(['Tarifa %', 'Tarifa aplicada a la casilla 47 (ejemplo: 30 para sociedades)', 30]);
	filas.push([]);
	filas.push([
		'Casillas calculadas por la app (no las digite): 24, 26, 35, 39, 45, 46, 49, 54, 60, 62, 66, 83 y 85.'
	]);
	return filas;
}

/** Descarga la plantilla en el navegador. */
export async function descargarPlantillaD101(): Promise<void> {
	const { default: writeXlsxFile } = await import('write-excel-file/browser');
	await writeXlsxFile(
		[
			{
				sheet: 'D-101',
				data: filasPlantillaD101(),
				columns: [{ width: 16 }, { width: 76 }, { width: 20 }]
			}
		],
		{ fontFamily: 'Arial', fontSize: 10, worker: false }
	).toFile('Plantilla_D101.xlsx');
}

function clave(valor: unknown): string {
	return String(valor ?? '').trim().toLowerCase();
}

export interface ResultadoImportacionD101 {
	identificacion: IdentificacionD101;
	entradas: EntradasD101;
	casillasLeidas: number;
}

/**
 * Lee la plantilla llenada y devuelve los datos del borrador.
 * Lanza un Error con un mensaje en español si el archivo no es la plantilla.
 */
export async function importarPlantillaD101(
	archivo: File,
	identificacionActual: IdentificacionD101
): Promise<ResultadoImportacionD101> {
	const { default: readXlsxFile } = await import('read-excel-file');
	let filas: unknown[][];
	try {
		filas = (await readXlsxFile(archivo)) as unknown[][];
	} catch {
		throw new Error('No pudimos leer el archivo. Asegúrate de que sea un Excel .xlsx de la plantilla.');
	}

	const identificacion: IdentificacionD101 = { ...identificacionActual };
	const entradas: EntradasD101 = { ...ENTRADAS_CERO, impuestoManual: null };
	let casillasLeidas = 0;
	let esPlantilla = false;

	for (const fila of filas) {
		const primera = clave(fila[0]);
		const segunda = fila[1];
		const tercera = fila[2];

		if (primera === 'casilla') esPlantilla = true;

		if (primera === 'declaración n°' || primera === 'declaracion n°' || primera === 'declaración n') {
			identificacion.numeroDeclaracion = String(segunda ?? '').trim() || '01';
			continue;
		}
		if (primera.startsWith('periodo')) {
			const anio = String(segunda ?? '').trim();
			if (/^\d{4}$/.test(anio)) identificacion.periodo = anio;
			continue;
		}
		if (primera === 'cédula' || primera === 'cedula') {
			identificacion.cedula = String(segunda ?? '').trim();
			continue;
		}
		if (primera.startsWith('nombre o razón social') || primera.startsWith('nombre o razon social')) {
			identificacion.empresa = String(segunda ?? '').trim();
			continue;
		}
		if (primera.startsWith('tipo de contribuyente')) {
			const tipo = clave(segunda);
			identificacion.tipo = tipo.includes('persona') ? 'persona' : 'sociedad';
			continue;
		}
		if (primera.startsWith('declaración que corrige') || primera.startsWith('declaracion que corrige')) {
			identificacion.numeroCorreccion = String(segunda ?? '').trim();
			continue;
		}
		if (primera.startsWith('tarifa')) {
			entradas.tarifa = numeroSeguro(tercera);
			continue;
		}

		const definicion = CASILLAS.find((item) => clave(item.casilla) === primera);
		if (!definicion) continue;
		const valor = tercera === null || tercera === undefined || tercera === '' ? null : numeroSeguro(tercera);
		if (definicion.campo === 'impuestoManual') {
			entradas.impuestoManual = valor;
		} else {
			(entradas[definicion.campo] as number) = valor ?? 0;
		}
		casillasLeidas += 1;
	}

	if (!esPlantilla && casillasLeidas === 0) {
		throw new Error('El archivo no parece la plantilla D-101. Descarga la plantilla y vuelve a intentarlo.');
	}

	return { identificacion, entradas, casillasLeidas };
}

/** Convierte el texto del selector de tipo en el tipo interno. */
export function tipoDesdeTexto(valor: string): TipoContribuyente {
	return valor.toLowerCase().includes('persona') ? 'persona' : 'sociedad';
}
