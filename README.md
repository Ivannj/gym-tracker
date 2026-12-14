# GYM TRACKER

Aplicación web progresiva (PWA) para registrar entrenamientos de gimnasio desde el iPhone. Funciona sin conexión: todo se guarda primero en el dispositivo (IndexedDB).

## Estado

| Fase | Estado |
| --- | --- |
| 1. Arquitectura | Hecha |
| 2 y 3. Interfaz y funcionalidad | Hechas: Inicio, Rutinas (editables), Entrenamiento activo, Historial (corregible), Progreso, Ejercicios y Ajustes |
| 4. PWA | Manifest, iconos, service worker, caché offline y despliegue en GitHub Pages |
| 5. Nube (Supabase) | Pendiente: cuenta, sincronización y RLS |
| 6. Pruebas y entrega | En curso |

## Tecnología

Vite + React + TypeScript, Tailwind CSS, Dexie (IndexedDB), vite-plugin-pwa (Workbox), Recharts. Pruebas con Vitest + fake-indexeddb y una prueba de extremo a extremo con Playwright.

## Ejecutar en local

```bash
npm install
npm run dev          # http://localhost:5173/gym-tracker/
npm test             # pruebas unitarias y de integración
npm run build        # genera dist/
npm run preview      # sirve el build en http://localhost:4173/gym-tracker/
node tests/e2e/smoke.mjs   # prueba completa en pantalla de iPhone (con preview arrancado)
```

## Desplegar en GitHub Pages

1. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Cada cambio en `main` ejecuta `.github/workflows/deploy.yml`: pasa las pruebas, compila y publica.
3. La app queda en `https://<usuario>.github.io/gym-tracker/`.

Si el repositorio cambia de nombre, compila con `BASE_PATH=/nuevo-nombre/ npm run build`.

## Instalar en el iPhone

1. Abre la dirección de la app en **Safari**.
2. Pulsa **Compartir** → **Añadir a pantalla de inicio**.
3. Abre GYM TRACKER desde el icono: se abre a pantalla completa y funciona sin conexión.

Usa siempre la app instalada: iOS puede borrar los datos de webs abiertas en Safari tras 7 días sin uso, pero no los de apps añadidas a la pantalla de inicio. Exporta una copia JSON de vez en cuando desde **Ajustes → Copia de seguridad**.

## Reglas de datos

- Cada registro tiene un UUID generado en el dispositivo; los borrados son suaves (`deletedAt`).
- Toda escritura se guarda junto a una entrada en la cola de sincronización, en la misma transacción.
- Volumen de una serie = Σ kg × reps de todas sus fases. Una drop set o rest-pause cuenta como **una** serie.
- Con mancuernas se apunta el peso de cada una (o izquierda/derecha por separado); el volumen suma ambas.
- Las series de calentamiento no cuentan en volumen ni marcas.
- Las alternativas guardan ejercicio programado y realizado por separado; historial y marcas van por ejercicio realizado.
- Cada sesión guarda una copia del nombre y objetivos de la rutina: editar una rutina no altera el historial.
- El próximo entrenamiento sigue la secuencia PUSH → PULL → PIERNAS → TORSO desde el último completado.

## Estructura

```
src/
  app/          router, layout, navegación inferior
  features/     home, routines, workout, history, progress, exercises, settings, onboarding
  components/   componentes reutilizables
  db/           esquema Dexie, repositorio con cola de sync, operaciones, copia de seguridad
  domain/       tipos y cálculos puros (volumen, marcas, secuencia, temporizador)
  seed/         rutina inicial y catálogo de ejercicios
  lib/          fechas, ids, utilidades del navegador
tests/          pruebas (Vitest) y e2e (Playwright)
```

## Fotos de ejercicios

Las fotos de `public/exercises/` proceden del proyecto [free-exercise-db](https://github.com/yuhonas/free-exercise-db), que a su vez las tomó de otro proyecto. Según su página, **no son de dominio público**: los derechos pertenecen a sus autores originales. Se usan aquí para uso personal, no comercial; si algún titular lo pide, se retirarán. Los ejercicios sin foto muestran un icono.
