/**
 * Prueba de extremo a extremo en pantalla de iPhone, contra el build (`npm run build && npm run preview`).
 * Uso: node tests/e2e/smoke.mjs [url] [carpeta-capturas]
 * Comprueba: bienvenida, iniciar entreno, registrar series, alternativa, cerrar y reabrir,
 * uso sin conexión, finalizar, historial y progreso.
 */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');

const URL = process.argv[2] ?? 'http://localhost:4173/gym-tracker/';
const SHOTS = process.argv[3];
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['iPhone 13'] });
await context.addInitScript(() => {
  // Detecta cualquier intento de reproducir audio (cortaría la música del iPhone).
  window.__audioUsed = 0;
  const mark = () => { window.__audioUsed++; };
  window.AudioContext = class { constructor() { mark(); } };
  window.webkitAudioContext = window.AudioContext;
  HTMLMediaElement.prototype.play = function () { mark(); return Promise.resolve(); };
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const shot = async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png` });
const ok = (cond, msg) => {
  if (!cond) throw new Error('FALLO: ' + msg);
  console.log('✓ ' + msg);
};

await page.goto(URL);
await page.getByText('Bienvenido').waitFor();
await shot('01-bienvenida');
await page.getByPlaceholder('Cómo quieres que te salude').fill('Ivan');
await page.getByRole('button', { name: 'Empezar' }).click();
await page.getByText('Tu próximo entrenamiento').waitFor();
ok(await page.getByText('PUSH', { exact: true }).isVisible(), 'Inicio propone PUSH');
await shot('02-inicio');

// Service worker listo para poder ir offline
await page.evaluate(async () => { await navigator.serviceWorker.ready; });
await page.reload();
await page.getByText('Tu próximo entrenamiento').waitFor();

await page.getByRole('button', { name: 'INICIAR ENTRENAMIENTO' }).click();
await page.getByText('Press de pecho en máquina').first().waitFor();
await shot('03-entreno');

// Serie 1 del primer ejercicio
const kg = page.getByLabel('Kg', { exact: true });
const reps = page.getByLabel('Repeticiones');
await kg.nth(0).fill('45');
await reps.nth(0).fill('12');
await page.getByRole('button', { name: 'Guardar serie' }).first().click();
await page.getByRole('timer').waitFor({ timeout: 5000 });
ok(true, 'el descanso arranca al guardar la serie');
await kg.nth(1).fill('45');
await reps.nth(1).fill('11');
await page.getByRole('button', { name: 'Guardar serie' }).first().click();
await page.getByRole('button', { name: 'Desmarcar serie' }).nth(1).waitFor();
await shot('04-series');

// Sin conexión: recargar y seguir registrando
await context.setOffline(true);
await page.reload();
await page.getByText('Press de pecho en máquina').first().waitFor();
await page.getByRole('button', { name: 'Desmarcar serie' }).nth(1).waitFor({ timeout: 5000 }).catch(() => undefined);
await shot('04b-offline');
ok(await page.getByRole('button', { name: 'Desmarcar serie' }).count() === 2, 'tras reabrir sin conexión siguen las 2 series');
await kg.nth(2).fill('40');
await reps.nth(2).fill('12');
await page.getByRole('button', { name: 'Guardar serie' }).first().click();

// Cambiar el segundo ejercicio por su alternativa
await page.getByRole('button', { name: 'Cambiar' }).nth(1).click();
await page.getByRole('button', { name: /Press inclinado con mancuernas/ }).click();
await page.getByText('Alternativa de: Press inclinado en máquina').waitFor();
ok(true, 'alternativa seleccionada');
await page.getByLabel('Kg por mancuerna').first().fill('16');
await page.getByLabel('Repeticiones').nth(3).fill('10');
await page.getByRole('button', { name: 'Guardar serie' }).nth(0).click();
await shot('05-alternativa');

// Cardio y finalizar
await page.getByRole('button', { name: 'Añadir', exact: true }).click();
await page.getByRole('button', { name: 'Guardar cardio' }).click();
await page.getByRole('button', { name: 'Finalizar' }).click();
await page.getByRole('button', { name: 'Guardar y finalizar' }).click();
await page.waitForURL(/historial\//);
await page.getByText('Duración').waitFor();
ok(await page.getByText('Alternativa de: Press inclinado en máquina').isVisible(), 'el historial muestra el ejercicio realmente hecho');
ok(await page.getByText('Bicicleta estática · 25 min').isVisible(), 'el historial muestra el cardio');
await shot('06-detalle-sesion');

await page.goto(URL + '#/');
await page.getByText('Tu próximo entrenamiento').waitFor();
ok(await page.getByText('PULL', { exact: true }).isVisible(), 'el siguiente en la secuencia es PULL');

await page.goto(URL + '#/historial');
await page.getByText('1 entrenamiento', { exact: true }).waitFor();
ok((await page.getByText('PUSH', { exact: true }).count()) === 1, 'una sola sesión en el historial (sin duplicados)');

await page.goto(URL + '#/progreso');
await page.getByText('Mejor marca').waitFor();
ok(await page.getByText('45 kg × 12').isVisible(), 'progreso usa datos reales (mejor marca 45 × 12)');
await shot('07-progreso');
await page.goto(URL + '#/ejercicios');
await shot('08-ejercicios');
await page.goto(URL + '#/rutinas');
await shot('09-rutinas');
await context.setOffline(false);
ok((await page.evaluate(() => window.__audioUsed)) === 0, 'la app no usa audio en ningún momento');

ok(errors.length === 0, `sin errores en consola${errors.length ? ': ' + errors.join(' | ') : ''}`);
await browser.close();
