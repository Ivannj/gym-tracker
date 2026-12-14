import { Icon } from '@/components/ui/Icon';
import { useOnline } from '@/lib/useOnline';

/** Estado de conexión y de sincronización, sin inventar: aún no hay nube configurada. */
export function StatusPills() {
  const online = useOnline();
  return (
    <div className="flex flex-wrap gap-2 text-[12px]">
      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${online ? 'border-line text-muted' : 'border-warn/40 text-warn'}`}>
        {online ? <span className="h-2 w-2 rounded-full bg-accent" /> : <Icon name="wifiOff" size={14} />}
        {online ? 'En línea' : 'Sin conexión'}
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-muted" title="Sincronización con la nube: se activará al crear la cuenta">
        <Icon name="cloud" size={14} />
        Guardado en este dispositivo
      </span>
    </div>
  );
}
