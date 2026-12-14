import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/Fields';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/ui/PageHeader';
import { useExercisesMap } from '@/db/hooks';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '@/domain/labels';
import type { Exercise, Muscle } from '@/domain/types';

const ORDER: Muscle[] = ['pecho', 'espalda', 'hombros', 'deltoides_posterior', 'biceps', 'triceps', 'antebrazo', 'cuadriceps', 'isquiotibiales', 'gluteos', 'gemelos'];

export function ExerciseThumb({ ex, size = 48 }: { ex: Exercise; size?: number }) {
  const base = import.meta.env.BASE_URL;
  return ex.images?.[0] ? (
    <img src={`${base}${ex.images[0]}`} alt="" width={size} height={size} className="rounded-xl object-cover bg-surface-2" style={{ width: size, height: size }} loading="lazy" />
  ) : (
    <div className="rounded-xl bg-surface-2 grid place-items-center text-muted shrink-0" style={{ width: size, height: size }}>
      <Icon name="dumbbell" size={size * 0.45} />
    </div>
  );
}

export function ExercisesPage() {
  const map = useExercisesMap();
  const [q, setQ] = useState('');
  const groups = useMemo(() => {
    const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const list = [...(map?.values() ?? [])].filter((e) => !e.deletedAt && !e.archived && (!q || norm(e.name).includes(norm(q))));
    return ORDER.map((m) => ({ m, items: list.filter((e) => e.primaryMuscles[0] === m).sort((a, b) => a.name.localeCompare(b.name, 'es')) })).filter((g) => g.items.length);
  }, [map, q]);
  return (
    <div>
      <PageHeader title="Ejercicios" subtitle="Técnica, músculos y tu historial de cada ejercicio." />
      <TextField placeholder="Buscar ejercicio" value={q} onChange={(e) => setQ(e.target.value)} className="mt-2" />
      {groups.map((g) => (
        <section key={g.m}>
          <h2 className="mt-5 mb-2 px-1 text-[13px] font-semibold uppercase tracking-wider text-muted">{MUSCLE_LABELS[g.m]}</h2>
          <Card className="divide-y divide-line">
            {g.items.map((e) => (
              <Link key={e.id} to={`/ejercicios/${e.id}`} className="flex items-center gap-3 p-3 active:bg-surface-2">
                <ExerciseThumb ex={e} />
                <div className="flex-1 min-w-0">
                  <p className="font-medium leading-snug">{e.name}</p>
                  <p className="text-xs text-muted">{EQUIPMENT_LABELS[e.equipment]}</p>
                </div>
                <Icon name="chevronRight" className="text-muted" size={18} />
              </Link>
            ))}
          </Card>
        </section>
      ))}
    </div>
  );
}
