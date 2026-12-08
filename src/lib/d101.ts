/**
 * Motor de cálculo del borrador D-101 (Impuesto sobre la Renta).
 *
 * La app no presenta la declaración: arma una hoja de trabajo preliminar con
 * los mismos renglones del formulario oficial y deja que el contador revise y
 * confirme cada cifra. Todos los cálculos son aritmética transparente; cuando
 * la ley exige un criterio profesional (por ejemplo, la tarifa aplicable), el
 * dato queda editable y se muestra una alerta.
 */

export type TipoContribuyente = 'sociedad' | 'persona';

export interface IdentificacionD101 {
	/** Casilla 01: número de declaración. */
	numeroDeclaracion: string;
	/** Casilla 02: periodo fiscal (año). */
	periodo: string;
	/** Casilla 05: número de declaración que corrige. */
	numeroCorreccion: string;
	/** Casilla 06: nombre o razón social. */
	empresa: string;
	/** Casilla 04: cédula. */
	cedula: string;
	tipo: TipoContribuyente;
}

export interface EntradasD101 {
	// I. Activos y pasivos (casillas 20 a 25).
	efectivo: number;
	acciones: number;
	inventarios: number;
	activosFijos: number;
	totalPasivos: number;

	// II. Ingresos (casillas 27 a 34).
	ventaBienes: number;
	serviciosProfesionales: number;
	comisiones: number;
	ingresosIntereses: number;
	dividendos: number;
	alquileres: number;
	otrosIngresos: number;
	ingresosNoGravables: number;

	// III. Costos, gastos y deducciones (casillas 36 a 44).
	inventarioInicial: number;
	compras: number;
	inventarioFinal: number;
	gastosFinancieros: number;
	gastosAdministrativos: number;
	depreciacion: number;
	aportePensiones: number;
	otrosGastos: number;

	// IV. Base imponible y tarifa (casillas 46 bis y 47).
	montoNoSujeto46bis: number;
	/** Porcentaje de tarifa. 0 = el contador todavía no la define. */
	tarifa: number;
	/** Importe manual de la casilla 47. Si existe, prevalece sobre la tarifa. */
	impuestoManual: number | null;
	impuestoExtraordinario: number;

	// Exoneraciones (casillas 50 a 53).
	exoneracionTuristica: number;
	exoneracionZonaFranca: number;
	exoneracionExportacion: number;
	exoneracionOtros: number;

	// V. Créditos (casillas 55 a 59).
	creditoTurismo: number;
	creditoProduccion: number;
	creditoForestal: number;
	creditosFamiliares: number;
	otrosCreditos: number;

	// Liquidación (casillas 61 a 66 y 82 a 84).
	descuentoPresentacion: number;
	retenciones2: number;
	otrasRetenciones: number;
	pagosParciales: number;
	intereses82: number;
	compensarCredito: number;
}

export interface CalculoD101 {
	// Activos y pasivos.
	c24: number;
	c26: number;
	// Ingresos.
	c35: number;
	// Costos.
	c39: number;
	c45: number;
	// Base y tarifa.
	c46: number;
	c47: number;
	c49: number;
	// Exoneraciones.
	c50a53: number;
	c54: number;
	// Créditos.
	c55a59: number;
	c60: number;
	c62: number;
	// Retenciones y liquidación.
	c63a65: number;
	c66: number;
	c83: number;
	c85: number;
}

export type NivelAlerta = 'error' | 'warn' | 'info';

export interface AlertaD101 {
	nivel: NivelAlerta;
	campo?: string;
	mensaje: string;
}

export interface BorradorD101 {
	identificacion: IdentificacionD101;
	entradas: EntradasD101;
	calculo: CalculoD101;
	alertas: AlertaD101[];
	notas: string[];
}

