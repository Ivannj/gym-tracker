import { Icon } from '@/components/ui/Icon';
import { formatClock } from '@/lib/dates';
import { useRestTimer } from './RestTimerContext';

/** Barra fija del descanso, pensada para usarla con el pulgar. */
export function RestTimerBar() {
  const t = useRestTimer();
  if (!t.timer) return null;
  const paused = t.timer.pausedRemaining != null;
  const pct = t.timer.durationSec > 0 ? Math.min(100, (t.remaining / t.timer.durationSec) * 100) : 0;
  const btn = 'h-11 min-w-11 px-2 grid place-items-center rounded-xl bg-surface-2 border border-line active:bg-line text-sm font-semibold';
  return (
    <div className={`mx-3 mb-2 rounded-2xl border ${t.finished ? 'border-accent bg-accent/10' : 'border-line bg-surface'} shadow-lg shadow-black/40 overflow-hidden`} role="timer" aria-live="polite">
      <div className="h-1 bg-line">
        <div className="h-full bg-accent transition-[width] duration-200" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex items-center gap-2 p-2">
        <div className="flex-1 min-w-0 pl-1">
          <div className="text-[11px] text-muted truncate">{t.finished ? '¡Descanso terminado!' : `Descanso · ${t.timer.label}`}</div>
          <div className={`text-2xl font-bold tabular leading-tight ${t.finished ? 'text-accent' : ''}`}>{formatClock(t.remaining)}</div>
        </div>
        <button className={btn} onClick={() => t.add(-15)} aria-label="Quitar 15 segundos">−15</button>
        <button className={btn} onClick={() => t.add(15)} aria-label="Añadir 15 segundos">+15</button>
        {!t.finished && (
          <button className={btn} onClick={paused ? t.resume : t.pause} aria-label={paused ? 'Reanudar' : 'Pausar'}>
            <Icon name={paused ? 'play' : 'pause'} size={18} />
          </button>
        )}
        <button className={btn} onClick={t.reset} aria-label="Reiniciar">
          <Icon name="reset" size={18} />
        </button>
        <button className={btn} onClick={t.stop} aria-label="Cerrar temporizador">
          <Icon name="x" size={18} />
        </button>
      </div>
    </div>
  );
}
