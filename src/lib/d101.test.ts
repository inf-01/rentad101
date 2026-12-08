import { describe, expect, it } from 'vitest';
import {
	ENTRADAS_CERO,
	calcularD101,
	construirBorradorD101,
	entradasEjemplo,
	identificacionEjemplo,
	type EntradasD101
} from './d101';

describe('cálculo del borrador D-101', () => {
	it('calcula activos, pasivos y capital neto', () => {
		const calculo = calcularD101(entradasEjemplo());
		expect(calculo.c24).toBe(24_200_000);
		expect(calculo.c26).toBe(18_800_000);
	});

	it('calcula la renta bruta, el costo de ventas y la renta neta', () => {
		const calculo = calcularD101(entradasEjemplo());
		expect(calculo.c35).toBe(54_450_000);
		expect(calculo.c39).toBe(23_800_000);
		expect(calculo.c45).toBe(36_900_000);
		expect(calculo.c46).toBe(17_550_000);
	});

	it('aplica la tarifa del 30 % y liquida la deuda', () => {
		const calculo = calcularD101(entradasEjemplo());
		expect(calculo.c47).toBe(5_265_000);
		expect(calculo.c49).toBe(5_265_000);
		expect(calculo.c54).toBe(5_265_000);
		expect(calculo.c60).toBe(5_265_000);
		expect(calculo.c62).toBe(5_265_000);
		expect(calculo.c66).toBe(5_265_000);
		expect(calculo.c83).toBe(5_265_000);
		expect(calculo.c85).toBe(5_265_000);
	});

	it('respeta el impuesto manual de la casilla 47', () => {
		const entradas: EntradasD101 = { ...entradasEjemplo(), impuestoManual: 4_000_000 };
		const calculo = calcularD101(entradas);
		expect(calculo.c47).toBe(4_000_000);
		expect(calculo.c60).toBe(4_000_000);
	});

	it('resta exoneraciones, créditos, descuento, retenciones y pagos parciales', () => {
		const entradas: EntradasD101 = {
			...entradasEjemplo(),
			exoneracionTuristica: 100_000,
			exoneracionZonaFranca: 50_000,
			creditoTurismo: 200_000,
			creditosFamiliares: 25_000,
			descuentoPresentacion: 10_000,
			retenciones2: 300_000,
			otrasRetenciones: 40_000,
			pagosParciales: 500_000,
			intereses82: 15_000,
			compensarCredito: 20_000
		};
		const calculo = calcularD101(entradas);
		expect(calculo.c54).toBe(5_115_000); // 5 265 000 − 150 000
		expect(calculo.c60).toBe(4_890_000); // 5 115 000 − 225 000
		expect(calculo.c66).toBe(4_040_000); // 4 890 000 − 10 000 − 840 000
		expect(calculo.c83).toBe(4_055_000); // 4 040 000 + 15 000
		expect(calculo.c85).toBe(4_035_000); // 4 055 000 − 20 000
	});

	it('no deja el impuesto del periodo (casilla 60) en negativo', () => {
		const entradas: EntradasD101 = {
			...ENTRADAS_CERO,
			ventaBienes: 1_000_000,
			impuestoManual: 100_000,
			otrosCreditos: 250_000
		};
		const calculo = calcularD101(entradas);
		expect(calculo.c60).toBe(0);
	});

	it('marca los errores de identificación y de coherencia', () => {
		const borrador = construirBorradorD101(
			{ numeroDeclaracion: '', periodo: '25', numeroCorreccion: '', empresa: '', cedula: '', tipo: 'sociedad' },
			{ ...ENTRADAS_CERO, ventaBienes: 1_000_000, gastosAdministrativos: 2_000_000, tarifa: 0 }
		);
		const mensajes = borrador.alertas.map((a) => a.mensaje).join(' ');
		expect(mensajes).toContain('nombre de la empresa');
		expect(mensajes).toContain('cédula');
		expect(mensajes).toContain('periodo fiscal');
		expect(mensajes).toContain('superan la renta bruta');
		expect(mensajes).toContain('tarifa');
		expect(borrador.alertas.some((a) => a.nivel === 'error')).toBe(true);
	});

	it('acepta el ejemplo sin errores', () => {
		const borrador = construirBorradorD101(identificacionEjemplo(), entradasEjemplo());
		expect(borrador.alertas.filter((a) => a.nivel === 'error')).toHaveLength(0);
	});
});
