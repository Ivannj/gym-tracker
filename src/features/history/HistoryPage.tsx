import { Link } from 'react-router';
import { Card, Empty } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/ui/PageHeader';
import { useCompletedSessions, useExercisesMap } from '@/db/hooks';
import { roundKg, sessionDurationMs } from '@/domain/calc';
import { formatDuration, formatShortDate, formatTime } from '@/lib/dates';
import { useSessionSummaries } from './useSessionSummaries';

export function HistoryPage() {
  const sessions = useCompletedSessions();
  const exercises = useExercisesMap();
  const summaries = useSessionSummaries(sessions, exercises);

  // Agrupa por mes
  const groups = new Map<string, typeof sessions>();
  for (const s of sessions ?? []) {
    const d = new Date(s.startedAt);
    const key = d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }

  return (
    <div>
      <PageHeader title="Historial" subtitle={sessions ? `${sessions.length} ${sessions.length === 1 ? "entrenamiento" : "entrenamientos"}` : undefined} />
      {sessions?.length === 0 && <Empty>Aún no hay entrenamientos terminados. Cuando finalices uno aparecerá aquí.</Empty>}
      {[...groups.entries()].map(([month, list]) => (
        <section key={month}>
          <h2 className="mt-5 mb-2 px-1 text-[13px] font-semibold uppercase tracking-wider text-muted">{month}</h2>
          <div className="space-y-2">
            {list!.map((s) => {
              const sum = summaries?.get(s.id);
              const dur = sessionDurationMs(s);
              return (
                <Link key={s.id} to={`/historial/${s.id}`} className="block">
                  <Card className="p-4 flex items-center gap-3 active:bg-surface-2">
                    <div className="w-12 text-center">
                      <p className="text-xl font-bold leading-none">{new Date(s.startedAt).getDate()}</p>
                      <p className="text-[11px] text-muted uppercase">{new Date(s.startedAt).toLocaleDateString('es-ES', { weekday: 'short' })}</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold">{s.templateName}</p>
                      <p className="text-xs text-muted tabular">
                        {formatShortDate(new Date(s.startedAt))}, {formatTime(new Date(s.startedAt))}
                        {dur ? ` · ${formatDuration(dur)}` : ''}
                      </p>
                      {sum && (
                        <p className="text-xs text-muted tabular mt-0.5">
                          {sum.exercises} ejercicios · {sum.sets} series · {roundKg(sum.volume)} kg
                          {sum.cardioMin > 0 ? ` · cardio ${sum.cardioMin} min` : ''}
                        </p>
                      )}
                    </div>
                    <Icon name="chevronRight" className="text-muted" />
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
