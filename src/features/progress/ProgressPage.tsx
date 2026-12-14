import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Card, Empty, SectionTitle } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Fields';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/ui/PageHeader';
import { useCompletedSessions, useExercisesMap } from '@/db/hooks';
import { alive, softDelete } from '@/db/repo';
import { db } from '@/db/schema';
import {
  PERIOD_LABELS,
  averageDurationMs,
  bestMark,
  displayWeight,
  maxReps,
  performanceBySession,
  periodStart,
  roundKg,
  setsByMuscle,
  totalVolume,
  volumeByMuscle,
  workingSetCount,
  type Period,
} from '@/domain/calc';
import { MUSCLE_LABELS } from '@/domain/labels';
import { addDays, formatDuration, formatShortDate, startOfWeek } from '@/lib/dates';
import { BodyWeightSheet, useBodyWeights } from '@/features/home/BodyWeightCard';
import { Bars, HBars, TrendLine } from './charts';

type Tab = 'cargas' | 'entrenos' | 'cuerpo';
const shortDate = (iso: string) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

export function ProgressPage() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'cargas';
  const [period, setPeriod] = useState<Period>('3m');
  const from = periodStart(period)?.toISOString() ?? '';

  return (
    <div>
      <PageHeader title="Progreso" />
      <Segmented<Tab>
        options={[
          { value: 'cargas', label: 'Cargas' },
          { value: 'entrenos', label: 'Entrenos' },
          { value: 'cuerpo', label: 'Cuerpo' },
        ]}
        value={tab}
        onChange={(v) => setParams({ tab: v }, { replace: true })}
      />
      <div className="mt-2">
        <Segmented<Period>
          size="sm"
          options={(Object.keys(PERIOD_LABELS) as Period[]).map((p) => ({ value: p, label: PERIOD_LABELS[p] }))}
          value={period}
          onChange={setPeriod}
        />
      </div>
      {tab === 'cargas' && <LoadsTab from={from} />}
      {tab === 'entrenos' && <TrainingTab from={from} period={period} />}
      {tab === 'cuerpo' && <BodyTab from={from} />}
    </div>
  );
}

function LoadsTab({ from }: { from: string }) {
  const exercises = useExercisesMap();
  const allSets = useLiveQuery(async () => alive(await db.sets.toArray()).filter((s) => s.completedAt && !s.isWarmup), []);
  const withData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of allSets ?? []) counts.set(s.exerciseId, (counts.get(s.exerciseId) ?? 0) + 1);
    return [...counts.keys()].map((id) => exercises?.get(id)).filter((e): e is NonNullable<typeof e> => !!e).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [allSets, exercises]);
  const [selected, setSelected] = useState<string>('');
  const exId = selected || withData[0]?.id || '';
  const ex = exercises?.get(exId);

  if (!allSets || !exercises) return null;
  if (withData.length === 0) return <Empty>Cuando registres series, aquí verás la evolución de cada ejercicio.</Empty>;

  const setsEx = allSets.filter((s) => s.exerciseId === exId);
  const inPeriod = setsEx.filter((s) => s.completedAt! >= from);
  const perf = performanceBySession(inPeriod);
  const chrono = [...perf].reverse();
  const best = bestMark(setsEx);

  return (
    <div>
      <label className="block mt-4">
        <span className="sr-only">Ejercicio</span>
        <select value={exId} onChange={(e) => setSelected(e.target.value)} className="w-full h-12 rounded-xl bg-surface border border-line px-3 font-semibold">
          {withData.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2 mt-3">
        <Card className="p-3">
          <p className="text-xs text-muted">Mejor marca</p>
          <p className="text-xl font-bold tabular">{best ? `${roundKg(best.weightKg)} kg × ${best.reps}` : '–'}</p>
          {best && <p className="text-xs text-muted">{formatShortDate(new Date(best.date))}</p>}
        </Card>
        <Card className="p-3">
          <p className="text-xs text-muted">Máx. repeticiones</p>
          <p className="text-xl font-bold tabular">{maxReps(setsEx) || '–'}</p>
          <p className="text-xs text-muted">en una serie</p>
        </Card>
      </div>
      {ex?.perHand && <p className="text-xs text-muted mt-2">Pesos por mancuerna.</p>}

      {chrono.length === 0 ? (
        <Empty>Sin registros de este ejercicio en el periodo elegido.</Empty>
      ) : (
        <>
          <SectionTitle>Peso máximo por sesión</SectionTitle>
          <Card className="p-3">
            {chrono.length < 2 ? <p className="text-sm text-muted p-2">Hace falta al menos 2 sesiones para ver la evolución.</p> : <TrendLine data={chrono.map((p) => ({ label: shortDate(p.date), value: p.topWeightKg }))} unit="kg" />}
          </Card>
          <SectionTitle>Repeticiones totales por sesión</SectionTitle>
          <Card className="p-3">
            <Bars data={chrono.map((p) => ({ label: shortDate(p.date), value: p.totalReps }))} unit="reps" />
          </Card>
          <SectionTitle>Comparación entre sesiones</SectionTitle>
          <Card className="divide-y divide-line">
            {perf.slice(0, 8).map((p, i) => {
              const prevP = perf[i + 1];
              const diff = prevP ? p.topWeightKg - prevP.topWeightKg : 0;
              return (
                <div key={p.sessionId} className="p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{formatShortDate(new Date(p.date))}</p>
                    <p className="text-xs text-muted tabular">{p.sets.map((s) => `${roundKg(displayWeight(s))}×${s.reps}`).join(' · ')}</p>
                  </div>
                  {prevP && diff !== 0 && (
                    <span className={`text-xs font-semibold tabular ${diff > 0 ? 'text-accent' : 'text-muted'}`}>
                      {diff > 0 ? '▲ +' : '▼ '}
                      {roundKg(diff)} kg
                    </span>
                  )}
                </div>
              );
            })}
          </Card>
        </>
      )}
    </div>
  );
}

