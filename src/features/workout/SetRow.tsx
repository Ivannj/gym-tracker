import { useState } from 'react';
import { NumberField } from '@/components/ui/Fields';
import { Icon } from '@/components/ui/Icon';
import { updateSet } from '@/db/workouts';
import { TECHNIQUE_LABELS } from '@/domain/labels';
import type { SetEntry, SetPhase } from '@/domain/types';

export function SetRow({
  set,
  phases,
  perHand,
  onToggle,
  onDetails,
}: {
  set: SetEntry;
  phases: SetPhase[];
  perHand: boolean;
  onToggle: () => void;
  onDetails: () => void;
}) {
  const done = set.completedAt != null;
  const split = set.weightLeftKg != null || set.weightRightKg != null;
  const [pop, setPop] = useState(0);
  const tags: string[] = [];
  if (set.isWarmup) tags.push('Calentamiento');
  if (set.technique !== 'none') tags.push(TECHNIQUE_LABELS[set.technique] + (phases.length ? ` +${phases.length}` : ''));
  if (set.toFailure) tags.push('Fallo');
  if (set.rir != null) tags.push(`RIR ${set.rir}`);
  if (set.notes) tags.push('Nota');

  return (
    <div className={`rounded-xl transition-colors ${done ? 'bg-accent/10' : ''}`}>
      <div className="flex items-center gap-2 py-1.5 px-1">
        <button
          onClick={onDetails}
          className={`h-11 w-11 shrink-0 rounded-xl grid place-items-center text-sm font-bold tabular border ${
            set.isWarmup ? 'border-warn/40 text-warn' : 'border-line text-muted'
          } active:bg-surface-2`}
          aria-label={`Detalles de la serie ${set.setNumber}`}
        >
          {set.isWarmup ? 'C' : set.setNumber}
        </button>
        {split ? (
          <div className="flex flex-1 gap-1">
            <NumberField
              aria-label="Kg mano izquierda"
              placeholder="Izq"
              value={set.weightLeftKg}
              onCommit={(v) => void updateSet(set.id, { weightLeftKg: v })}
              className="h-11 min-w-0 flex-1 text-lg font-semibold"
            />
            <NumberField
              aria-label="Kg mano derecha"
              placeholder="Der"
              value={set.weightRightKg}
              onCommit={(v) => void updateSet(set.id, { weightRightKg: v })}
              className="h-11 min-w-0 flex-1 text-lg font-semibold"
            />
          </div>
        ) : (
          <NumberField
            aria-label={perHand ? 'Kg por mancuerna' : 'Kg'}
            placeholder="kg"
            value={set.weightKg}
            onCommit={(v) => void updateSet(set.id, { weightKg: v })}
            className="h-11 min-w-0 flex-1 text-lg font-semibold"
          />
        )}
        <NumberField
          aria-label="Repeticiones"
          placeholder="reps"
          decimal={false}
          value={set.reps}
          onCommit={(v) => void updateSet(set.id, { reps: v })}
          className="h-11 w-[4.5rem] shrink-0 text-lg font-semibold"
        />
        <button
          key={pop}
          onClick={() => {
            setPop((p) => p + 1);
            onToggle();
          }}
          disabled={!done && (set.reps == null || set.reps <= 0)}
          aria-label={done ? 'Desmarcar serie' : 'Guardar serie'}
          aria-pressed={done}
          className={`h-11 w-12 shrink-0 rounded-xl grid place-items-center border disabled:opacity-30 ${pop ? 'saved-pop' : ''} ${
            done ? 'bg-accent text-accent-ink border-accent' : 'bg-surface-2 border-line text-ink active:bg-line'
          }`}
        >
          <Icon name="check" size={22} strokeWidth={3} />
        </button>
      </div>
      {tags.length > 0 && <p className="text-[11px] text-muted pl-14 pb-1.5 -mt-0.5">{tags.join(' · ')}</p>}
    </div>
  );
}
