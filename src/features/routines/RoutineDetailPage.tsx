import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ExercisePicker } from '@/components/ExercisePicker';
import { Button } from '@/components/ui/Button';
import { Badge, Card } from '@/components/ui/Card';
import { Label, NumberField, Segmented, TextField } from '@/components/ui/Fields';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/ui/PageHeader';
import { Sheet } from '@/components/ui/Sheet';
import { useActiveSession, useExercisesMap } from '@/db/hooks';
import { alive } from '@/db/repo';
import {
  addAlternative,
  addExerciseToTemplate,
  moveTemplateExercise,
  removeAlternative,
  removeTemplateExercise,
  templateExercises,
  updateTemplate,
  updateTemplateExercise,
} from '@/db/routines';
import { db } from '@/db/schema';
import { startSession } from '@/db/workouts';
import { TECHNIQUE_LABELS } from '@/domain/labels';
import { ExerciseThumb } from '@/features/exercises/ExercisesPage';
import type { ExerciseAlternative, TemplateExercise, Technique } from '@/domain/types';

export function restLabel(t: { restSeconds: number; restMinSeconds: number | null }): string {
  if (t.restSeconds === 0) return 'sin descanso';
  return t.restMinSeconds != null ? `${t.restMinSeconds}-${t.restSeconds} s` : `${t.restSeconds} s`;
}