export const ENTRADAS_CERO: EntradasD101 = {
	efectivo: 0,
	acciones: 0,
	inventarios: 0,
	activosFijos: 0,
	totalPasivos: 0,
	ventaBienes: 0,
	serviciosProfesionales: 0,
	comisiones: 0,
	ingresosIntereses: 0,
	dividendos: 0,
	alquileres: 0,
	otrosIngresos: 0,
	ingresosNoGravables: 0,
	inventarioInicial: 0,
	compras: 0,
	inventarioFinal: 0,
	gastosFinancieros: 0,
	gastosAdministrativos: 0,
	depreciacion: 0,
	aportePensiones: 0,
	otrosGastos: 0,
	montoNoSujeto46bis: 0,
	tarifa: 30,
	impuestoManual: null,
	impuestoExtraordinario: 0,
	exoneracionTuristica: 0,
	exoneracionZonaFranca: 0,
	exoneracionExportacion: 0,
	exoneracionOtros: 0,
	creditoTurismo: 0,
	creditoProduccion: 0,
	creditoForestal: 0,
	creditosFamiliares: 0,
	otrosCreditos: 0,
	descuentoPresentacion: 0,
	retenciones2: 0,
	otrasRetenciones: 0,
	pagosParciales: 0,
	intereses82: 0,
	compensarCredito: 0
};

/** Convierte cualquier valor de formulario a un número seguro. */
export function numeroSeguro(valor: unknown): number {
	if (typeof valor === 'number') return Number.isFinite(valor) ? valor : 0;
	if (typeof valor === 'string') {
		const limpio = valor.replace(/\s/g, '').replace(/,/g, '.');
		const numero = Number(limpio);
		return Number.isFinite(numero) ? numero : 0;
	}
	return 0;
}

function redondear(valor: number): number {
	return Math.round((valor + Number.EPSILON) * 100) / 100;
}

function noNegativo(valor: number): number {
	return valor < 0 ? 0 : valor;
}

export function identificacionVacia(): IdentificacionD101 {
	const anio = new Date().getFullYear();
	return {
		numeroDeclaracion: '01',
		periodo: String(anio - 1),
		numeroCorreccion: '',
		empresa: '',
		cedula: '',
		tipo: 'sociedad'
	};
}

/** Identificación de ejemplo para la demostración. */
export function identificacionEjemplo(): IdentificacionD101 {
	return {
		numeroDeclaracion: '01',
		periodo: '2025',
		numeroCorreccion: '',
		empresa: 'Comercial Ejemplo S.A.',
		cedula: '3-101-123456',
		tipo: 'sociedad'
	};
}

export function entradasEjemplo(): EntradasD101 {
	return {
		...ENTRADAS_CERO,
		efectivo: 12500000,
		acciones: 0,
		inventarios: 3500000,
		activosFijos: 8200000,
		totalPasivos: 5400000,
		ventaBienes: 48000000,
		serviciosProfesionales: 6000000,
		comisiones: 0,
		ingresosIntereses: 450000,
		dividendos: 0,
		alquileres: 0,
		otrosIngresos: 0,
		ingresosNoGravables: 0,
		inventarioInicial: 2800000,
		compras: 24500000,
		inventarioFinal: 3500000,
		gastosFinancieros: 900000,
		gastosAdministrativos: 11000000,
		depreciacion: 1200000,
		aportePensiones: 0,
		otrosGastos: 0,
		montoNoSujeto46bis: 0,
		tarifa: 30,
		impuestoManual: null,
		impuestoExtraordinario: 0,
		exoneracionTuristica: 0,
		exoneracionZonaFranca: 0,
		exoneracionExportacion: 0,
		exoneracionOtros: 0,
		creditoTurismo: 0,
		creditoProduccion: 0,
		creditoForestal: 0,
		creditosFamiliares: 0,
		otrosCreditos: 0,
		descuentoPresentacion: 0,
		retenciones2: 0,
		otrasRetenciones: 0,
		pagosParciales: 0,
		intereses82: 0,
		compensarCredito: 0
	};
}