function TrainingTab({ from, period }: { from: string; period: Period }) {
  const sessions = useCompletedSessions();
  const exercises = useExercisesMap();
  const inPeriod = useMemo(() => sessions?.filter((s) => s.startedAt >= from) ?? [], [sessions, from]);
  const data = useLiveQuery(async () => {
    if (!exercises) return null;
    const ids = inPeriod.map((s) => s.id);
    const sets = alive(await db.sets.where('sessionId').anyOf(ids).toArray());
    const phases = alive(await db.setPhases.where('sessionId').anyOf(ids).toArray());
    const cardio = alive(await db.cardioSessions.where('sessionId').anyOf(ids).toArray());
    const perSession = inPeriod.map((s) => ({
      s,
      volume: totalVolume({ sets: sets.filter((x) => x.sessionId === s.id), phases, exercises }),
    }));
    return {
      volume: totalVolume({ sets, phases, exercises }),
      sets: workingSetCount(sets),
      byMuscle: volumeByMuscle({ sets, phases, exercises }),
      setsByMuscle: setsByMuscle(sets, exercises),
      cardioMin: cardio.reduce((a, c) => a + c.durationMin, 0),
      perSession,
    };
  }, [inPeriod, exercises]);

  if (!sessions || !data) return null;
  if (inPeriod.length === 0) return <Empty>Sin entrenamientos en este periodo.</Empty>;

  // Entrenamientos por semana (desde la primera semana con datos del periodo).
  const firstWeek = startOfWeek(new Date(period === 'all' ? inPeriod[inPeriod.length - 1].startedAt : from));
  const weeks: { label: string; value: number }[] = [];
  for (let w = firstWeek; w <= new Date(); w = addDays(w, 7)) {
    const end = addDays(w, 7).toISOString();
    const start = w.toISOString();
    weeks.push({ label: w.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }), value: inPeriod.filter((s) => s.startedAt >= start && s.startedAt < end).length });
  }
  const months = new Map<string, number>();
  for (const s of [...inPeriod].reverse()) {
    const k = new Date(s.startedAt).toLocaleDateString('es-ES', { month: 'short', year: '2-digit' });
    months.set(k, (months.get(k) ?? 0) + 1);
  }
  const avg = averageDurationMs(inPeriod);
  const muscles = [...data.byMuscle.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <div>
      <div className="grid grid-cols-2 gap-2 mt-4">
        <Tile label="Entrenamientos" value={String(inPeriod.length)} />
        <Tile label="Duración media" value={avg ? formatDuration(avg) : '–'} />
        <Tile label="Volumen total" value={`${roundKg(data.volume)} kg`} />
        <Tile label="Series" value={String(data.sets)} />
        {data.cardioMin > 0 && <Tile label="Cardio" value={`${data.cardioMin} min`} />}
      </div>
      <SectionTitle>Entrenamientos por semana</SectionTitle>
      <Card className="p-3">
        <Bars data={weeks} unit="entrenos" />
      </Card>
      {months.size > 1 && (
        <>
          <SectionTitle>Entrenamientos por mes</SectionTitle>
          <Card className="p-3">
            <Bars data={[...months.entries()].map(([label, value]) => ({ label, value }))} unit="entrenos" />
          </Card>
        </>
      )}
      <SectionTitle>Volumen por sesión</SectionTitle>
      <Card className="p-3">
        <Bars data={[...data.perSession].reverse().map((p) => ({ label: shortDate(p.s.startedAt), value: Math.round(p.volume) }))} unit="kg" />
      </Card>
      <SectionTitle>Volumen por grupo muscular</SectionTitle>
      <Card className="p-4">
        <HBars
          data={muscles.map(([m, v]) => ({ label: MUSCLE_LABELS[m], value: v }))}
          format={(v) => `${roundKg(v)} kg`}
        />
        <p className="text-xs text-muted mt-3">
          Series por grupo: {[...data.setsByMuscle.entries()].sort((a, b) => b[1] - a[1]).map(([m, n]) => `${MUSCLE_LABELS[m]} ${n}`).join(' · ')}
        </p>
        <p className="text-xs text-muted mt-1">El volumen se asigna a los músculos principales del ejercicio realizado.</p>
      </Card>
    </div>
  );
}

