import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Badge, Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Sheet } from '@/components/ui/Sheet';
import { alive } from '@/db/repo';
import { db } from '@/db/schema';
import { addSet, lastPerformance, setExerciseCompleted, setsForExercise, swapExercise, toggleSetDone } from '@/db/workouts';
import { bestMark, roundKg } from '@/domain/calc';
import { TECHNIQUE_LABELS } from '@/domain/labels';
import type { Exercise, SessionExercise, SetEntry, SetPhase } from '@/domain/types';
import { formatShortDate } from '@/lib/dates';
import { restLabel } from '@/features/routines/RoutineDetailPage';
import { useRestTimer } from './RestTimerContext';
import { SetDetailSheet } from './SetDetailSheet';
import { SetRow } from './SetRow';
import { ExerciseThumb } from '@/features/exercises/ExercisesPage';

export function ExerciseBlock({
  se,
  sets,
  phases,
  exercises,
  supersetPosition,
  nextInSuperset,
}: {
  se: SessionExercise;
  sets: SetEntry[];
  phases: SetPhase[];
  exercises: Map<string, Exercise>;
  supersetPosition: 'none' | 'first' | 'middle' | 'last';
  nextInSuperset?: string;
}) {
  const ex = exercises.get(se.performedExerciseId);
  const planned = exercises.get(se.plannedExerciseId);
  const timer = useRestTimer();
  const [detail, setDetail] = useState<string | null>(null);
  const [swapOpen, setSwapOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(se.completed);

  const history = useLiveQuery(async () => {
    const last = await lastPerformance(se.performedExerciseId, se.sessionId);
    const all = (await setsForExercise(se.performedExerciseId)).filter((s) => s.sessionId !== se.sessionId);
    return { last, best: bestMark(all) };
  }, [se.performedExerciseId, se.sessionId]);

  const options = useLiveQuery(async () => {
    if (!se.templateExerciseId) return [];
    const alts = alive(await db.exerciseAlternatives.where('templateExerciseId').equals(se.templateExerciseId).toArray()).sort(
      (a, b) => a.order - b.order,
    );
    return [se.plannedExerciseId, ...alts.map((a) => a.exerciseId)];
  }, [se.templateExerciseId, se.plannedExerciseId]);

  const doneCount = sets.filter((s) => s.completedAt && !s.isWarmup).length;

  const onToggle = async (s: SetEntry) => {
    const nowDone = await toggleSetDone(s.id);
    if (!nowDone) return;
    // En superserie, el descanso llega tras el último ejercicio del grupo.
    if (se.target.restSeconds > 0) timer.start(se.target.restSeconds, ex?.name ?? '');
    const remaining = sets.filter((x) => x.id !== s.id && !x.completedAt && !x.isWarmup).length;
    if (remaining === 0 && !se.completed) {
      await setExerciseCompleted(se.id, true);
    }
  };

  const ssClasses =
    supersetPosition === 'none'
      ? ''
      : `border-l-4 border-l-accent ${supersetPosition === 'first' ? 'rounded-b-md' : supersetPosition === 'last' ? 'rounded-t-md' : 'rounded-md'}`;

  return (
    <Card className={`${ssClasses} ${se.completed ? 'opacity-80' : ''}`}>
      <button className="w-full text-left p-4 pb-2 flex items-start gap-3" onClick={() => setCollapsed(!collapsed)} aria-expanded={!collapsed}>
        {ex && <ExerciseThumb ex={ex} size={44} />}
        <div className="flex-1 min-w-0">
          <p className="text-[17px] font-bold leading-snug">{ex?.name ?? '…'}</p>
          {se.isAlternative && planned && <p className="text-xs text-warn mt-0.5">Alternativa de: {planned.name}</p>}
          <p className="text-sm text-muted mt-0.5 tabular">
            Objetivo: {se.target.sets} × {se.target.repMin}-{se.target.repMax} · {restLabel(se.target)}
          </p>
          {se.target.technique !== 'none' && (
            <div className="mt-1">
              <Badge tone="accent">{TECHNIQUE_LABELS[se.target.technique]} en la última serie</Badge>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {se.completed ? (
            <span className="h-7 w-7 grid place-items-center rounded-full bg-accent text-accent-ink">
              <Icon name="check" size={16} strokeWidth={3} />
            </span>
          ) : (
            <span className="text-sm text-muted tabular">
              {doneCount}/{se.target.sets}
            </span>
          )}
          <Icon name={collapsed ? 'chevronDown' : 'chevronUp'} size={18} className="text-muted" />
        </div>
      </button>

      {!collapsed && (
        <div className="px-3 pb-3">
          <div className="mx-1 mb-2 rounded-xl bg-surface-2 px-3 py-2 text-[13px]">
            {history?.last ? (
              <p>
                <span className="text-muted">Última ({formatShortDate(new Date(history.last.date))}): </span>
                <span className="font-semibold tabular">{roundKg(history.last.topWeightKg)} kg</span>
                <span className="text-muted"> · </span>
                <span className="tabular">{history.last.sets.map((s) => s.reps).join(' / ')} reps</span>
              </p>
            ) : (
              <p className="text-muted">Primera vez con este ejercicio.</p>
            )}
            {history?.best && (
              <p className="text-muted mt-0.5">
                Mejor marca: <span className="text-ink tabular">{roundKg(history.best.weightKg)} kg × {history.best.reps}</span>
              </p>
            )}
          </div>

          <div className="flex text-[11px] uppercase tracking-wide text-muted px-1 gap-2">
            <span className="w-11 text-center">Serie</span>
            <span className="flex-1 text-center">{ex?.perHand ? 'kg c/u' : 'kg'}</span>
            <span className="w-[4.5rem] text-center">Reps</span>
            <span className="w-12" />
          </div>
          {sets.map((s) => (
            <SetRow
              key={s.id}
              set={s}
              phases={phases.filter((p) => p.setId === s.id)}
              perHand={ex?.perHand ?? false}
              onToggle={() => void onToggle(s)}
              onDetails={() => setDetail(s.id)}
            />
          ))}
          {nextInSuperset && !se.completed && <p className="text-xs text-accent px-1 mt-1">Sin descanso: sigue con {nextInSuperset}.</p>}

          <div className="grid grid-cols-3 gap-2 mt-2">
            <Button size="sm" onClick={() => void addSet(se.id)}>
              <Icon name="plus" size={16} /> Serie
            </Button>
            <Button size="sm" onClick={() => setSwapOpen(true)} disabled={!options || options.length < 2}>
              <Icon name="swap" size={16} /> Cambiar
            </Button>
            <Button size="sm" variant={se.completed ? 'ghost' : 'secondary'} onClick={() => void setExerciseCompleted(se.id, !se.completed)}>
              {se.completed ? 'Reabrir' : 'Completar'}
            </Button>
          </div>
        </div>
      )}

      {detail && <SetDetailSheet setId={detail} perHand={ex?.perHand ?? false} onClose={() => setDetail(null)} />}

      <Sheet open={swapOpen} onClose={() => setSwapOpen(false)} title="Cambiar ejercicio">
        <p className="text-sm text-muted mb-3">
          Cada ejercicio guarda su propio historial. {doneCount > 0 ? 'Las series ya hechas se quedan con el ejercicio actual.' : ''}
        </p>
        <ul className="space-y-2">
          {options?.map((id) => {
            const e = exercises.get(id);
            const current = id === se.performedExerciseId;
            return (
              <li key={id}>
                <button
                  disabled={current}
                  onClick={async () => {
                    await swapExercise(se.id, id);
                    setSwapOpen(false);
                  }}
                  className={`w-full text-left rounded-xl border px-4 py-3 ${current ? 'border-accent bg-accent/10' : 'border-line bg-surface-2 active:bg-line'}`}
                >
                  <p className="font-medium">{e?.name}</p>
                  <p className="text-xs text-muted">{id === se.plannedExerciseId ? 'Programado' : 'Alternativa'}{current ? ' · actual' : ''}</p>
                </button>
              </li>
            );
          })}
        </ul>
        {ex && (
          <Link to={`/ejercicios/${ex.id}`} className="block text-center text-sm text-muted mt-4">
            Ver técnica de {ex.name}
          </Link>
        )}
      </Sheet>
    </Card>
  );
}
