import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Empty } from '@/components/ui/Card';
import { Label } from '@/components/ui/Fields';
import { Sheet } from '@/components/ui/Sheet';
import { useActiveSession, useExercisesMap, useSettings } from '@/db/hooks';
import { alive } from '@/db/repo';
import { db } from '@/db/schema';
import { discardSession, finishSession } from '@/db/workouts';
import { roundKg, totalVolume, workingSetCount } from '@/domain/calc';
import { formatClock } from '@/lib/dates';
import { useWakeLock } from '@/lib/wakeLock';
import { CardioSection } from './CardioSection';
import { ExerciseBlock } from './ExerciseBlock';
import { useRestTimer } from './RestTimerContext';

export function WorkoutPage() {
  const navigate = useNavigate();
  const session = useActiveSession();
  const exercises = useExercisesMap();
  const settings = useSettings();
  const timer = useRestTimer();
  const [now, setNow] = useState(Date.now());
  const [finishOpen, setFinishOpen] = useState(false);
  const [notes, setNotes] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  useWakeLock(!!session && settings?.keepScreenOn !== false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const data = useLiveQuery(async () => {
    if (!session) return null;
    const ses = alive(await db.sessionExercises.where('sessionId').equals(session.id).toArray()).sort((a, b) => a.order - b.order);
    const sets = alive(await db.sets.where('sessionId').equals(session.id).toArray()).sort((a, b) => a.setNumber - b.setNumber);
    const phases = alive(await db.setPhases.where('sessionId').equals(session.id).toArray());
    return { ses, sets, phases };
  }, [session?.id]);

  if (session === undefined) return null;
  if (session === null) {
    return (
      <div className="pt-[calc(var(--safe-top)+24px)]">
        <Empty>No hay ningún entrenamiento en curso.</Empty>
        <Button variant="primary" block onClick={() => navigate('/')}>
          Ir a Inicio
        </Button>
      </div>
    );
  }

  const elapsed = (now - new Date(session.startedAt).getTime()) / 1000;
  const volume = data && exercises ? totalVolume({ sets: data.sets, phases: data.phases, exercises }) : 0;
  const setCount = data ? workingSetCount(data.sets) : 0;

  const finish = async () => {
    await finishSession(session.id, notes || undefined);
    timer.stop();
    navigate(`/historial/${session.id}`, { replace: true });
  };
  const discard = async () => {
    await discardSession(session.id);
    timer.stop();
    navigate('/', { replace: true });
  };

  return (
    <div>
      <header className="sticky top-0 z-30 -mx-4 px-4 pt-[calc(var(--safe-top)+8px)] pb-3 bg-bg/95 backdrop-blur border-b border-line">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-2xl font-black tracking-tight">{session.templateName}</p>
            <p className="text-sm text-muted tabular">
              {formatClock(elapsed)} · {setCount} series · {roundKg(volume)} kg
            </p>
          </div>
          <Button variant="primary" onClick={() => setFinishOpen(true)}>
            Finalizar
          </Button>
        </div>
      </header>

      <div className="mt-4 space-y-3">
        {data && exercises &&
          data.ses.map((se, i) => {
            const prev = data.ses[i - 1];
            const next = data.ses[i + 1];
            const g = se.supersetGroup;
            const inPrev = !!g && prev?.supersetGroup === g;
            const inNext = !!g && next?.supersetGroup === g;
            const pos = !g || (!inPrev && !inNext) ? 'none' : !inPrev ? 'first' : !inNext ? 'last' : 'middle';
            return (
              <div key={se.id} className={inPrev ? '-mt-2' : ''}>
                {g && !inPrev && inNext && <p className="text-xs font-semibold text-accent mb-1 ml-1">SUPERSERIE {g}</p>}
                <ExerciseBlock
                  se={se}
                  sets={data.sets.filter((s) => s.sessionExerciseId === se.id)}
                  phases={data.phases}
                  exercises={exercises}
                  supersetPosition={pos}
                  nextInSuperset={inNext ? exercises.get(next.performedExerciseId)?.name : undefined}
                />
              </div>
            );
          })}
        <CardioSection sessionId={session.id} />
      </div>

      <Sheet open={finishOpen} onClose={() => {
          setFinishOpen(false);
          setConfirmDiscard(false);
        }} title="Finalizar entrenamiento">
        <p className="text-sm text-muted">
          {setCount} series · {roundKg(volume)} kg de volumen · {formatClock(elapsed)}. Las series sin marcar con ✓ no se guardarán.
        </p>
        <label className="block mt-3">
          <Label>Notas de la sesión</Label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Opcional: sensaciones, molestias, máquinas ocupadas…"
            className="w-full bg-surface-2 border border-line rounded-xl p-3 outline-none focus:border-accent"
          />
        </label>
        <Button variant="primary" size="lg" block className="mt-4" onClick={() => void finish()}>
          Guardar y finalizar
        </Button>
        <Button variant="danger" block className="mt-3" onClick={() => (confirmDiscard ? void discard() : setConfirmDiscard(true))}>
          {confirmDiscard ? 'Toca otra vez para descartar todo' : 'Descartar entrenamiento'}
        </Button>
      </Sheet>
    </div>
  );
}
