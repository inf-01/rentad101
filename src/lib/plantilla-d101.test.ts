import { describe, expect, it } from 'vitest';
import { filasPlantillaD101, tipoDesdeTexto } from './plantilla-d101';

type Celda = string | number | null | { value?: string | number };

function valor(celda: Celda | undefined): string | number | null {
	if (celda === undefined || celda === null) return null;
	if (typeof celda === 'object') return celda.value ?? null;
	return celda;
}

function fila(casilla: string) {
	return filasPlantillaD101().find((f) => valor(f[0]) === casilla);
}

describe('plantilla Excel del borrador D-101', () => {
	it('incluye todas las casillas de entrada y deja la 47 en blanco', () => {
		const filas = filasPlantillaD101();
		const casillas = filas.map((f) => valor(f[0])).filter(Boolean);
		for (const casilla of ['20', '25', '27', '36', '46 bis', '47', '48', '50', '55', '61', '82', '84']) {
			expect(casillas, `falta la casilla ${casilla}`).toContain(casilla);
		}
		expect(valor(fila('47')?.[2])).toBeNull();
		expect(valor(fila('20')?.[2])).toBe(0);
	});

	it('propone la tarifa del 30 % para sociedades', () => {
		expect(valor(fila('Tarifa %')?.[2])).toBe(30);
	});

	it('explica que las casillas calculadas no se digitan', () => {
		const textos = filasPlantillaD101().flatMap((f) => f.map(valor));
		expect(textos.some((t) => typeof t === 'string' && t.includes('no las digite'))).toBe(true);
	});

	it('traduce el tipo de contribuyente', () => {
		expect(tipoDesdeTexto('Sociedad')).toBe('sociedad');
		expect(tipoDesdeTexto('Persona física')).toBe('persona');
	});
});
