import { useMemo, useState } from 'react';
import { Sheet } from '@/components/ui/Sheet';
import { TextField } from '@/components/ui/Fields';
import { useExercisesMap } from '@/db/hooks';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '@/domain/labels';
import type { Exercise } from '@/domain/types';

export function ExercisePicker({
  open,
  onClose,
  onPick,
  title = 'Elegir ejercicio',
  exclude = [],
}: {
  open: boolean;
  onClose: () => void;
  onPick: (e: Exercise) => void;
  title?: string;
  exclude?: string[];
}) {
  const map = useExercisesMap();
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const nq = norm(q);
    return [...(map?.values() ?? [])]
      .filter((e) => !e.deletedAt && !e.archived && !exclude.includes(e.id))
      .filter((e) => !nq || norm(e.name).includes(nq) || e.primaryMuscles.some((m) => norm(MUSCLE_LABELS[m]).includes(nq)))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [map, q, exclude]);
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <TextField placeholder="Buscar por nombre o músculo" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="mt-3 divide-y divide-line">
        {list.map((e) => (
          <li key={e.id}>
            <button
              className="w-full text-left py-3 active:bg-surface-2"
              onClick={() => {
                onPick(e);
                onClose();
              }}
            >
              <p className="font-medium">{e.name}</p>
              <p className="text-xs text-muted">
                {e.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')} · {EQUIPMENT_LABELS[e.equipment]}
              </p>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
