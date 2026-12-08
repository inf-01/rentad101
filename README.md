# Cierre Fiscal y Borrador de Renta (D-101)

Herramienta SaaS de Data Zero System para contadores de Costa Rica. Ordena el
cierre fiscal de sociedades y personas físicas y prepara un **borrador de la
Declaración D-101 de Impuesto sobre la Renta**, con las casillas calculadas y
alertas para revisión profesional.

Misma línea gráfica neumórfica (soft UI) que Conta-NIIF 18 y Cruce de XML y
Declaración 150.

## Estado

Proyecto nuevo en SvelteKit. Etapas completadas:

- **Base visual:** landing, navbar y footer corporativos, precios, seguridad,
  preguntas frecuentes y páginas de acceso y registro.
- **Motor de cálculo D-101:** activos y pasivos (20–26), ingresos (27–35),
  costos y gastos (36–45), renta neta (46), tarifa y casilla 46 bis, subtotal
  (49), exoneraciones (50–54), créditos (55–60), descuento (61–62), retenciones
  (63–66) y liquidación (82–85).
- **Demo funcional de 5 pasos:** identificación, balance, resultados, impuesto y
  validación. Incluye datos de ejemplo y cálculo en vivo.
- **Entrada manual y plantilla Excel:** la app descarga una plantilla propia con
  las casillas de entrada; el contador la llena y la vuelve a subir. No se leen
  Excel libres para evitar ambigüedades.
- **Validación profesional obligatoria:** cinco confirmaciones, nombre y número
  de colegiado. Sin esa validación no se exporta el Excel ni se guarda como
  validado. Cualquier cambio en los datos reinicia la firma.
- **Exportación a Excel (.xlsx):** tres pestañas (borrador D-101, detalle de
  cálculo y validación/notas), con el aviso profesional en todas.
- **Cuentas, planes e historial:** registro e inicio de sesión con Supabase
  (schema `renta`, separado de Conta-NIIF), perfil con plan, límite de empresas
  por plan y guardado de cada borrador validado.
- **Despliegue:** Vercel en <https://rentad101.datazerosystem.com>.

Pendiente: conectar la pasarela de pago. La función `renta.activar_plan` ya está
creada para que la pasarela solo tenga que llamarla.

## Desarrollo

```bash
npm install
npm run dev
```

Abrir <http://localhost:5173>.

## Verificación

```bash
npm run check
npm test
npm run build
```

## Estructura

```
src/
├── app.css                     # Tokens y piezas del sistema visual
├── app.html                    # Metadatos y favicon
├── lib/
│   ├── actions/reveal.ts       # Aparición al hacer scroll
│   ├── d101.ts                 # Motor de cálculo del borrador D-101
│   ├── d101.test.ts            # Pruebas del motor
│   ├── excel-export.ts         # Excel de 3 pestañas
│   ├── excel-export.test.ts    # Pruebas de la exportación
│   ├── plantilla-d101.ts       # Plantilla Excel de entrada e importación
│   ├── aviso-profesional.ts    # Textos legales reutilizables
│   ├── auth.svelte.ts          # Sesión, perfil y plan del usuario
│   ├── planes.ts               # Catálogo de planes y límites
│   ├── sesion.ts               # Protección de páginas privadas
│   ├── supabase.ts             # Cliente Supabase (schema renta)
│   └── components/
│       ├── Icon.svelte         # Iconos SVG sin dependencias
│       ├── icons.ts
│       ├── SiteHeader.svelte   # Navbar corporativo
│       └── SiteFooter.svelte   # Footer corporativo
└── routes/
    ├── +layout.svelte
    ├── +page.svelte            # Landing
    ├── demo/+page.svelte       # Demostración funcional
    ├── historial/+page.svelte  # Cuenta, plan e historial de borradores
    ├── login/+page.svelte
    └── register/+page.svelte
```

## Supabase

La app usa un proyecto compartido con Conta-NIIF y con Cruce, pero **todo su
contenido vive en el schema `renta`**. Los schemas `public` y `cruce` no se
consultan ni se modifican.

Migraciones (ejecutar en orden desde el SQL Editor de Supabase):

1. `supabase/migrations/20261207000000_renta_schema.sql`
2. `supabase/migrations/20261207000001_renta_planes_y_pagos.sql`

Después de ejecutarlas, agrega el schema a la API: **Project Settings → API →
Exposed schemas** debe incluir `renta` además de los schemas que ya usa el
proyecto (por ejemplo `public` y `cruce`). Esto no cambia ni borra nada de
Conta-NIIF; solo permite que la app de D-101 consulte sus propias tablas.

Configuración pública (Vercel → Settings → Environment Variables, o `.env`):

```
PUBLIC_SUPABASE_URL=https://<proyecto>.supabase.co
PUBLIC_SUPABASE_ANON_KEY=<clave pública anon o publishable>
```

Sin `PUBLIC_SUPABASE_ANON_KEY` la app funciona en modo demostración y no guarda
nada. Nunca uses la clave `service_role` en el cliente.

La tabla `renta.planes` define precio y límite de empresas. El plan se cambia
solo desde el servidor con `renta.activar_plan(usuario_id, plan)`.

## Privacidad

Los cálculos y la lectura de la plantilla ocurren en el navegador. Los archivos
de entrada no se suben al servidor. Solo se guarda el resultado validado cuando
el contador lo decide.

## Nota legal

El borrador es preliminar y no sustituye la revisión, aprobación ni firma del
profesional en contabilidad, quien asume la responsabilidad sobre las cifras y
el cumplimiento fiscal.
