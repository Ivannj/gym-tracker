import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Label, NumberField, Toggle } from '@/components/ui/Fields';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/ui/PageHeader';
import { exportBackup, importBackup } from '@/db/backup';
import { usePendingSyncCount, useProfile, useSettings, useTemplates } from '@/db/hooks';
import { patchRow } from '@/db/repo';
import { PROFILE_ID, SETTINGS_ID } from '@/db/seed';
import type { Profile, RestDefaults, Settings, Weekday } from '@/domain/types';
import { WEEKDAY_LABELS } from '@/lib/dates';
import { ProfileForm } from './ProfileForm';

export function SettingsPage() {
  const profile = useProfile();
  const settings = useSettings();
  const templates = useTemplates();
  const pending = usePendingSyncCount();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);

  useEffect(() => {
    void navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, []);

  if (!profile || !settings) return null;
  const updS = (c: Partial<Settings>) => void patchRow<Settings>('settings', SETTINGS_ID, c);
  const updP = (c: Partial<Profile>) => void patchRow<Profile>('profiles', PROFILE_ID, c);
  const updRest = (k: keyof RestDefaults, v: number | null) => v != null && v >= 0 && updS({ restDefaults: { ...settings.restDefaults, [k]: v } });

  const doExport = async () => {
    const data = await exportBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const name = `gym-tracker-copia-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    // En iPhone, compartir permite guardar en Archivos o iCloud.
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Copia de GYM TRACKER' });
        setMsg('Copia exportada.');
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg('Copia exportada.');
  };

  const doImport = async (f: File) => {
    try {
      const r = await importBackup(JSON.parse(await f.text()));
      setMsg(`Copia importada: ${r.inserted} nuevos, ${r.updated} actualizados, ${r.skipped} sin cambios.`);
    } catch (e) {
      setMsg(`No se pudo importar: ${(e as Error).message}`);
    }
  };

  return (
    <div>
      <PageHeader title="Ajustes" back />

      <SectionTitle>Perfil</SectionTitle>
      <Card className="p-4">
        <ProfileForm value={profile} onChange={updP} />
        <p className="text-xs text-muted mt-3">Estos datos son solo informativos: la app no hace recomendaciones médicas.</p>
      </Card>

      <SectionTitle>Descansos por defecto (segundos)</SectionTitle>
      <Card className="p-4">
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              ['principal', 'Principales'],
              ['secundario', 'Secundarios'],
              ['aislamiento', 'Aislamientos'],
              ['superserie', 'Tras superserie'],
            ] as const
          ).map(([k, label]) => (
            <label key={k}>
              <Label>{label}</Label>
              <NumberField className="h-11 w-full" decimal={false} value={settings.restDefaults[k]} onCommit={(v) => updRest(k, v)} />
            </label>
          ))}
        </div>
        <p className="text-xs text-muted mt-3">Se usan al añadir ejercicios nuevos. Cada ejercicio de la rutina tiene su propio descanso, editable en Rutinas.</p>
        <div className="mt-2 divide-y divide-line">
          <Toggle checked={settings.timerSound} onChange={(v) => updS({ timerSound: v })} label="Sonido al terminar el descanso" />
          <Toggle checked={settings.keepScreenOn} onChange={(v) => updS({ keepScreenOn: v })} label="Mantener la pantalla encendida al entrenar" />
        </div>
      </Card>

      <SectionTitle>Días previstos</SectionTitle>
      <Card className="p-4">
        <p className="text-xs text-muted mb-3">Orientativo. El próximo entrenamiento sigue la secuencia de rutinas aunque cambies de día.</p>
        <div className="space-y-2">
          {WEEKDAY_LABELS.map((label, d) => (
            <label key={d} className="flex items-center justify-between gap-3">
              <span className="text-[15px]">{label}</span>
              <select
                value={settings.schedule[d as Weekday] ?? ''}
                onChange={(e) => updS({ schedule: { ...settings.schedule, [d]: e.target.value || null } })}
                className="h-10 rounded-xl bg-surface-2 border border-line px-3"
              >
                <option value="">Descanso</option>
                {templates?.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </Card>

      <SectionTitle>Copia de seguridad</SectionTitle>
      <Card className="p-4">
        <p className="text-sm text-muted">Exporta todos tus datos en un archivo JSON. Importar fusiona por registro, sin duplicar.</p>
        <div className="grid grid-cols-2 gap-2 mt-3">
          <Button onClick={() => void doExport()}>
            <Icon name="download" size={18} /> Exportar
          </Button>
          <Button onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={18} /> Importar
          </Button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void doImport(f);
            e.target.value = '';
          }}
        />
        {msg && <p className="text-sm mt-3" role="status">{msg}</p>}
      </Card>

      <SectionTitle>Cuenta y sincronización</SectionTitle>
      <Card className="p-4 text-sm space-y-2">
        <p>Ahora mismo todo se guarda solo en este dispositivo. La cuenta gratuita y la sincronización con la nube llegarán en la siguiente fase.</p>
        <p className="text-muted">Cambios pendientes de subir: {pending ?? 0}</p>
        <p className="text-muted">
          Almacenamiento persistente: {persisted == null ? 'desconocido' : persisted ? 'activado' : 'no concedido (instala la app en la pantalla de inicio)'}
        </p>
      </Card>
      <p className="text-center text-xs text-muted mt-6">GYM TRACKER v{__APP_VERSION__}</p>
    </div>
  );
}
