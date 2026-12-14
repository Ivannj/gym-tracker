import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useParams } from 'react-router';
import { Badge, Card, SectionTitle } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { alive } from '@/db/repo';
import { db } from '@/db/schema';
import { setsForExercise } from '@/db/workouts';
import { bestMark, displayWeight, performanceBySession, roundKg } from '@/domain/calc';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '@/domain/labels';
import { formatShortDate } from '@/lib/dates';
import { ExerciseThumb } from './ExercisesPage';

export function ExerciseDetailPage() {
  const { id = '' } = useParams();
  const ex = useLiveQuery(() => db.exercises.get(id), [id]);
  const history = useLiveQuery(async () => {
    const sets = await setsForExercise(id);
    return { perf: performanceBySession(sets), best: bestMark(sets) };
  }, [id]);
  const usedIn = useLiveQuery(async () => {
    const tex = alive(await db.templateExercises.where('exerciseId').equals(id).toArray()).filter((t) => !t.archived);
    const alts = alive(await db.exerciseAlternatives.toArray()).filter((a) => a.exerciseId === id);
    const altParents = await db.templateExercises.bulkGet(alts.map((a) => a.templateExerciseId));
    const templates = new Map((await db.workoutTemplates.toArray()).map((t) => [t.id, t]));
    // Ejercicios relacionados: alternativas cuando es principal, y el principal cuando es alternativa.
    const related = new Set<string>();
    for (const t of tex) for (const a of alive(await db.exerciseAlternatives.where('templateExerciseId').equals(t.id).toArray())) related.add(a.exerciseId);
    for (const p of altParents) if (p && !p.archived && !p.deletedAt) related.add(p.exerciseId);
    related.delete(id);
    return {
      main: [...new Set(tex.map((t) => templates.get(t.templateId)?.name).filter(Boolean))] as string[],
      alt: [...new Set(altParents.filter((p) => p && !p.archived && !p.deletedAt).map((p) => templates.get(p!.templateId)?.name).filter(Boolean))] as string[],
      related: [...related],
    };
  }, [id]);
  const relatedEx = useLiveQuery(async () => (usedIn ? (await db.exercises.bulkGet(usedIn.related)).filter(Boolean) : []), [usedIn]);

  if (ex === undefined) return null;
  if (!ex) return <PageHeader title="Ejercicio no encontrado" back />;

  return (
    <div>
      <PageHeader title={ex.name} back />
      {ex.images.length > 0 && (
        <div className="grid grid-cols-2 gap-2 mt-2">
          {ex.images.map((src, i) => (
            <figure key={src} className="relative">
              <img src={`${import.meta.env.BASE_URL}${src}`} alt={`${ex.name}: posición ${i === 0 ? 'inicial' : 'final'}`} className="w-full aspect-[3/2] rounded-xl object-cover bg-surface-2" />
              <figcaption className="absolute left-1.5 top-1.5 rounded bg-black/60 px-1.5 text-[11px]">{i === 0 ? 'Inicio' : 'Final'}</figcaption>
            </figure>
          ))}
        </div>
      )}
      <div className="flex gap-4 items-center mt-3">
        {ex.images.length === 0 && <ExerciseThumb ex={ex} size={72} />}
        <div className="space-y-1">
          <p className="text-sm">
            <span className="text-muted">Principal: </span>
            {ex.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
          </p>
          {ex.secondaryMuscles.length > 0 && (
            <p className="text-sm">
              <span className="text-muted">Secundario: </span>
              {ex.secondaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
            </p>
          )}
          <Badge>{EQUIPMENT_LABELS[ex.equipment]}</Badge>
        </div>
      </div>

      {ex.description.length > 0 && (
        <>
          <SectionTitle>Técnica</SectionTitle>
          <Card className="p-4">
            <ul className="space-y-2">
              {ex.description.map((d, i) => (
                <li key={i} className="flex gap-3 text-[15px]">
                  <span className="text-accent font-bold">{i + 1}</span>
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}

      {usedIn && (usedIn.main.length > 0 || usedIn.alt.length > 0) && (
        <>
          <SectionTitle>En tus rutinas</SectionTitle>
          <Card className="p-4 text-sm space-y-1">
            {usedIn.main.length > 0 && <p>Ejercicio de {usedIn.main.join(', ')}.</p>}
            {usedIn.alt.length > 0 && <p>Alternativa en {usedIn.alt.join(', ')}.</p>}
            {relatedEx && relatedEx.length > 0 && (
              <p className="text-muted">
                Relacionado:{' '}
                {relatedEx.map((r, i) => (
                  <span key={r!.id}>
                    {i > 0 && ' · '}
                    <Link className="text-ink underline decoration-line" to={`/ejercicios/${r!.id}`}>
                      {r!.name}
                    </Link>
                  </span>
                ))}
              </p>
            )}
          </Card>
        </>
      )}

      <SectionTitle>Tu historial</SectionTitle>
      {history && history.perf.length > 0 ? (
        <Card className="divide-y divide-line">
          {history.best && (
            <div className="p-3 text-sm">
              Mejor marca: <span className="font-semibold tabular">{roundKg(history.best.weightKg)} kg × {history.best.reps}</span>
              <span className="text-muted"> ({formatShortDate(new Date(history.best.date))})</span>
            </div>
          )}
          {history.perf.slice(0, 10).map((p) => (
            <Link key={p.sessionId} to={`/historial/${p.sessionId}`} className="block p-3 active:bg-surface-2">
              <p className="text-sm font-medium">{formatShortDate(new Date(p.date))}</p>
              <p className="text-xs text-muted tabular">{p.sets.map((s) => `${roundKg(displayWeight(s))}×${s.reps}`).join(' · ')}</p>
            </Link>
          ))}
        </Card>
      ) : (
        <Card className="p-4 text-sm text-muted">Aún no has hecho este ejercicio.</Card>
      )}
    </div>
  );
}
