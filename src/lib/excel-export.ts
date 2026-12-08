/**
 * Exportación del borrador D-101 a Excel (.xlsx).
 *
 * El archivo se arma en el navegador y se descarga sin subir datos al servidor.
 * Tres pestañas: borrador D-101, detalle de cálculo y validación/notas.
 */

import { AVISO_PROFESIONAL } from './aviso-profesional';
import {
	calcularD101,
	crc,
	formatoNumero,
	type AlertaD101,
	type BorradorD101
} from './d101';

type EstiloCelda = {
	fontWeight?: 'bold';
	fontSize?: number;
	textColor?: string;
	backgroundColor?: string;
	align?: 'left' | 'center' | 'right';
	alignVertical?: 'top' | 'center' | 'bottom';
	wrap?: boolean;
	columnSpan?: number;
	rowSpan?: number;
	borderColor?: string;
	borderStyle?: 'thin' | 'medium' | 'thick' | 'double' | 'dashed' | 'dotted';
	format?: string;
};

interface CeldaObjeto {
	value?: string | number | boolean | Date;
	type?: StringConstructor | NumberConstructor | BooleanConstructor | DateConstructor | 'Formula';
	format?: string;
}

type CeldaObjetoConEstilo = CeldaObjeto & EstiloCelda;

export type CeldaExcel = string | number | null | undefined | CeldaObjetoConEstilo;
export type FilaExcel = CeldaExcel[];

export interface HojaExcel {
	nombre: string;
	data: FilaExcel[];
	columnas: number[];
}

export interface ValidacionD101 {
	nombreContador: string;
	colegiado: string;
	fecha: string;
	confirmaciones: {
		responsabilidad: boolean;
		identificacion: boolean;
		periodo: boolean;
		cifras: boolean;
		alertas: boolean;
	};
}

export interface DatosExportacionD101 {
	nombreContador?: string;
	colegiado?: string;
	fechaValidacion?: string;
	confirmaciones?: ValidacionD101['confirmaciones'];
}

const ESTILO_TITULO: EstiloCelda = {
	fontWeight: 'bold',
	fontSize: 16,
	textColor: '#101D35'
};

const ESTILO_SUBTITULO: EstiloCelda = {
	fontWeight: 'bold',
	fontSize: 11,
	textColor: '#33415C'
};

const ESTILO_SECCION: EstiloCelda = {
	fontWeight: 'bold',
	fontSize: 11,
	textColor: '#002B7F',
	backgroundColor: '#E2E9F7',
	borderColor: '#D2DAE8',
	borderStyle: 'thin'
};

const ESTILO_ENCABEZADO: EstiloCelda = {
	fontWeight: 'bold',
	textColor: '#FFFFFF',
	backgroundColor: '#002B7F',
	align: 'center',
	alignVertical: 'center',
	wrap: true,
	borderColor: '#D2DAE8',
	borderStyle: 'thin'
};

const ESTILO_ETIQUETA: EstiloCelda = {
	fontWeight: 'bold',
	textColor: '#33415C'
};

const ESTILO_TOTAL: EstiloCelda = {
	fontWeight: 'bold',
	textColor: '#101D35',
	backgroundColor: '#EAEFF6',
	borderColor: '#D2DAE8',
	borderStyle: 'thin'
};

const ESTILO_CALCULADA: EstiloCelda = {
	fontWeight: 'bold',
	textColor: '#002B7F',
	backgroundColor: '#F4F7FB',
	borderColor: '#D2DAE8',
	borderStyle: 'thin'
};

const ESTILO_MONEDA: EstiloCelda = {
	align: 'right',
	format: '#,##0.00'
};

const ESTILO_MONEDA_TOTAL: EstiloCelda = {
	...ESTILO_MONEDA,
	...ESTILO_TOTAL
};

const ESTILO_AVISO: EstiloCelda = {
	textColor: '#8A5300',
	backgroundColor: '#FDF3E2',
	wrap: true,
	alignVertical: 'top'
};

const ESTILO_NOTA: EstiloCelda = {
	textColor: '#5A6A85',
	wrap: true,
	alignVertical: 'top'
};

const ESTILO_ERROR: EstiloCelda = {
	textColor: '#B00020',
	backgroundColor: '#FDECEE',
	wrap: true,
	alignVertical: 'top'
};

function texto(valor: string, estilo: EstiloCelda = {}): CeldaObjetoConEstilo {
	return { value: valor, type: String, ...estilo };
}

