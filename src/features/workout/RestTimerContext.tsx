import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as T from '@/domain/timer';
import { useSettings } from '@/db/hooks';
import { beep, unlockAudio } from '@/lib/sound';

const KEY = 'gym-tracker.rest-timer';

interface Ctx {
  timer: T.RestTimerState | null;
  remaining: number;
  finished: boolean;
  start: (seconds: number, label: string) => void;
  pause: () => void;
  resume: () => void;
  add: (s: number) => void;
  reset: () => void;
  stop: () => void;
}

const RestTimerCtx = createContext<Ctx | null>(null);

function load(): T.RestTimerState | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as T.RestTimerState) : null;
  } catch {
    return null;
  }
}

export function RestTimerProvider({ children }: { children: ReactNode }) {
  const [timer, setTimer] = useState<T.RestTimerState | null>(load);
  const [now, setNow] = useState(Date.now());
  const beeped = useRef(false);
  const settings = useSettings();

  useEffect(() => {
    if (timer) localStorage.setItem(KEY, JSON.stringify(timer));
    else localStorage.removeItem(KEY);
    beeped.current = timer ? T.isFinished(timer) : false;
  }, [timer]);

  useEffect(() => {
    if (!timer) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [timer]);

  const finished = timer ? T.isFinished(timer, now) : false;
  useEffect(() => {
    if (finished && !beeped.current) {
      beeped.current = true;
      if (settings?.timerSound !== false) beep();
    }
  }, [finished, settings?.timerSound]);

  const start = useCallback((seconds: number, label: string) => {
    unlockAudio();
    if (seconds <= 0) return;
    setTimer(T.startTimer(seconds, label));
    setNow(Date.now());
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      timer,
      remaining: timer ? T.remaining(timer, now) : 0,
      finished,
      start,
      pause: () => setTimer((t) => (t ? T.pause(t) : t)),
      resume: () => {
        unlockAudio();
        setTimer((t) => (t ? T.resume(t) : t));
      },
      add: (s: number) => setTimer((t) => (t ? T.addTime(t, s) : t)),
      reset: () => setTimer((t) => (t ? T.reset(t) : t)),
      stop: () => setTimer(null),
    }),
    [timer, now, finished, start],
  );

  return <RestTimerCtx.Provider value={value}>{children}</RestTimerCtx.Provider>;
}

export function useRestTimer(): Ctx {
  const c = useContext(RestTimerCtx);
  if (!c) throw new Error('RestTimerProvider no encontrado');
  return c;
}
