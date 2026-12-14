import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/components/ui/Button';

/** Avisa de una versión nueva; no recarga sola para no interrumpir un entrenamiento. */
export function UpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000);
    },
  });
  if (!needRefresh) return null;
  return (
    <div className="mx-3 mb-2 flex items-center gap-2 rounded-2xl border border-line bg-surface p-3">
      <p className="flex-1 text-sm">Nueva versión disponible. Tus datos se mantienen.</p>
      <Button size="sm" variant="ghost" onClick={() => setNeedRefresh(false)}>Luego</Button>
      <Button size="sm" variant="primary" onClick={() => void updateServiceWorker(true)}>Actualizar</Button>
    </div>
  );
}
