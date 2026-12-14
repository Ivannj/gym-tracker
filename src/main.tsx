import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { ensureSeeded } from './db/seed';
import './index.css';

async function boot() {
  try {
    await ensureSeeded();
  } catch (e) {
    console.error('No se pudieron cargar los datos iniciales', e);
  }
  // Pide al navegador que no borre los datos locales.
  if (navigator.storage?.persist) {
    navigator.storage.persist().catch(() => undefined);
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void boot();
