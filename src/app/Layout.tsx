import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useEffect } from 'react';
import { Icon, type IconName } from '@/components/ui/Icon';
import { useActiveSession, useProfile } from '@/db/hooks';
import { RestTimerBar } from '@/features/workout/RestTimerBar';
import { UpdateBanner } from './UpdateBanner';

const tabs: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Inicio', icon: 'home' },
  { to: '/rutinas', label: 'Rutinas', icon: 'list' },
  { to: '/progreso', label: 'Progreso', icon: 'chart' },
  { to: '/historial', label: 'Historial', icon: 'clock' },
  { to: '/ejercicios', label: 'Ejercicios', icon: 'dumbbell' },
];

export function Layout() {
  const active = useActiveSession();
  const profile = useProfile();
  const location = useLocation();
  const navigate = useNavigate();
  const inWorkout = location.pathname === '/entreno';

  useEffect(() => {
    if (profile && !profile.onboarded && location.pathname === '/') navigate('/bienvenida', { replace: true });
  }, [profile, location.pathname, navigate]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="mx-auto max-w-lg min-h-dvh">
      <main className="px-4 pb-[calc(var(--safe-bottom)+170px)]">
        <Outlet />
      </main>
      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-lg">
        <UpdateBanner />
        {active && !inWorkout && (
          <button
            onClick={() => navigate('/entreno')}
            className="mx-3 mb-2 flex w-[calc(100%-1.5rem)] items-center justify-between rounded-2xl bg-accent px-4 py-3 text-accent-ink shadow-lg shadow-black/40"
          >
            <span className="font-semibold">Entrenamiento en curso · {active.templateName}</span>
            <Icon name="chevronRight" />
          </button>
        )}
        <RestTimerBar />
        <nav className="flex border-t border-line bg-bg/95 backdrop-blur pb-[var(--safe-bottom)]" aria-label="Navegación principal">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.to === '/'}
              className={({ isActive }) => `flex-1 flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[10px] font-medium ${isActive ? 'text-accent' : 'text-muted'}`}
            >
              <Icon name={t.icon} size={22} />
              {t.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
