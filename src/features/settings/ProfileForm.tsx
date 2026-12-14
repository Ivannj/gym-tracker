import { Label, NumberField, TextField } from '@/components/ui/Fields';
import type { Profile } from '@/domain/types';

export type ProfileDraft = Pick<Profile, 'displayName' | 'birthDate' | 'heightCm' | 'goal' | 'weeklyFrequency'>;

export function ProfileForm({ value, onChange }: { value: ProfileDraft; onChange: (p: Partial<ProfileDraft>) => void }) {
  return (
    <div className="space-y-3">
      <label className="block">
        <Label>Nombre</Label>
        <TextField value={value.displayName} onChange={(e) => onChange({ displayName: e.target.value })} placeholder="Cómo quieres que te salude" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <Label>Fecha de nacimiento</Label>
          <TextField type="date" value={value.birthDate ?? ''} onChange={(e) => onChange({ birthDate: e.target.value || null })} />
        </label>
        <label className="block">
          <Label>Altura (cm)</Label>
          <NumberField className="h-11 w-full" decimal={false} value={value.heightCm} onCommit={(v) => onChange({ heightCm: v })} />
        </label>
      </div>
      <label className="block">
        <Label>Objetivo</Label>
        <TextField value={value.goal} onChange={(e) => onChange({ goal: e.target.value })} placeholder="Ej.: perder grasa y mantener músculo" />
      </label>
      <label className="block">
        <Label>Entrenamientos por semana</Label>
        <NumberField className="h-11 w-full" decimal={false} value={value.weeklyFrequency} onCommit={(v) => v && v > 0 && v <= 14 && onChange({ weeklyFrequency: v })} />
      </label>
    </div>
  );
}
