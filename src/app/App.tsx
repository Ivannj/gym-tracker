import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { RestTimerProvider } from '@/features/workout/RestTimerContext';
import { Layout } from './Layout';
import { HomePage } from '@/features/home/HomePage';
import { RoutinesPage } from '@/features/routines/RoutinesPage';
import { RoutineDetailPage } from '@/features/routines/RoutineDetailPage';
import { WorkoutPage } from '@/features/workout/WorkoutPage';
import { HistoryPage } from '@/features/history/HistoryPage';
import { SessionDetailPage } from '@/features/history/SessionDetailPage';
import { ExercisesPage } from '@/features/exercises/ExercisesPage';
import { ExerciseDetailPage } from '@/features/exercises/ExerciseDetailPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { OnboardingPage } from '@/features/onboarding/OnboardingPage';

// Las gráficas pesan: se cargan aparte (siguen precacheadas para uso offline).
const ProgressPage = lazy(() => import('@/features/progress/ProgressPage').then((m) => ({ default: m.ProgressPage })));

export function App() {
  return (
    <HashRouter>
      <RestTimerProvider>
        <Routes>
          <Route path="/bienvenida" element={<OnboardingPage />} />
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="rutinas" element={<RoutinesPage />} />
            <Route path="rutinas/:id" element={<RoutineDetailPage />} />
            <Route path="entreno" element={<WorkoutPage />} />
            <Route path="historial" element={<HistoryPage />} />
            <Route path="historial/:id" element={<SessionDetailPage />} />
            <Route path="progreso" element={<Suspense fallback={null}><ProgressPage /></Suspense>} />
            <Route path="ejercicios" element={<ExercisesPage />} />
            <Route path="ejercicios/:id" element={<ExerciseDetailPage />} />
            <Route path="ajustes" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </RestTimerProvider>
    </HashRouter>
  );
}