export function calcularD101(entradas: EntradasD101): CalculoD101 {
	const c24 = redondear(
		entradas.efectivo + entradas.acciones + entradas.inventarios + entradas.activosFijos
	);
	const c26 = redondear(c24 - entradas.totalPasivos);

	const c35 = redondear(
		entradas.ventaBienes +
			entradas.serviciosProfesionales +
			entradas.comisiones +
			entradas.ingresosIntereses +
			entradas.dividendos +
			entradas.alquileres +
			entradas.otrosIngresos -
			entradas.ingresosNoGravables
	);

	const c39 = redondear(
		entradas.inventarioInicial + entradas.compras - entradas.inventarioFinal
	);

	const c45 = redondear(
		c39 +
			entradas.gastosFinancieros +
			entradas.gastosAdministrativos +
			entradas.depreciacion +
			entradas.aportePensiones +
			entradas.otrosGastos
	);

	// El formulario oficial calcula la renta neta como renglón 35 menos 45.
	const c46 = redondear(c35 - c45);

	const baseTarifa = noNegativo(c46);
	const c47 =
		entradas.impuestoManual !== null
			? redondear(entradas.impuestoManual)
			: entradas.tarifa > 0
				? redondear((baseTarifa * entradas.tarifa) / 100)
				: 0;

	const c49 = redondear(c47 + entradas.impuestoExtraordinario);

	const c50a53 = redondear(
		entradas.exoneracionTuristica +
			entradas.exoneracionZonaFranca +
			entradas.exoneracionExportacion +
			entradas.exoneracionOtros
	);
	const c54 = redondear(c49 - c50a53);

	const c55a59 = redondear(
		entradas.creditoTurismo +
			entradas.creditoProduccion +
			entradas.creditoForestal +
			entradas.creditosFamiliares +
			entradas.otrosCreditos
	);

	const c60 = redondear(noNegativo(c54 - c55a59));
	const c62 = redondear(c60 - entradas.descuentoPresentacion);

	const c63a65 = redondear(
		entradas.retenciones2 + entradas.otrasRetenciones + entradas.pagosParciales
	);
	const c66 = redondear(c60 - entradas.descuentoPresentacion - c63a65);

	const c83 = redondear(c66 + entradas.intereses82);
	const c85 = redondear(noNegativo(c83 - entradas.compensarCredito));

	return { c24, c26, c35, c39, c45, c46, c47, c49, c50a53, c54, c55a59, c60, c62, c63a65, c66, c83, c85 };
}

