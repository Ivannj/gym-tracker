import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { NumberField } from '@/components/ui/Fields';
import { Sheet } from '@/components/ui/Sheet';
import { alive } from '@/db/repo';
import { db } from '@/db/schema';
import { addBodyWeight } from '@/db/workouts';
import { roundKg } from '@/domain/calc';
import { formatShortDate, toLocalDate } from '@/lib/dates';

export function useBodyWeights() {
  return useLiveQuery(async () => alive(await db.bodyWeightEntries.orderBy('measuredAt').toArray()), []);
}

export function BodyWeightCard() {
  const entries = useBodyWeights();
  const [open, setOpen] = useState(false);
  const last = entries?.[entries.length - 1];
  const prev = entries && entries.length > 1 ? entries[entries.length - 2] : undefined;
  const diff = last && prev ? last.weightKg - prev.weightKg : null;
  return (
    <>
      <Card className="p-4 flex items-center justify-between">
        {last ? (
          <div>
            <p className="text-2xl font-bold tabular">{roundKg(last.weightKg)} kg</p>
            <p className="text-sm text-muted">
              {formatShortDate(new Date(last.measuredAt))}
              {diff != null && diff !== 0 && ` · ${diff > 0 ? '+' : ''}${roundKg(diff)} kg`}
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted">Sin registros de peso.</p>
        )}
        <Button onClick={() => setOpen(true)}>Registrar</Button>
      </Card>
      <BodyWeightSheet open={open} onClose={() => setOpen(false)} initial={last?.weightKg ?? null} />
    </>
  );
}

export function BodyWeightSheet({ open, onClose, initial }: { open: boolean; onClose: () => void; initial: number | null }) {
  const [value, setValue] = useState<number | null>(initial);
  const [date, setDate] = useState(() => toLocalDate());
  useEffect(() => {
    if (open) {
      setValue(initial);
      setDate(toLocalDate());
    }
  }, [open, initial]);
  const save = async () => {
    if (value == null || value <= 0) return;
    const [y, m, d] = date.split('-').map(Number);
    const now = new Date();
    await addBodyWeight(value, new Date(y, m - 1, d, now.getHours(), now.getMinutes()));
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Registrar peso corporal">
      <div className="flex items-center gap-3">
        <NumberField value={value} onCommit={setValue} className="h-16 flex-1 text-3xl font-bold" aria-label="Peso en kg" autoFocus />
        <span className="text-xl text-muted">kg</span>
      </div>
      <label className="block mt-3">
        <span className="block text-xs text-muted mb-1">Fecha</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full h-11 bg-surface-2 border border-line rounded-xl px-3" />
      </label>
      <Button variant="primary" size="lg" block className="mt-4" disabled={value == null || value <= 0} onClick={() => void save()}>
        Guardar
      </Button>
    </Sheet>
  );
}
