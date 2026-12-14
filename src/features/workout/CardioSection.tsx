import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Label, NumberField, Segmented, TextField } from '@/components/ui/Fields';
import { Icon } from '@/components/ui/Icon';
import { Sheet } from '@/components/ui/Sheet';
import { alive, softDelete } from '@/db/repo';
import { db } from '@/db/schema';
import { addCardio } from '@/db/workouts';
import { CARDIO_LABELS } from '@/domain/labels';
import type { CardioType } from '@/domain/types';

export function CardioSection({ sessionId }: { sessionId: string }) {
  const entries = useLiveQuery(async () => alive(await db.cardioSessions.where('sessionId').equals(sessionId).toArray()), [sessionId]);
  const [open, setOpen] = useState(false);
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-bold">Cardio</p>
          <p className="text-xs text-muted">Objetivo orientativo: 20-30 min. No suma al volumen de fuerza.</p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Icon name="plus" size={16} /> Añadir
        </Button>
      </div>
      {entries && entries.length > 0 && (
        <ul className="mt-3 space-y-2">
          {entries.map((c) => (
            <li key={c.id} className="flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2">
              <div>
                <p className="text-sm font-medium">
                  {CARDIO_LABELS[c.type]} · {c.durationMin} min
                </p>
                {(c.rpe != null || c.notes) && (
                  <p className="text-xs text-muted">
                    {c.rpe != null ? `Intensidad ${c.rpe}/10` : ''}
                    {c.rpe != null && c.notes ? ' · ' : ''}
                    {c.notes}
                  </p>
                )}
              </div>
              <button aria-label="Eliminar cardio" className="h-9 w-9 grid place-items-center text-danger" onClick={() => void softDelete('cardioSessions', [c.id])}>
                <Icon name="trash" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <CardioSheet open={open} onClose={() => setOpen(false)} sessionId={sessionId} />
    </Card>
  );
}

function CardioSheet({ open, onClose, sessionId }: { open: boolean; onClose: () => void; sessionId: string }) {
  const [type, setType] = useState<CardioType>('bici');
  const [minutes, setMinutes] = useState<number | null>(25);
  const [rpe, setRpe] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const save = async () => {
    if (!minutes || minutes <= 0) return;
    await addCardio({ sessionId, type, durationMin: minutes, rpe: rpe != null ? Math.min(10, Math.max(1, rpe)) : null, notes });
    setNotes('');
    setRpe(null);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Añadir cardio">
      <Segmented<CardioType>
        options={[
          { value: 'bici', label: CARDIO_LABELS.bici },
          { value: 'cuerda', label: CARDIO_LABELS.cuerda },
        ]}
        value={type}
        onChange={setType}
      />
      <img
        src={`${import.meta.env.BASE_URL}exercises/cardio-${type}-0.jpg`}
        alt={CARDIO_LABELS[type]}
        className="mt-3 w-full aspect-[3/2] max-h-40 rounded-xl object-cover bg-surface-2"
      />
      <div className="grid grid-cols-2 gap-3 mt-3">
        <label>
          <Label>Duración (min)</Label>
          <NumberField className="h-12 w-full text-xl" decimal={false} value={minutes} onCommit={setMinutes} />
        </label>
        <label>
          <Label>Intensidad 1-10 (opcional)</Label>
          <NumberField className="h-12 w-full text-xl" decimal={false} value={rpe} onCommit={setRpe} />
        </label>
      </div>
      <label className="block mt-3">
        <Label>Notas</Label>
        <TextField value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Opcional" />
      </label>
      <Button variant="primary" size="lg" block className="mt-4" disabled={!minutes} onClick={() => void save()}>
        Guardar cardio
      </Button>
    </Sheet>
  );
}
