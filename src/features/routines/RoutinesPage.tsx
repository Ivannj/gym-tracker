import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/ui/PageHeader';
import { useCompletedSessions, useSettings, useTemplates } from '@/db/hooks';
import { alive } from '@/db/repo';
import { db } from '@/db/schema';
import { nextTemplate } from '@/domain/calc';
import { WEEKDAY_LABELS } from '@/lib/dates';

export function RoutinesPage() {
  const templates = useTemplates();
  const settings = useSettings();
  const sessions = useCompletedSessions();
  const counts = useLiveQuery(async () => {
    const all = alive(await db.templateExercises.toArray()).filter((t) => !t.archived);
    const m = new Map<string, number>();
    for (const t of all) m.set(t.templateId, (m.get(t.templateId) ?? 0) + 1);
    return m;
  }, []);
  const next = templates && sessions ? nextTemplate(templates, sessions) : null;

  const daysFor = (id: string) =>
    settings
      ? Object.entries(settings.schedule)
          .filter(([, t]) => t === id)
          .map(([d]) => WEEKDAY_LABELS[Number(d)])
      : [];

  return (
    <div>
      <PageHeader title="Rutinas" subtitle="Se hacen en secuencia: al terminar una, toca la siguiente." />
      <div className="space-y-3 mt-3">
        {templates?.map((t, i) => (
          <Link key={t.id} to={`/rutinas/${t.id}`} className="block">
            <Card className="p-4 flex items-center gap-4 active:bg-surface-2">
              <div className="h-12 w-12 shrink-0 grid place-items-center rounded-xl bg-surface-2 text-lg font-black text-accent">{i + 1}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-lg font-bold">{t.name}</p>
                  {next?.id === t.id && <span className="text-[11px] font-semibold text-accent-ink bg-accent rounded px-1.5 py-0.5">PRÓXIMO</span>}
                </div>
                <p className="text-sm text-muted truncate">{t.muscleGroups.join(' · ')}</p>
                <p className="text-xs text-muted mt-0.5">
                  {counts?.get(t.id) ?? 0} ejercicios · {t.estimatedMinutes[0]}-{t.estimatedMinutes[1]} min
                  {daysFor(t.id).length > 0 && ` · ${daysFor(t.id).join(', ')}`}
                </p>
              </div>
              <Icon name="chevronRight" className="text-muted" />
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
