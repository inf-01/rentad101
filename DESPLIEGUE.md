# Guía de publicación de D-101

Objetivo: dejar la app en <https://rentad101.datazerosystem.com> usando el
proyecto compartido de Supabase y el plan gratis. Cuando lleguen clientes que
paguen, se sube a Pro.

Esta guía **no cambia** la configuración global de correo de Supabase ni toca el
schema `public` de Conta-NIIF.

---

## Paso 1. Crear el schema `renta` en Supabase

1. Entra a <https://supabase.com/dashboard> y abre el proyecto
   **conta-niif** (`wgswmvshhddaqtwmkprp`).
2. Ve a **SQL Editor → New query**.
3. Abre el archivo `supabase/migrations/20261207000000_renta_schema.sql`,
   copia todo su contenido y pégalo en la consulta.
4. Pulsa **Run**.
5. Abre una consulta nueva, copia
   `supabase/migrations/20261207000001_renta_planes_y_pagos.sql` y pulsa
   **Run**.

Debe aparecer "Success. No rows returned" o similar. Si hay un error, no sigas:
cópialo y compártelo para revisarlo.

### Paso 1 bis. Exponer el schema en la API

1. En Supabase ve a **Project Settings → API**.
2. Busca **Exposed schemas**.
3. Agrega `renta` a la lista, separado por coma. Por ejemplo:

   ```
   public,cruce,renta
   ```

   Conserva los schemas que ya estaban. No borres ninguno.
4. Guarda los cambios.

Sin este paso la app no puede leer sus tablas y el registro no crea el perfil.

### Cómo comprobar el paso 1

En **Table Editor** deben aparecer estas tablas dentro del schema `renta`:

- `planes`
- `perfiles`
- `empresas`
- `declaraciones`

En `planes` deben estar Básico ($19), Profesional ($49), Enterprise ($129) y
Suite Completa ($249).

---

## Paso 2. Subir el código a GitHub

1. Crea un repositorio nuevo en GitHub. Sugerencia de nombre:
   `Cierre-Fiscal-D101`. Puede ser privado.
2. Sube el contenido de esta carpeta, **sin** `node_modules` ni `.svelte-kit`.
   La raíz del repositorio debe quedar así:

   ```
   package.json
   package-lock.json
   svelte.config.js
   vite.config.ts
   tsconfig.json
   vercel.json
   src/
   static/
   supabase/
   README.md
   DESPLIEGUE.md
   .env.example
   ```

3. No subas el archivo `.env` si llegara a existir. La clave pública va en
   Vercel, no en GitHub.

Si usas GitHub Desktop: clona el repositorio vacío, copia esta carpeta dentro y
haz commit + push.

---

## Paso 3. Publicar en Vercel

1. Entra a <https://vercel.com> y pulsa **Add New → Project**.
2. Importa el repositorio `Cierre-Fiscal-D101`.
3. Vercel debe detectar **SvelteKit** automáticamente. No cambies el comando de
   build (`npm run build`).
4. Antes de pulsar Deploy, abre **Environment Variables** y agrega:

   | Nombre | Valor |
   | --- | --- |
   | `PUBLIC_SUPABASE_URL` | `https://wgswmvshhddaqtwmkprp.supabase.co` |
   | `PUBLIC_SUPABASE_ANON_KEY` | `sb_publishable_XH_G_Z2GUCu-36uGKX9WYQ_u0KsF5O1` |

   La clave es pública (publishable). **Nunca** pongas la clave
   `service_role` en Vercel ni en el navegador.

5. Pulsa **Deploy** y espera a que termine.
6. Abre la URL temporal de Vercel (`...vercel.app`) y prueba la demo.

---

## Paso 4. Conectar el subdominio

1. En Vercel, abre el proyecto → **Settings → Domains**.
2. Agrega `rentad101.datazerosystem.com`.
3. Vercel mostrará el destino exacto del CNAME. Será parecido a:

   ```
   xxxx.vercel-dns-017.com
   ```

   Copia el valor que muestre **tu** proyecto; no reutilices el de Cruce.

4. Entra a Cloudflare → dominio `datazerosystem.com` → **DNS → Records**.
5. Crea un registro:

   - Tipo: `CNAME`
   - Nombre: `rentad101`
   - Destino: el valor que mostró Vercel
   - Proxy: **DNS only** (nube gris, no naranja)

6. Guarda y espera unos minutos. Vercel emitirá el certificado SSL solo.
7. Cuando Vercel diga **Valid Configuration**, abre
   <https://rentad101.datazerosystem.com>.

---

## Paso 5. Prueba de aceptación

Hazla con una cuenta de prueba, no con la cuenta de un cliente real:

1. Crear cuenta nueva desde `/register?plan=basic`.
2. Entrar a `/demo`, pulsar **Cargar datos de ejemplo**.
3. Revisar la casilla 47 y la casilla 85.
4. Pulsar **Continuar a validación**.
5. Marcar las 5 confirmaciones y escribir nombre y colegiado.
6. Descargar el Excel y abrirlo: deben existir 3 pestañas y el aviso
   profesional en todas.
7. Guardar el borrador y comprobar que aparece en `/historial`.
8. Intentar guardar una segunda empresa para ver el límite del plan Básico.

Si algo falla, anota el paso exacto y el mensaje que aparece en pantalla.

---

## Notas de operación

- **Plan gratis:** Supabase y Vercel gratis son suficientes para piloto y
  primeros clientes. Subir a Pro cuando el volumen o los respaldos lo exijan.
- **Correo:** no se cambió `mailer_autoconfirm`. Si un registro pide confirmar
  correo, es la configuración actual del proyecto compartido; no la modifiques
  desde aquí porque afecta a Conta-NIIF.
- **Planes:** el plan activo solo se cambia desde el servidor con
  `renta.activar_plan(usuario_id, 'basic'|'pro'|'enterprise'|'suite')`. El
  usuario no puede cambiárselo desde el navegador.
- **Responsabilidad:** la app es un asistente de cálculo. El profesional en
  contabilidad revisa, aprueba y firma. Esa condición se muestra en pantalla y
  en las tres pestañas del Excel.
