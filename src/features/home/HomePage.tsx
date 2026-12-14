import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { StatusPills } from '@/components/StatusPills';
import { db } from '@/db/schema';
import { alive } from '@/db/repo';
import { useActiveSession, useCompletedSessions, useExercisesMap, useProfile, useTemplates } from '@/db/hooks';
import { startSession } from '@/db/workouts';
import { nextTemplate, roundKg, sessionDurationMs, totalVolume, workingSetCount } from '@/domain/calc';
import { formatDuration, formatLongDate, formatShortDate, greeting, startOfWeek } from '@/lib/dates';
import { BodyWeightCard } from './BodyWeightCard';

export function HomePage() {
  const navigate = useNavigate();
  const profile = useProfile();
  const templates = useTemplates();
  const sessions = useCompletedSessions();
  const active = useActiveSession();
  const exercises = useExercisesMap();
  const now = new Date();

  const next = templates && sessions ? nextTemplate(templates, sessions) : null;
  const last = sessions?.[0];
  const weekStart = startOfWeek(now).toISOString();
  const weekSessions = sessions?.filter((s) => s.startedAt >= weekStart) ?? [];

  const nextInfo = useLiveQuery(async () => {
    if (!next) return null;
    const count = alive(await db.templateExercises.where('templateId').equals(next.id).toArray()).filter((t) => !t.archived).length;
    return { count };
  }, [next?.id]);

  const weekStats = useLiveQuery(async () => {
    if (!exercises) return null;
    const ids = weekSessions.map((s) => s.id);
    const sets = alive(await db.sets.where('sessionId').anyOf(ids).toArray());
    const phases = alive(await db.setPhases.where('sessionId').anyOf(ids).toArray());
    const cardio = alive(await db.cardioSessions.where('sessionId').anyOf(ids).toArray());
    return {
      volume: totalVolume({ sets, phases, exercises }),
      sets: workingSetCount(sets),
      cardioMin: cardio.reduce((a, c) => a + c.durationMin, 0),
    };
  }, [weekSessions.map((s) => s.id).join(','), exercises]);

  const start = async (templateId: string) => {
    await startSession(templateId);
    navigate('/entreno');
  };

  const name = profile?.displayName?.trim();
  return (
    <div className="pt-[calc(var(--safe-top)+12px)]">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[13px] font-bold tracking-[0.2em] text-accent">GYM TRACKER</p>
          <h1 className="text-[28px] font-bold leading-tight mt-1">
            {greeting(now)}
            {name ? `, ${name}` : ''}.
          </h1>
          <p className="text-muted text-sm first-letter:uppercase">{formatLongDate(now)}</p>
        </div>
        <Link to="/ajustes" aria-label="Ajustes" className="h-11 w-11 grid place-items-center rounded-full bg-surface border border-line">
          <Icon name="settings" size={20} />
        </Link>
      </div>
      <div className="mt-3">
        <StatusPills />
      </div>

      {active ? (
        <Card className="mt-5 p-5 border-accent/40">
          <p className="text-sm text-muted">Entrenamiento en curso</p>
          <p className="text-3xl font-bold mt-1">{active.templateName}</p>
          <p className="text-sm text-muted mt-1">Empezado a las {new Date(active.startedAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</p>
          <Button variant="primary" size="lg" block className="mt-4" onClick={() => navigate('/entreno')}>
            CONTINUAR ENTRENAMIENTO
          </Button>
        </Card>
      ) : next ? (
        <Card className="mt-5 p-5">
          <p className="text-sm text-muted">Tu próximo entrenamiento</p>
          <p className="text-4xl font-black tracking-tight mt-1">{next.name}</p>
          <p className="text-[15px] mt-1">{next.muscleGroups.join(' · ')}</p>
          <p className="text-sm text-muted mt-1">
            {nextInfo?.count ?? '–'} ejercicios · {next.estimatedMinutes[0]}-{next.estimatedMinutes[1]} min
          </p>
          <Button variant="primary" size="lg" block className="mt-4" onClick={() => void start(next.id)}>
            INICIAR ENTRENAMIENTO
          </Button>
          <Link to="/rutinas" className="block text-center text-sm text-muted mt-3 py-1">
            Elegir otra rutina
          </Link>
        </Card>
      ) : null}

      <SectionTitle>Esta semana</SectionTitle>
      <Card className="p-4 grid grid-cols-3 gap-2 text-center">
        <Stat label="Entrenos" value={`${weekSessions.length}/${profile?.weeklyFrequency ?? 4}`} />
        <Stat label="Series" value={weekStats ? String(weekStats.sets) : '–'} />
        <Stat label="Volumen" value={weekStats ? `${roundKg(weekStats.volume)} kg` : '–'} />
        {weekStats && weekStats.cardioMin > 0 && (
          <p className="col-span-3 text-xs text-muted">Cardio: {weekStats.cardioMin} min</p>
        )}
      </Card>

      <SectionTitle action={<Link to="/historial" className="text-sm text-accent">Historial</Link>}>Último entrenamiento</SectionTitle>
      {last ? (
        <Link to={`/historial/${last.id}`}>
          <Card className="p-4 flex items-center justify-between active:bg-surface-2">
            <div>
              <p className="font-semibold">{last.templateName}</p>
              <p className="text-sm text-muted">
                {formatShortDate(new Date(last.startedAt))}
                {sessionDurationMs(last) ? ` · ${formatDuration(sessionDurationMs(last)!)}` : ''}
              </p>
            </div>
            <Icon name="chevronRight" className="text-muted" />
          </Card>
        </Link>
      ) : (
        <Card className="p-4 text-sm text-muted">Aún no has registrado ningún entrenamiento.</Card>
      )}

      <SectionTitle action={<Link to="/progreso?tab=cuerpo" className="text-sm text-accent">Progreso</Link>}>Peso corporal</SectionTitle>
      <BodyWeightCard />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xl font-bold tabular">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}