function numero(valor: number, estilo: EstiloCelda = {}): CeldaObjetoConEstilo {
	return { value: valor, type: Number, format: '#,##0.00', ...estilo };
}

function filaCombinada(valor: string, columnas: number, estilo: EstiloCelda = {}): FilaExcel {
	return [
		{ ...texto(valor, estilo), columnSpan: columnas },
		...Array<null>(columnas - 1).fill(null)
	];
}

const COLUMNAS = 4;

function filaCasilla(
	casilla: string,
	descripcion: string,
	valor: number,
	calculada: boolean,
	nota = ''
): FilaExcel {
	return [
		texto(casilla, { ...ESTILO_ETIQUETA, align: 'center' }),
		texto(descripcion),
		numero(valor, calculada ? { ...ESTILO_MONEDA_TOTAL, ...ESTILO_CALCULADA } : ESTILO_MONEDA),
		texto(nota, ESTILO_NOTA)
	];
}

function filaEncabezado(): FilaExcel {
	return [
		texto('Casilla', ESTILO_ENCABEZADO),
		texto('Descripción', ESTILO_ENCABEZADO),
		texto('Valor CRC', ESTILO_ENCABEZADO),
		texto('Observación', ESTILO_ENCABEZADO)
	];
}

export function nombreArchivoD101(borrador: BorradorD101): string {
	const empresa =
		(borrador.identificacion.empresa || 'Contribuyente')
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.replace(/[^a-zA-Z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '')
			.slice(0, 40) || 'Contribuyente';
	const periodo = /^\d{4}$/.test(borrador.identificacion.periodo)
		? borrador.identificacion.periodo
		: 'periodo';
	return `D101_${empresa}_${periodo}.xlsx`;
}

function construirBorrador(borrador: BorradorD101, datos: DatosExportacionD101): FilaExcel[] {
	const filas: FilaExcel[] = [];
	const { identificacion, entradas, calculo } = borrador;

	filas.push(filaCombinada('Borrador D-101 — Impuesto sobre la Renta', COLUMNAS, ESTILO_TITULO));
	filas.push([]);
	filas.push(
		filaCombinada(
			'ASISTENTE DE CÁLCULO — BORRADOR. Requiere revisión y aprobación de un profesional en contabilidad.',
			COLUMNAS,
			ESTILO_AVISO
		)
	);
	filas.push([]);

	filas.push(filaCombinada('IDENTIFICACIÓN', COLUMNAS, ESTILO_SECCION));
	filas.push([texto('Declaración N°', ESTILO_ETIQUETA), texto(identificacion.numeroDeclaracion || '—'), null, null]);
	filas.push([texto('Periodo (año)', ESTILO_ETIQUETA), texto(identificacion.periodo || '—'), null, null]);
	filas.push([texto('Cédula', ESTILO_ETIQUETA), texto(identificacion.cedula || '—'), null, null]);
	filas.push([texto('Nombre o razón social', ESTILO_ETIQUETA), texto(identificacion.empresa || '—'), null, null]);
	filas.push([
		texto('Tipo de contribuyente', ESTILO_ETIQUETA),
		texto(identificacion.tipo === 'persona' ? 'Persona física' : 'Sociedad'),
		null,
		null
	]);
	if (identificacion.numeroCorreccion.trim()) {
		filas.push([
			texto('Declaración que corrige', ESTILO_ETIQUETA),
			texto(identificacion.numeroCorreccion),
			null,
			null
		]);
	}
	filas.push([
		texto('Revisado por', ESTILO_ETIQUETA),
		texto(
			datos.nombreContador
				? `${datos.nombreContador}${datos.colegiado ? ` — colegiado ${datos.colegiado}` : ''}`
				: 'Pendiente de validación profesional'
		),
		null,
		null
	]);
	if (datos.fechaValidacion) {
		filas.push([texto('Fecha de validación', ESTILO_ETIQUETA), texto(datos.fechaValidacion), null, null]);
	}
	filas.push([]);

	filas.push(filaCombinada('I. ACTIVOS Y PASIVOS', COLUMNAS, ESTILO_SECCION));
	filas.push(filaEncabezado());
	filas.push(filaCasilla('20', 'Efectivo, bancos, inversiones transitorias, documentos y cuentas por cobrar', entradas.efectivo, false));
	filas.push(filaCasilla('21', 'Acciones y aportes en sociedades', entradas.acciones, false));
	filas.push(filaCasilla('22', 'Inventarios', entradas.inventarios, false));
	filas.push(filaCasilla('23', 'Activos fijos (descontada la depreciación acumulada)', entradas.activosFijos, false));
	filas.push(filaCasilla('24', 'Total activo neto (20 + 21 + 22 + 23)', calculo.c24, true, 'Calculada'));
	filas.push(filaCasilla('25', 'Total pasivos', entradas.totalPasivos, false));
	filas.push(filaCasilla('26', 'Capital neto (24 − 25)', calculo.c26, true, 'Calculada'));
	filas.push([]);

	filas.push(filaCombinada('II. INGRESOS', COLUMNAS, ESTILO_SECCION));
	filas.push(filaEncabezado());
	filas.push(filaCasilla('27', 'Venta de bienes y servicios, excepto servicios profesionales', entradas.ventaBienes, false));
	filas.push(filaCasilla('28', 'Servicios profesionales y honorarios', entradas.serviciosProfesionales, false));
	filas.push(filaCasilla('29', 'Comisiones', entradas.comisiones, false));
	filas.push(filaCasilla('30', 'Interés y rendimientos financieros', entradas.ingresosIntereses, false));
	filas.push(filaCasilla('31', 'Dividendos y participaciones', entradas.dividendos, false));
	filas.push(filaCasilla('32', 'Alquileres', entradas.alquileres, false));
	filas.push(filaCasilla('33', 'Otros ingresos diferentes a los anteriores', entradas.otrosIngresos, false));
	filas.push(filaCasilla('34', 'Ingresos no gravables', entradas.ingresosNoGravables, false));
	filas.push(
		filaCasilla('35', 'Total renta bruta (27 a 33, menos 34)', calculo.c35, true, 'Calculada')
	);
	filas.push([]);

	filas.push(filaCombinada('III. COSTOS, GASTOS Y DEDUCCIONES', COLUMNAS, ESTILO_SECCION));
	filas.push(filaEncabezado());
	filas.push(filaCasilla('36', 'Inventario inicial', entradas.inventarioInicial, false));
	filas.push(filaCasilla('37', 'Compras', entradas.compras, false));
	filas.push(filaCasilla('38', 'Inventario final', entradas.inventarioFinal, false));
	filas.push(
		filaCasilla('39', 'Costo de ventas (36 + 37 − 38)', calculo.c39, true, 'Calculada')
	);
	filas.push(filaCasilla('40', 'Intereses y gastos financieros', entradas.gastosFinancieros, false));
	filas.push(filaCasilla('41', 'Gastos de ventas y administrativos', entradas.gastosAdministrativos, false));
	filas.push(filaCasilla('42', 'Depreciaciones, amortización y agotamiento', entradas.depreciacion, false));
	filas.push(
		filaCasilla(
			'43',
			'Aporte a regímenes voluntarios de pensiones complementarias (máximo 10 % renta bruta)',
			entradas.aportePensiones,
			false
		)
	);
	filas.push(filaCasilla('44', 'Otros costos, gastos y deducciones permitidos por ley', entradas.otrosGastos, false));
	filas.push(
		filaCasilla('45', 'Total costos, gastos y deducciones (39 a 44)', calculo.c45, true, 'Calculada')
	);
	filas.push([]);

	filas.push(filaCombinada('IV. BASE IMPONIBLE Y TARIFA', COLUMNAS, ESTILO_SECCION));
	filas.push(filaEncabezado());
	filas.push(filaCasilla('46', 'Renta neta (35 − 45)', calculo.c46, true, 'Calculada'));
	filas.push(
		filaCasilla(
			'46 bis',
			'Monto no sujeto aplicado al impuesto al salario (acumulado anual)',
			entradas.montoNoSujeto46bis,
			false,
			'Informativa: no altera el cálculo automático'
		)
	);
	filas.push([
		texto('Tarifa', ESTILO_ETIQUETA),
		texto('Tarifa aplicada a la casilla 47'),
		{
			value: entradas.tarifa > 0 ? `${formatoNumero(entradas.tarifa)} %` : 'Sin definir',
			type: String,
			align: 'right'
		},
		texto(
			entradas.impuestoManual !== null
				? 'Casilla 47 ingresada manualmente'
				: 'Tarifa definida por el contador',
			ESTILO_NOTA
		)
	]);
	filas.push(
		filaCasilla(
			'47',
			'Impuesto sobre la renta (renta neta por tarifa del impuesto)',
			calculo.c47,
			entradas.impuestoManual === null,
			entradas.impuestoManual === null ? 'Calculada' : 'Manual'
		)
	);
	filas.push(
		filaCasilla('48', 'Impuesto extraordinario sobre la renta, Ley 8343', entradas.impuestoExtraordinario, false)
	);
	filas.push(filaCasilla('49', 'Subtotal impuesto ordinario y extraordinario (47 + 48)', calculo.c49, true, 'Calculada'));
	filas.push([]);

	filas.push(filaCombinada('V. EXONERACIONES, CRÉDITOS Y LIQUIDACIÓN', COLUMNAS, ESTILO_SECCION));
	filas.push(filaEncabezado());
	filas.push(filaCasilla('50', 'Exoneración contrato turístico', entradas.exoneracionTuristica, false));
	filas.push(filaCasilla('51', 'Exoneración zona franca', entradas.exoneracionZonaFranca, false));
	filas.push(filaCasilla('52', 'Exoneración contrato de exportación', entradas.exoneracionExportacion, false));
	filas.push(filaCasilla('53', 'Exoneración otros conceptos', entradas.exoneracionOtros, false));
	filas.push(
		filaCasilla('54', 'Impuesto sobre la renta después de exoneraciones (49 − 50 a 53)', calculo.c54, true, 'Calculada')
	);
	filas.push(filaCasilla('55', 'Crédito por inversión contrato turismo', entradas.creditoTurismo, false));
	filas.push(filaCasilla('56', 'Crédito por inversión contrato producción', entradas.creditoProduccion, false));
	filas.push(filaCasilla('57', 'Crédito por inversión contrato forestal', entradas.creditoForestal, false));
	filas.push(filaCasilla('58', 'Créditos familiares (solo personas físicas)', entradas.creditosFamiliares, false));
	filas.push(filaCasilla('59', 'Otros créditos', entradas.otrosCreditos, false));
	filas.push(
		filaCasilla('60', 'Impuesto del periodo (54 − 55 a 59; si es negativo, cero)', calculo.c60, true, 'Calculada')
	);
	filas.push(filaCasilla('61', 'Descuento por presentación y pago electrónico', entradas.descuentoPresentacion, false));
	filas.push(
		filaCasilla('62', 'Impuesto del periodo en caso de rebajar descuento (60 − 61)', calculo.c62, true, 'Calculada')
	);
	filas.push([]);

	filas.push(filaCombinada('VI. RETENCIONES Y LIQUIDACIÓN DE LA DEUDA', COLUMNAS, ESTILO_SECCION));
	filas.push(filaEncabezado());
	filas.push(filaCasilla('63', 'Retenciones 2 %', entradas.retenciones2, false));
	filas.push(filaCasilla('64', 'Otras retenciones', entradas.otrasRetenciones, false));
	filas.push(filaCasilla('65', 'Pagos parciales', entradas.pagosParciales, false));
	filas.push(
		filaCasilla('66', 'Total impuesto neto (60 − 61 − 63 a 65)', calculo.c66, true, 'Calculada')
	);
	filas.push(filaCasilla('82', 'Intereses', entradas.intereses82, false));
	filas.push(filaCasilla('83', 'Total deuda tributaria (66 + 82)', calculo.c83, true, 'Calculada'));
	filas.push(filaCasilla('84', 'Solicito compensar con crédito a mi favor', entradas.compensarCredito, false));
	filas.push(filaCasilla('85', 'Total deuda a pagar (83 − 84)', calculo.c85, true, 'Calculada'));
	filas.push([]);

	filas.push(filaCombinada('AVISO PROFESIONAL', COLUMNAS, ESTILO_SECCION));
	filas.push(filaCombinada(AVISO_PROFESIONAL, COLUMNAS, ESTILO_AVISO));

	return filas;
}

function construirDetalle(borrador: BorradorD101): FilaExcel[] {
	const filas: FilaExcel[] = [];
	const { calculo, entradas } = borrador;

	filas.push(filaCombinada('Detalle de cálculo del borrador D-101', COLUMNAS, ESTILO_TITULO));
	filas.push(filaCombinada(AVISO_PROFESIONAL, COLUMNAS, ESTILO_NOTA));
	filas.push([]);
	filas.push(
		filaCombinada(
			'Cada fila muestra la fórmula aplicada y el resultado. Las casillas calculadas no se digitaron: salen de los datos de entrada.',
			COLUMNAS,
			ESTILO_NOTA
		)
	);
	filas.push([]);
	filas.push([
		texto('Casilla', ESTILO_ENCABEZADO),
		texto('Fórmula', ESTILO_ENCABEZADO),
		texto('Resultado', ESTILO_ENCABEZADO),
		texto('Detalle de componentes', ESTILO_ENCABEZADO)
	]);

	const filasCalculo: Array<[string, string, number, string]> = [
		['24', '20 + 21 + 22 + 23', calculo.c24, `${crc(entradas.efectivo)} + ${crc(entradas.acciones)} + ${crc(entradas.inventarios)} + ${crc(entradas.activosFijos)}`],
		['26', '24 − 25', calculo.c26, `${crc(calculo.c24)} − ${crc(entradas.totalPasivos)}`],
		['35', '27 + 28 + 29 + 30 + 31 + 32 + 33 − 34', calculo.c35, `${crc(entradas.ventaBienes)} + ${crc(entradas.serviciosProfesionales)} + ${crc(entradas.comisiones)} + ${crc(entradas.ingresosIntereses)} + ${crc(entradas.dividendos)} + ${crc(entradas.alquileres)} + ${crc(entradas.otrosIngresos)} − ${crc(entradas.ingresosNoGravables)}`],
		['39', '36 + 37 − 38', calculo.c39, `${crc(entradas.inventarioInicial)} + ${crc(entradas.compras)} − ${crc(entradas.inventarioFinal)}`],
		['45', '39 + 40 + 41 + 42 + 43 + 44', calculo.c45, `${crc(calculo.c39)} + ${crc(entradas.gastosFinancieros)} + ${crc(entradas.gastosAdministrativos)} + ${crc(entradas.depreciacion)} + ${crc(entradas.aportePensiones)} + ${crc(entradas.otrosGastos)}`],
		['46', '35 − 45', calculo.c46, `${crc(calculo.c35)} − ${crc(calculo.c45)}`],
		['47', entradas.impuestoManual !== null ? 'Importe manual' : '46 × tarifa %', calculo.c47, entradas.impuestoManual !== null ? 'Ingresado por el contador' : `${crc(calculo.c46)} × ${formatoNumero(entradas.tarifa)} %`],
		['49', '47 + 48', calculo.c49, `${crc(calculo.c47)} + ${crc(entradas.impuestoExtraordinario)}`],
		['54', '49 − (50 + 51 + 52 + 53)', calculo.c54, `${crc(calculo.c49)} − ${crc(calculo.c50a53)}`],
		['60', '54 − (55 + 56 + 57 + 58 + 59); mínimo 0', calculo.c60, `${crc(calculo.c54)} − ${crc(calculo.c55a59)}`],
		['62', '60 − 61', calculo.c62, `${crc(calculo.c60)} − ${crc(entradas.descuentoPresentacion)}`],
		['66', '60 − 61 − (63 + 64 + 65)', calculo.c66, `${crc(calculo.c60)} − ${crc(entradas.descuentoPresentacion)} − ${crc(calculo.c63a65)}`],
		['83', '66 + 82', calculo.c83, `${crc(calculo.c66)} + ${crc(entradas.intereses82)}`],
		['85', '83 − 84; mínimo 0', calculo.c85, `${crc(calculo.c83)} − ${crc(entradas.compensarCredito)}`]
	];

	for (const [casilla, formula, resultado, detalle] of filasCalculo) {
		filas.push([
			texto(casilla, { ...ESTILO_ETIQUETA, align: 'center' }),
			texto(formula),
			numero(resultado, ESTILO_MONEDA_TOTAL),
			texto(detalle, ESTILO_NOTA)
		]);
	}

	filas.push([]);
	filas.push(filaCombinada('AVISO PROFESIONAL', COLUMNAS, ESTILO_SECCION));
	filas.push(filaCombinada(AVISO_PROFESIONAL, COLUMNAS, ESTILO_AVISO));

	return filas;
}

const ETIQUETAS_CONFIRMACION: Array<[keyof ValidacionD101['confirmaciones'], string]> = [
	['responsabilidad', 'Asume la responsabilidad profesional y entiende que la herramienta es un asistente.'],
	['identificacion', 'La empresa y la cédula corresponden al contribuyente que se va a declarar.'],
	['periodo', 'El periodo fiscal es el correcto.'],
	['cifras', 'Revisó activos, pasivos, ingresos, costos y la renta neta contra la contabilidad.'],
	['alertas', 'Revisó las exoneraciones, créditos, retenciones y las alertas del borrador.']
];

function construirValidacion(borrador: BorradorD101, datos: DatosExportacionD101): FilaExcel[] {
	const filas: FilaExcel[] = [];

	filas.push(filaCombinada('Validación profesional y notas del borrador D-101', COLUMNAS, ESTILO_TITULO));
	filas.push(filaCombinada(AVISO_PROFESIONAL, COLUMNAS, ESTILO_NOTA));
	filas.push([]);

	filas.push(filaCombinada('VALIDACIÓN PROFESIONAL', COLUMNAS, ESTILO_SECCION));
	filas.push([texto('Contador', ESTILO_ETIQUETA), texto(datos.nombreContador || 'Pendiente'), null, null]);
	filas.push([texto('Número de colegiado', ESTILO_ETIQUETA), texto(datos.colegiado || 'Pendiente'), null, null]);
	filas.push([texto('Fecha y hora', ESTILO_ETIQUETA), texto(datos.fechaValidacion || '—'), null, null]);
	filas.push([]);

	filas.push(filaCombinada('CONFIRMACIONES DEL CONTADOR', COLUMNAS, ESTILO_SECCION));
	for (const [clave, etiqueta] of ETIQUETAS_CONFIRMACION) {
		const marcada = datos.confirmaciones?.[clave] === true;
		filas.push([
			texto(marcada ? 'Sí' : 'No', { ...ESTILO_ETIQUETA, align: 'center' }),
			texto(etiqueta, marcada ? {} : ESTILO_NOTA),
			null,
			null
		]);
	}
	filas.push([]);

	filas.push(filaCombinada('ALERTAS DEL BORRADOR', COLUMNAS, ESTILO_SECCION));
	if (borrador.alertas.length === 0) {
		filas.push(filaCombinada('Sin alertas: el borrador es coherente con los datos ingresados.', COLUMNAS, ESTILO_NOTA));
	} else {
		for (const alerta of borrador.alertas) {
			filas.push(filaAlerta(alerta));
		}
	}
	filas.push([]);

	filas.push(filaCombinada('NOTAS', COLUMNAS, ESTILO_SECCION));
	for (const nota of borrador.notas) {
		filas.push(filaCombinada(`• ${nota}`, COLUMNAS, ESTILO_NOTA));
	}
	filas.push([]);
	filas.push(filaCombinada('AVISO PROFESIONAL', COLUMNAS, ESTILO_SECCION));
	filas.push(filaCombinada(AVISO_PROFESIONAL, COLUMNAS, ESTILO_AVISO));

	return filas;
}

function filaAlerta(alerta: AlertaD101): FilaExcel {
	const etiqueta = alerta.nivel === 'error' ? 'Error' : alerta.nivel === 'warn' ? 'Revisar' : 'Nota';
	const estilo = alerta.nivel === 'error' ? ESTILO_ERROR : alerta.nivel === 'warn' ? ESTILO_AVISO : ESTILO_NOTA;
	return [
		texto(etiqueta, { ...ESTILO_ETIQUETA, textColor: estilo.textColor }),
		texto(alerta.mensaje, estilo),
		null,
		null
	];
}

/**
 * Construye las tres pestañas del Excel. Es una función pura para poder
 * probarla sin generar el archivo.
 */
export function construirHojasExcelD101(
	borrador: BorradorD101,
	datos: DatosExportacionD101
): HojaExcel[] {
	return [
		{
			nombre: 'Borrador D-101',
			data: construirBorrador(borrador, datos),
			columnas: [10, 78, 20, 42]
		},
		{
			nombre: 'Detalle de cálculo',
			data: construirDetalle(borrador),
			columnas: [10, 42, 20, 78]
		},
		{
			nombre: 'Validación y notas',
			data: construirValidacion(borrador, datos),
			columnas: [18, 96, 12, 12]
		}
	];
}

/**
 * Genera y descarga el archivo .xlsx en el navegador.
 */
export async function exportarBorradorD101(
	borrador: BorradorD101,
	datos: DatosExportacionD101
): Promise<void> {
	const hojas = construirHojasExcelD101(borrador, datos);
	const { default: writeXlsxFile } = await import('write-excel-file/browser');

	const sheets = hojas.map((hojaExcel) => ({
		sheet: hojaExcel.nombre,
		data: hojaExcel.data,
		columns: hojaExcel.columnas.map((width) => ({ width }))
	}));

	await writeXlsxFile(sheets, {
		fontFamily: 'Arial',
		fontSize: 10,
		worker: false
	}).toFile(nombreArchivoD101(borrador));
}

/** Se usa en las pruebas para verificar los cálculos exportados. */
export { calcularD101 };
