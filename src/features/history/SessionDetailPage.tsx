import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { NumberField } from '@/components/ui/Fields';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/ui/PageHeader';
import { useExercisesMap } from '@/db/hooks';
import { alive, patchRow } from '@/db/repo';
import { db } from '@/db/schema';
import { deleteSession, updateSet } from '@/db/workouts';
import { roundKg, sessionDurationMs, setVolume, totalVolume, workingSetCount } from '@/domain/calc';
import { CARDIO_LABELS, TECHNIQUE_LABELS } from '@/domain/labels';
import type { WorkoutSession } from '@/domain/types';
import { formatDuration, formatLongDate, formatTime } from '@/lib/dates';
import { CardioSection } from '@/features/workout/CardioSection';
import { SetDetailSheet } from '@/features/workout/SetDetailSheet';

export function SessionDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const exercises = useExercisesMap();
  const [editing, setEditing] = useState(false);
  const [detail, setDetail] = useState<{ id: string; perHand: boolean } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const data = useLiveQuery(async () => {
    const session = await db.workoutSessions.get(id);
    if (!session) return null;
    const ses = alive(await db.sessionExercises.where('sessionId').equals(id).toArray()).sort((a, b) => a.order - b.order);
    const sets = alive(await db.sets.where('sessionId').equals(id).toArray())
      .filter((s) => s.completedAt)
      .sort((a, b) => a.setNumber - b.setNumber);
    const phases = alive(await db.setPhases.where('sessionId').equals(id).toArray());
    const cardio = alive(await db.cardioSessions.where('sessionId').equals(id).toArray());
    return { session, ses, sets, phases, cardio };
  }, [id]);

  if (data === undefined || !exercises) return null;
  if (data === null || data.session.deletedAt) return <PageHeader title="Sesión no encontrada" back />;
  const { session, ses, sets, phases, cardio } = data;
  const dur = sessionDurationMs(session);

  return (
    <div>
      <PageHeader
        title={session.templateName}
        subtitle={
          <span className="first-letter:uppercase inline-block">
            {formatLongDate(new Date(session.startedAt))} · {formatTime(new Date(session.startedAt))}
          </span>
        }
        back
        action={
          <Button size="sm" variant={editing ? 'primary' : 'secondary'} className="mt-2" onClick={() => setEditing(!editing)}>
            {editing ? 'Hecho' : 'Corregir'}
          </Button>
        }
      />

      <Card className="mt-2 p-4 grid grid-cols-3 text-center">
        <div>
          <p className="text-lg font-bold">{dur ? formatDuration(dur) : '–'}</p>
          <p className="text-xs text-muted">Duración</p>
        </div>
        <div>
          <p className="text-lg font-bold tabular">{workingSetCount(sets)}</p>
          <p className="text-xs text-muted">Series</p>
        </div>
        <div>
          <p className="text-lg font-bold tabular">{roundKg(totalVolume({ sets, phases, exercises }))} kg</p>
          <p className="text-xs text-muted">Volumen</p>
        </div>
      </Card>

      <div className="mt-4 space-y-3">
        {ses.map((se) => {
          const ex = exercises.get(se.performedExerciseId);
          const list = sets.filter((s) => s.sessionExerciseId === se.id);
          if (list.length === 0 && !editing) return null;
          return (
            <Card key={se.id} className={`p-4 ${se.supersetGroup ? 'border-l-4 border-l-accent' : ''}`}>
              <Link to={`/ejercicios/${se.performedExerciseId}`} className="font-semibold">
                {ex?.name}
              </Link>
              {se.isAlternative && <p className="text-xs text-warn">Alternativa de: {exercises.get(se.plannedExerciseId)?.name}</p>}
              {list.length === 0 && <p className="text-sm text-muted mt-1">Sin series registradas.</p>}
              <ul className="mt-2 space-y-1">
                {list.map((s) => {
                  const ph = phases.filter((p) => p.setId === s.id).sort((a, b) => a.order - b.order);
                  const split = s.weightLeftKg != null || s.weightRightKg != null;
                  return (
                    <li key={s.id} className="flex items-center gap-2 text-sm tabular">
                      <span className={`w-6 text-muted ${s.isWarmup ? 'text-warn' : ''}`}>{s.isWarmup ? 'C' : s.setNumber}</span>
                      {editing && !split ? (
                        <>
                          <NumberField value={s.weightKg} onCommit={(v) => void updateSet(s.id, { weightKg: v })} className="h-10 w-20" aria-label="Kg" />
                          <span className="text-muted">×</span>
                          <NumberField value={s.reps} decimal={false} onCommit={(v) => void updateSet(s.id, { reps: v })} className="h-10 w-16" aria-label="Reps" />
                        </>
                      ) : (
                        <span className="flex-1">
                          {split ? `${roundKg(s.weightLeftKg ?? 0)} / ${roundKg(s.weightRightKg ?? 0)} kg` : `${roundKg(s.weightKg ?? 0)} kg${ex?.perHand ? ' c/u' : ''}`} × {s.reps}
                          {ph.length > 0 && <span className="text-muted"> → {ph.map((p) => `${roundKg(p.weightKg)}×${p.reps}`).join(' → ')}</span>}
                          <span className="text-muted text-xs">
                            {s.technique !== 'none' ? ` · ${TECHNIQUE_LABELS[s.technique]}` : ''}
                            {s.rir != null ? ` · RIR ${s.rir}` : ''}
                            {s.toFailure ? ' · fallo' : ''}
                          </span>
                          {s.notes && <span className="block text-xs text-muted">{s.notes}</span>}
                        </span>
                      )}
                      {editing ? (
                        <button className="ml-auto h-9 w-9 grid place-items-center rounded-lg bg-surface-2" aria-label="Más detalles" onClick={() => setDetail({ id: s.id, perHand: ex?.perHand ?? false })}>
                          <Icon name="edit" size={16} />
                        </button>
                      ) : (
                        <span className="text-xs text-muted">{roundKg(setVolume(s, ph, ex?.perHand ?? false))} kg</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>
          );
        })}

        {editing ? (
          <CardioSection sessionId={session.id} />
        ) : (
          cardio.length > 0 && (
            <Card className="p-4">
              <p className="font-semibold">Cardio</p>
              {cardio.map((c) => (
                <p key={c.id} className="text-sm mt-1">
                  {CARDIO_LABELS[c.type]} · {c.durationMin} min{c.rpe != null ? ` · intensidad ${c.rpe}/10` : ''}
                  {c.notes ? <span className="text-muted"> · {c.notes}</span> : null}
                </p>
              ))}
            </Card>
          )
        )}

        {editing ? (
          <Card className="p-4">
            <p className="text-xs text-muted mb-1">Notas</p>
            <textarea
              defaultValue={session.notes}
              rows={3}
              onBlur={(e) => void patchRow<WorkoutSession>('workoutSessions', session.id, { notes: e.target.value })}
              className="w-full bg-surface-2 border border-line rounded-xl p-3"
            />
          </Card>
        ) : (
          session.notes && (
            <Card className="p-4">
              <p className="text-xs text-muted mb-1">Notas</p>
              <p className="text-sm whitespace-pre-wrap">{session.notes}</p>
            </Card>
          )
        )}

        {editing && (
          <Button
            variant="danger"
            block
            onClick={async () => {
              if (!confirmDelete) return setConfirmDelete(true);
              await deleteSession(session.id);
              navigate('/historial', { replace: true });
            }}
          >
            <Icon name="trash" size={16} /> {confirmDelete ? 'Toca otra vez para borrar la sesión' : 'Borrar sesión'}
          </Button>
        )}
      </div>
      {detail && <SetDetailSheet setId={detail.id} perHand={detail.perHand} onClose={() => setDetail(null)} />}
    </div>
  );
}
