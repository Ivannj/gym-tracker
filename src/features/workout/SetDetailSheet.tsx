import { useLiveQuery } from 'dexie-react-hooks';
import { Button } from '@/components/ui/Button';
import { Label, NumberField, Segmented, TextField, Toggle } from '@/components/ui/Fields';
import { Icon } from '@/components/ui/Icon';
import { Sheet } from '@/components/ui/Sheet';
import { alive } from '@/db/repo';
import { db } from '@/db/schema';
import { addPhase, deletePhase, deleteSet, updatePhase, updateSet } from '@/db/workouts';
import type { SetEntry, Technique } from '@/domain/types';

const RIR_OPTIONS = [
  { value: -1, label: '—' },
  { value: 0, label: '0' },
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4+' },
];

export function SetDetailSheet({ setId, perHand, onClose }: { setId: string; perHand: boolean; onClose: () => void }) {
  const set = useLiveQuery(() => db.sets.get(setId), [setId]);
  const phases = useLiveQuery(async () => alive(await db.setPhases.where('setId').equals(setId).toArray()).sort((a, b) => a.order - b.order), [setId]);
  if (!set) return null;
  const upd = (c: Partial<SetEntry>) => void updateSet(set.id, c);
  const split = set.weightLeftKg != null || set.weightRightKg != null;

  return (
    <Sheet open onClose={onClose} title={`Serie ${set.setNumber}`}>
      <Label>Repeticiones en reserva (RIR)</Label>
      <Segmented<number>
        options={RIR_OPTIONS}
        value={set.rir ?? -1}
        onChange={(v) => upd({ rir: v < 0 ? null : v, ...(v === 0 ? { toFailure: true } : {}) })}
      />
      <div className="mt-2 divide-y divide-line">
        <Toggle checked={set.toFailure} onChange={(v) => upd({ toFailure: v })} label="Llegué al fallo técnico" />
        <Toggle checked={set.isWarmup} onChange={(v) => upd({ isWarmup: v })} label="Serie de calentamiento (no cuenta en estadísticas)" />
        {perHand && (
          <Toggle
            checked={split}
            onChange={(v) =>
              upd(
                v
                  ? { weightLeftKg: set.weightKg, weightRightKg: set.weightKg, weightKg: null }
                  : { weightKg: Math.max(set.weightLeftKg ?? 0, set.weightRightKg ?? 0) || null, weightLeftKg: null, weightRightKg: null },
              )
            }
            label="Peso distinto en cada mano"
          />
        )}
      </div>

      <div className="mt-3">
        <Label>Técnica</Label>
        <Segmented<Technique>
          options={[
            { value: 'none', label: 'Normal' },
            { value: 'dropset', label: 'Drop set' },
            { value: 'restpause', label: 'Rest-pause' },
          ]}
          value={set.technique}
          onChange={(v) => upd({ technique: v })}
        />
      </div>

      {set.technique !== 'none' && (
        <div className="mt-3 rounded-2xl border border-line p-3">
          <p className="text-sm font-medium">{set.technique === 'dropset' ? 'Bajadas de peso' : 'Mini-series tras 15-20 s'}</p>
          <p className="text-xs text-muted mb-2">
            Cuentan como una sola serie; su volumen se suma. {perHand ? 'Peso por mancuerna.' : ''}
          </p>
          {phases?.map((p, i) => (
            <div key={p.id} className="flex items-center gap-2 py-1">
              <span className="w-8 text-xs text-muted">+{i + 1}</span>
              <NumberField aria-label="Kg de la fase" value={p.weightKg} onCommit={(v) => void updatePhase(p.id, { weightKg: v ?? 0 })} className="h-11 flex-1 text-lg" />
              <span className="text-xs text-muted">kg</span>
              <NumberField aria-label="Reps de la fase" decimal={false} value={p.reps} onCommit={(v) => void updatePhase(p.id, { reps: v ?? 0 })} className="h-11 w-20 text-lg" />
              <span className="text-xs text-muted">reps</span>
              <button aria-label="Quitar fase" className="h-10 w-10 grid place-items-center text-danger" onClick={() => void deletePhase(p.id)}>
                <Icon name="trash" size={16} />
              </button>
            </div>
          ))}
          <Button size="sm" className="mt-2" onClick={() => void addPhase(set.id)}>
            <Icon name="plus" size={16} /> {set.technique === 'dropset' ? 'Añadir bajada' : 'Añadir mini-serie'}
          </Button>
        </div>
      )}

      <label className="block mt-3">
        <Label>Notas</Label>
        <TextField defaultValue={set.notes} placeholder="Opcional" onBlur={(e) => upd({ notes: e.target.value })} />
      </label>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <Button
          variant="danger"
          onClick={() => {
            void deleteSet(set.id);
            onClose();
          }}
        >
          <Icon name="trash" size={16} /> Eliminar serie
        </Button>
        <Button variant="primary" onClick={onClose}>
          Listo
        </Button>
      </div>
    </Sheet>
  );
}
