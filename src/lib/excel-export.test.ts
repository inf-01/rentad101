import { describe, expect, it } from 'vitest';
import { construirBorradorD101, entradasEjemplo, identificacionEjemplo } from './d101';
import {
	calcularD101,
	construirHojasExcelD101,
	nombreArchivoD101,
	type CeldaExcel,
	type FilaExcel
} from './excel-export';

function valor(celda: CeldaExcel): string | number | null {
	if (celda === null || celda === undefined) return null;
	if (typeof celda === 'object') {
		return (celda.value as string | number | undefined) ?? null;
	}
	return celda;
}

function buscarFila(filas: FilaExcel[], casilla: string): FilaExcel | undefined {
	return filas.find((fila) => valor(fila[0]) === casilla);
}

describe('exportación a Excel del borrador D-101', () => {
	const borrador = construirBorradorD101(identificacionEjemplo(), entradasEjemplo());
	const hojas = construirHojasExcelD101(borrador, {
		nombreContador: 'Ana Pérez',
		colegiado: 'CPA-1234',
		fechaValidacion: '7/12/2026, 9:30 p. m.',
		confirmaciones: {
			responsabilidad: true,
			identificacion: true,
			periodo: true,
			cifras: true,
			alertas: true
		}
	});

	it('genera las tres pestañas en el orden correcto', () => {
		expect(hojas.map((h) => h.nombre)).toEqual([
			'Borrador D-101',
			'Detalle de cálculo',
			'Validación y notas'
		]);
	});

	it('incluye identificación y validación profesional', () => {
		const filas = hojas[0].data;
		const textos = filas.flatMap((fila) => fila.map(valor));
		expect(textos).toContain('Comercial Ejemplo S.A.');
		expect(textos).toContain('3-101-123456');
		expect(textos).toContain('2025');
		expect(textos.some((t) => typeof t === 'string' && t.includes('Ana Pérez'))).toBe(true);
		expect(textos.some((t) => typeof t === 'string' && t.includes('CPA-1234'))).toBe(true);
	});

	it('lleva los totales calculados a las casillas correctas', () => {
		const filas = hojas[0].data;
		expect(valor(buscarFila(filas, '24')?.[2] ?? null)).toBe(24_200_000);
		expect(valor(buscarFila(filas, '26')?.[2] ?? null)).toBe(18_800_000);
		expect(valor(buscarFila(filas, '35')?.[2] ?? null)).toBe(54_450_000);
		expect(valor(buscarFila(filas, '45')?.[2] ?? null)).toBe(36_900_000);
		expect(valor(buscarFila(filas, '46')?.[2] ?? null)).toBe(17_550_000);
		expect(valor(buscarFila(filas, '47')?.[2] ?? null)).toBe(5_265_000);
		expect(valor(buscarFila(filas, '54')?.[2] ?? null)).toBe(5_265_000);
		expect(valor(buscarFila(filas, '66')?.[2] ?? null)).toBe(5_265_000);
		expect(valor(buscarFila(filas, '83')?.[2] ?? null)).toBe(5_265_000);
		expect(valor(buscarFila(filas, '85')?.[2] ?? null)).toBe(5_265_000);
	});

	it('arrastra el aviso profesional a las tres pestañas', () => {
		for (const hoja of hojas) {
			const textos = hoja.data.flatMap((fila) => fila.map(valor));
			expect(
				textos.some(
					(t) =>
						typeof t === 'string' &&
						t.includes('no sustituyen la revisión, aprobación ni firma')
				)
			).toBe(true);
		}
	});

	it('incluye el detalle de fórmulas y las confirmaciones', () => {
		const detalle = hojas[1].data.flatMap((fila) => fila.map(valor));
		expect(detalle).toContain('20 + 21 + 22 + 23');
		expect(detalle).toContain('35 − 45');

		const validacion = hojas[2].data.flatMap((fila) => fila.map(valor));
		expect(validacion).toContain('Ana Pérez');
		expect(validacion.filter((t) => t === 'Sí')).toHaveLength(5);
	});

	it('genera un nombre de archivo seguro', () => {
		expect(nombreArchivoD101(borrador)).toBe('D101_Comercial-Ejemplo-S-A_2025.xlsx');
	});

	it('el motor exportado coincide con el cálculo del borrador', () => {
		expect(calcularD101(entradasEjemplo()).c85).toBe(borrador.calculo.c85);
	});
});
