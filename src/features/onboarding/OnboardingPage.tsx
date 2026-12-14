import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Label, NumberField } from '@/components/ui/Fields';
import { useProfile } from '@/db/hooks';
import { patchRow } from '@/db/repo';
import { PROFILE_ID } from '@/db/seed';
import { addBodyWeight } from '@/db/workouts';
import type { Profile } from '@/domain/types';
import { ProfileForm, type ProfileDraft } from '@/features/settings/ProfileForm';

export function OnboardingPage() {
  const navigate = useNavigate();
  const profile = useProfile();
  const [draft, setDraft] = useState<ProfileDraft>({ displayName: '', birthDate: null, heightCm: null, goal: '', weeklyFrequency: 4 });
  const [weight, setWeight] = useState<number | null>(null);
  useEffect(() => {
    if (profile) setDraft({ displayName: profile.displayName, birthDate: profile.birthDate, heightCm: profile.heightCm, goal: profile.goal, weeklyFrequency: profile.weeklyFrequency });
  }, [profile]);

  const finish = async (save: boolean) => {
    if (save) {
      await patchRow<Profile>('profiles', PROFILE_ID, { ...draft, onboarded: true });
      if (weight && weight > 0) await addBodyWeight(weight);
    } else {
      await patchRow<Profile>('profiles', PROFILE_ID, { onboarded: true });
    }
    navigate('/', { replace: true });
  };

  return (
    <div className="mx-auto max-w-lg px-4 pt-[calc(var(--safe-top)+32px)] pb-[calc(var(--safe-bottom)+24px)]">
      <p className="text-[13px] font-bold tracking-[0.2em] text-accent">GYM TRACKER</p>
      <h1 className="text-3xl font-bold mt-2">Bienvenido</h1>
      <p className="text-muted mt-2">
        Tus datos se guardan en este dispositivo y la app funciona sin conexión. Todo se puede cambiar después en Ajustes.
      </p>
      <div className="mt-6">
        <ProfileForm value={draft} onChange={(p) => setDraft((d) => ({ ...d, ...p }))} />
        <label className="block mt-3">
          <Label>Peso actual (kg)</Label>
          <NumberField className="h-11 w-full" value={weight} onCommit={setWeight} placeholder="Opcional" />
        </label>
      </div>
      <Button variant="primary" size="lg" block className="mt-6" onClick={() => void finish(true)}>
        Empezar
      </Button>
      <Button variant="ghost" block className="mt-2" onClick={() => void finish(false)}>
        Ahora no
      </Button>
    </div>
  );
}