export function construirBorradorD101(
	identificacion: IdentificacionD101,
	entradas: EntradasD101
): BorradorD101 {
	const calculo = calcularD101(entradas);
	const alertas: AlertaD101[] = [];
	const notas: string[] = [];

	if (!identificacion.empresa.trim()) {
		alertas.push({ nivel: 'error', campo: 'empresa', mensaje: 'Falta el nombre de la empresa o contribuyente (casilla 06).' });
	}
	if (!identificacion.cedula.trim()) {
		alertas.push({ nivel: 'error', campo: 'cedula', mensaje: 'Falta la cédula (casilla 04).' });
	}
	if (!/^\d{4}$/.test(identificacion.periodo)) {
		alertas.push({ nivel: 'error', campo: 'periodo', mensaje: 'El periodo fiscal debe ser un año de cuatro dígitos (casilla 02).' });
	}
	if (!identificacion.numeroDeclaracion.trim()) {
		alertas.push({ nivel: 'warn', campo: 'numeroDeclaracion', mensaje: 'Falta el número de declaración (casilla 01).' });
	}

	const totalIngresos =
		entradas.ventaBienes +
		entradas.serviciosProfesionales +
		entradas.comisiones +
		entradas.ingresosIntereses +
		entradas.dividendos +
		entradas.alquileres +
		entradas.otrosIngresos;
	const totalActivos =
		entradas.efectivo + entradas.acciones + entradas.inventarios + entradas.activosFijos;

	if (totalActivos === 0 && totalIngresos === 0 && entradas.totalPasivos === 0) {
		alertas.push({ nivel: 'warn', mensaje: 'El borrador está vacío: todavía no hay activos, pasivos ni ingresos.' });
	}
	if (calculo.c24 < entradas.totalPasivos) {
		alertas.push({ nivel: 'warn', campo: 'totalPasivos', mensaje: 'Los pasivos superan el activo neto: el capital neto (casilla 26) queda negativo.' });
	}
	if (calculo.c35 <= 0 && totalIngresos > 0) {
		alertas.push({ nivel: 'warn', campo: 'ingresosNoGravables', mensaje: 'Los ingresos no gravables dejan la renta bruta (casilla 35) en cero o negativa.' });
	}
	if (calculo.c45 > calculo.c35 && calculo.c45 > 0) {
		alertas.push({ nivel: 'error', campo: 'costos', mensaje: 'Los costos y gastos (casilla 45) superan la renta bruta (casilla 35). Revise la base antes de continuar.' });
	}
	if (calculo.c46 < 0) {
		alertas.push({ nivel: 'warn', campo: 'c46', mensaje: 'La renta neta (casilla 46) es negativa. Confirme el tratamiento de la pérdida antes de declarar.' });
	}
	if (entradas.aportePensiones > calculo.c35 * 0.1 && entradas.aportePensiones > 0) {
		alertas.push({ nivel: 'warn', campo: 'aportePensiones', mensaje: 'El aporte a pensiones complementarias supera el 10 % de la renta bruta (límite del artículo 71 de la Ley 7983).' });
	}
	if (entradas.tarifa <= 0 && entradas.impuestoManual === null) {
		alertas.push({ nivel: 'warn', campo: 'tarifa', mensaje: 'No hay tarifa ni impuesto manual para la casilla 47. Defina la tarifa aplicable según el tipo de contribuyente.' });
	}
	if (identificacion.tipo === 'persona' && entradas.montoNoSujeto46bis === 0) {
		alertas.push({ nivel: 'info', campo: 'montoNoSujeto46bis', mensaje: 'Si la persona física tuvo salario, registre el monto no sujeto acumulado en la casilla 46 bis.' });
	}
	if (entradas.descuentoPresentacion > calculo.c60) {
		alertas.push({ nivel: 'warn', campo: 'descuentoPresentacion', mensaje: 'El descuento por presentación y pago electrónico supera el impuesto del periodo (casilla 60).' });
	}
	if (calculo.c54 < 0) {
		alertas.push({ nivel: 'warn', campo: 'exoneraciones', mensaje: 'Las exoneraciones superan el subtotal de impuesto: la casilla 54 queda negativa. Revise los montos.' });
	}
	if (calculo.c66 < 0) {
		notas.push('El total de impuesto neto (casilla 66) es negativo: se interpreta como saldo a favor del contribuyente.');
	}
	if (calculo.c85 === 0 && calculo.c83 > 0) {
		notas.push('La compensación de la casilla 84 cubre toda la deuda: el total a pagar (casilla 85) queda en cero.');
	}
	if (entradas.compensarCredito > calculo.c83) {
		alertas.push({ nivel: 'warn', campo: 'compensarCredito', mensaje: 'La compensación solicitada (casilla 84) supera la deuda tributaria (casilla 83).' });
	}
	if (entradas.impuestoManual !== null && entradas.tarifa > 0) {
		const sugerido = redondear((noNegativo(calculo.c46) * entradas.tarifa) / 100);
		if (Math.abs(sugerido - entradas.impuestoManual) > 0.5) {
			notas.push('La casilla 47 se ingresó manualmente y difiere del cálculo automático con la tarifa indicada. Se respeta el importe manual.');
		}
	}

	notas.push('Las casillas calculadas se actualizan solas: 24, 26, 35, 39, 45, 46, 49, 54, 60, 62, 66, 83 y 85.');
	notas.push('La casilla 46 bis es informativa y no altera el cálculo automático del impuesto.');

	return { identificacion, entradas, calculo, alertas, notas };
}

const moneda = new Intl.NumberFormat('es-CR', {
	style: 'currency',
	currency: 'CRC',
	minimumFractionDigits: 2,
	maximumFractionDigits: 2
});

const numero = new Intl.NumberFormat('es-CR', {
	minimumFractionDigits: 0,
	maximumFractionDigits: 2
});

export function crc(valor: number): string {
	return moneda.format(redondear(valor || 0));
}

export function formatoNumero(valor: number): string {
	return numero.format(redondear(valor || 0));
}