export function RoutineDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const template = useLiveQuery(() => db.workoutTemplates.get(id), [id]);
  const items = useLiveQuery(() => templateExercises(id), [id]);
  const alts = useLiveQuery(async () => {
    const all = alive(await db.exerciseAlternatives.toArray());
    const m = new Map<string, ExerciseAlternative[]>();
    for (const a of all.sort((x, y) => x.order - y.order)) m.set(a.templateExerciseId, [...(m.get(a.templateExerciseId) ?? []), a]);
    return m;
  }, []);
  const exercises = useExercisesMap();
  const active = useActiveSession();
  const [editing, setEditing] = useState(false);
  const [editItem, setEditItem] = useState<TemplateExercise | null>(null);
  const [adding, setAdding] = useState(false);

  if (template === undefined) return null;
  if (!template) return <PageHeader title="Rutina no encontrada" back />;

  const start = async () => {
    await startSession(template.id);
    navigate('/entreno');
  };

  return (
    <div>
      <PageHeader
        title={template.name}
        subtitle={template.muscleGroups.join(' · ')}
        back
        action={
          <Button size="sm" variant={editing ? 'primary' : 'secondary'} className="mt-2" onClick={() => setEditing(!editing)}>
            {editing ? 'Hecho' : 'Editar'}
          </Button>
        }
      />
      {editing ? (
        <Card className="p-4 mt-2 space-y-3">
          <label className="block">
            <Label>Nombre</Label>
            <TextField defaultValue={template.name} onBlur={(e) => e.target.value.trim() && void updateTemplate(template.id, { name: e.target.value.trim() })} />
          </label>
          <label className="block">
            <Label>Descripción</Label>
            <TextField defaultValue={template.description} onBlur={(e) => void updateTemplate(template.id, { description: e.target.value })} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label>
              <Label>Duración mín. (min)</Label>
              <NumberField className="h-11 w-full" decimal={false} value={template.estimatedMinutes[0]} onCommit={(v) => v && void updateTemplate(template.id, { estimatedMinutes: [v, template.estimatedMinutes[1]] })} />
            </label>
            <label>
              <Label>Duración máx. (min)</Label>
              <NumberField className="h-11 w-full" decimal={false} value={template.estimatedMinutes[1]} onCommit={(v) => v && void updateTemplate(template.id, { estimatedMinutes: [template.estimatedMinutes[0], v] })} />
            </label>
          </div>
          <p className="text-xs text-muted">Los cambios solo afectan a entrenamientos futuros: el historial guarda cómo era la rutina cada día.</p>
        </Card>
      ) : (
        <p className="text-sm text-muted mt-1">
          {template.description} {items?.length ?? 0} ejercicios · {template.estimatedMinutes[0]}-{template.estimatedMinutes[1]} min de fuerza + cardio.
        </p>
      )}

      <div className="mt-4 space-y-2">
        {items?.map((t, i) => {
          const ex = exercises?.get(t.exerciseId);
          const prevSuperset = i > 0 && t.supersetGroup && items[i - 1].supersetGroup === t.supersetGroup;
          const nextSuperset = i < items.length - 1 && t.supersetGroup && items[i + 1].supersetGroup === t.supersetGroup;
          return (
            <div key={t.id}>
              {t.supersetGroup && !prevSuperset && <p className="text-xs font-semibold text-accent mb-1 ml-1">SUPERSERIE {t.supersetGroup}</p>}
              <Card className={`p-4 ${t.supersetGroup ? 'border-l-4 border-l-accent' : ''} ${nextSuperset ? 'rounded-b-md' : ''} ${prevSuperset ? 'rounded-t-md -mt-1' : ''}`}>
                <div className="flex items-start gap-3">
                  {ex ? <ExerciseThumb ex={ex} size={44} /> : <span className="w-11" />}
                  <div className="flex-1 min-w-0">
                    <Link to={`/ejercicios/${t.exerciseId}`} className="font-semibold leading-snug">
                      {ex?.name ?? '…'}
                    </Link>
                    <p className="text-sm text-muted mt-0.5 tabular">
                      {t.sets} × {t.repMin}-{t.repMax} reps · {restLabel(t)}
                    </p>
                    {t.technique !== 'none' && (
                      <div className="mt-1">
                        <Badge tone="accent">{TECHNIQUE_LABELS[t.technique]} en la última serie</Badge>
                      </div>
                    )}
                    <p className="text-[13px] mt-1.5">
                      <span className="text-muted">Alternativa: </span>
                      {(alts?.get(t.id) ?? []).map((a) => exercises?.get(a.exerciseId)?.name).join(' · ') || '—'}
                    </p>
                    {t.notes && <p className="text-xs text-muted mt-1">{t.notes}</p>}
                  </div>
                  {editing && (
                    <div className="flex flex-col gap-1">
                      <button aria-label="Subir" className="h-8 w-8 grid place-items-center rounded-lg bg-surface-2" onClick={() => void moveTemplateExercise(t.id, -1)}>
                        <Icon name="chevronUp" size={16} />
                      </button>
                      <button aria-label="Editar" className="h-8 w-8 grid place-items-center rounded-lg bg-surface-2" onClick={() => setEditItem(t)}>
                        <Icon name="edit" size={16} />
                      </button>
                      <button aria-label="Bajar" className="h-8 w-8 grid place-items-center rounded-lg bg-surface-2" onClick={() => void moveTemplateExercise(t.id, 1)}>
                        <Icon name="chevronDown" size={16} />
                      </button>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          );
        })}
      </div>

      {editing ? (
        <Button block className="mt-4" onClick={() => setAdding(true)}>
          <Icon name="plus" size={18} /> Añadir ejercicio
        </Button>
      ) : (
        <Button variant="primary" size="lg" block className="mt-5" onClick={() => void start()} disabled={!!active}>
          {active ? 'Ya hay un entrenamiento en curso' : `INICIAR ${template.name}`}
        </Button>
      )}

      <ExercisePicker open={adding} onClose={() => setAdding(false)} onPick={(e) => void addExerciseToTemplate(template.id, e)} title="Añadir a la rutina" />
      {editItem && <EditItemSheet item={editItem} onClose={() => setEditItem(null)} alternatives={alts?.get(editItem.id) ?? []} />}
    </div>
  );
}

function EditItemSheet({ item, onClose, alternatives }: { item: TemplateExercise; onClose: () => void; alternatives: ExerciseAlternative[] }) {
  const exercises = useExercisesMap();
  const live = useLiveQuery(() => db.templateExercises.get(item.id), [item.id]) ?? item;
  const [picking, setPicking] = useState(false);
  const upd = (c: Partial<TemplateExercise>) => void updateTemplateExercise(item.id, c);
  return (
    <Sheet open onClose={onClose} title={exercises?.get(item.exerciseId)?.name ?? 'Ejercicio'}>
      <div className="grid grid-cols-3 gap-3">
        <label>
          <Label>Series</Label>
          <NumberField className="h-12 w-full text-lg" decimal={false} value={live.sets} onCommit={(v) => v && v > 0 && upd({ sets: v })} />
        </label>
        <label>
          <Label>Reps mín.</Label>
          <NumberField className="h-12 w-full text-lg" decimal={false} value={live.repMin} onCommit={(v) => v && upd({ repMin: v })} />
        </label>
        <label>
          <Label>Reps máx.</Label>
          <NumberField className="h-12 w-full text-lg" decimal={false} value={live.repMax} onCommit={(v) => v && upd({ repMax: v })} />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3 mt-3">
        <label>
          <Label>Descanso (s)</Label>
          <NumberField className="h-12 w-full text-lg" decimal={false} value={live.restSeconds} onCommit={(v) => upd({ restSeconds: v ?? 0 })} />
        </label>
        <label>
          <Label>Superserie (letra)</Label>
          <input
            className="h-12 w-full bg-surface-2 border border-line rounded-xl text-center text-lg uppercase"
            maxLength={1}
            defaultValue={live.supersetGroup ?? ''}
            onBlur={(e) => upd({ supersetGroup: e.target.value.trim().toUpperCase() || null })}
          />
        </label>
      </div>
      <div className="mt-3">
        <Label>Técnica en la última serie</Label>
        <Segmented<Technique>
          options={[
            { value: 'none', label: 'Normal' },
            { value: 'dropset', label: 'Drop set' },
            { value: 'restpause', label: 'Rest-pause' },
          ]}
          value={live.technique}
          onChange={(v) => upd({ technique: v })}
        />
      </div>
      <label className="block mt-3">
        <Label>Notas</Label>
        <TextField defaultValue={live.notes} onBlur={(e) => upd({ notes: e.target.value })} />
      </label>
      <div className="mt-4">
        <Label>Alternativas</Label>
        <ul className="space-y-2">
          {alternatives.map((a) => (
            <li key={a.id} className="flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2">
              <span className="text-sm">{exercises?.get(a.exerciseId)?.name}</span>
              <button
                aria-label="Quitar alternativa"
                className="h-8 w-8 grid place-items-center text-danger disabled:opacity-30"
                disabled={alternatives.length <= 1}
                title={alternatives.length <= 1 ? 'Cada ejercicio debe tener al menos una alternativa' : undefined}
                onClick={() => void removeAlternative(a.id)}
              >
                <Icon name="trash" size={16} />
              </button>
            </li>
          ))}
        </ul>
        <Button size="sm" className="mt-2" onClick={() => setPicking(true)}>
          <Icon name="plus" size={16} /> Añadir alternativa
        </Button>
      </div>
      <Button
        variant="danger"
        block
        className="mt-6"
        onClick={() => {
          void removeTemplateExercise(item.id);
          onClose();
        }}
      >
        Quitar de la rutina
      </Button>
      <ExercisePicker
        open={picking}
        onClose={() => setPicking(false)}
        title="Añadir alternativa"
        exclude={[item.exerciseId, ...alternatives.map((a) => a.exerciseId)]}
        onPick={(e) => void addAlternative(item.id, e.id)}
      />
    </Sheet>
  );
}