function BodyTab({ from }: { from: string }) {
  const entries = useBodyWeights();
  const [open, setOpen] = useState(false);
  if (!entries) return null;
  const inPeriod = entries.filter((e) => e.measuredAt >= from);
  const last = entries[entries.length - 1];
  const first = inPeriod[0];
  return (
    <div>
      <div className="flex items-center justify-between mt-4">
        <div>
          <p className="text-3xl font-bold tabular">{last ? `${roundKg(last.weightKg)} kg` : '–'}</p>
          {first && last && first.id !== last.id && (
            <p className="text-sm text-muted tabular">
              {last.weightKg - first.weightKg > 0 ? '+' : ''}
              {roundKg(last.weightKg - first.weightKg)} kg en el periodo
            </p>
          )}
        </div>
        <Button variant="primary" onClick={() => setOpen(true)}>
          <Icon name="plus" size={18} /> Registrar
        </Button>
      </div>
      {inPeriod.length >= 2 ? (
        <Card className="p-3 mt-3">
          <TrendLine data={inPeriod.map((e) => ({ label: shortDate(e.measuredAt), value: e.weightKg }))} unit="kg" />
        </Card>
      ) : (
        <Empty>{inPeriod.length === 0 ? 'Sin registros de peso en este periodo.' : 'Registra al menos 2 pesos para ver la gráfica.'}</Empty>
      )}
      {entries.length > 0 && (
        <>
          <SectionTitle>Registros</SectionTitle>
          <Card className="divide-y divide-line">
            {[...entries].reverse().map((e) => (
              <div key={e.id} className="flex items-center justify-between p-3">
                <span className="text-sm">{formatShortDate(new Date(e.measuredAt))}</span>
                <span className="flex items-center gap-2">
                  <span className="font-semibold tabular">{roundKg(e.weightKg)} kg</span>
                  <button aria-label="Borrar registro" className="h-8 w-8 grid place-items-center text-muted" onClick={() => void softDelete('bodyWeightEntries', [e.id])}>
                    <Icon name="trash" size={15} />
                  </button>
                </span>
              </div>
            ))}
          </Card>
        </>
      )}
      <BodyWeightSheet open={open} onClose={() => setOpen(false)} initial={last?.weightKg ?? null} />
    </div>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="text-xl font-bold tabular">{value}</p>
    </Card>
  );
}
