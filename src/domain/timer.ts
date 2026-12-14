/** Estado del temporizador de descanso basado en la hora de fin, robusto a bloqueos del móvil. */
export interface RestTimerState {
  /** Duración total programada en segundos. */
  durationSec: number;
  /** Instante (ms) en que termina, si está corriendo. */
  endsAt: number | null;
  /** Segundos restantes congelados, si está en pausa. */
  pausedRemaining: number | null;
  label: string;
}

export function startTimer(durationSec: number, label: string, now = Date.now()): RestTimerState {
  return { durationSec, endsAt: now + durationSec * 1000, pausedRemaining: null, label };
}

export function remaining(t: RestTimerState, now = Date.now()): number {
  if (t.pausedRemaining != null) return t.pausedRemaining;
  if (t.endsAt == null) return 0;
  return Math.max(0, (t.endsAt - now) / 1000);
}

export function pause(t: RestTimerState, now = Date.now()): RestTimerState {
  if (t.pausedRemaining != null) return t;
  return { ...t, pausedRemaining: remaining(t, now), endsAt: null };
}

export function resume(t: RestTimerState, now = Date.now()): RestTimerState {
  if (t.pausedRemaining == null) return t;
  return { ...t, endsAt: now + t.pausedRemaining * 1000, pausedRemaining: null };
}

export function addTime(t: RestTimerState, seconds: number, now = Date.now()): RestTimerState {
  if (t.pausedRemaining != null) {
    return { ...t, pausedRemaining: Math.max(0, t.pausedRemaining + seconds), durationSec: Math.max(0, t.durationSec + seconds) };
  }
  const base = Math.max(now, t.endsAt ?? now);
  return { ...t, endsAt: Math.max(now, base + seconds * 1000), durationSec: Math.max(0, t.durationSec + seconds) };
}

export function reset(t: RestTimerState, now = Date.now()): RestTimerState {
  return startTimer(t.durationSec, t.label, now);
}

export function isFinished(t: RestTimerState, now = Date.now()): boolean {
  return t.pausedRemaining == null && t.endsAt != null && t.endsAt <= now;
}
