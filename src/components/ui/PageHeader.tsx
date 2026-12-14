import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Icon } from './Icon';

export function PageHeader({ title, subtitle, back, action }: { title: string; subtitle?: ReactNode; back?: boolean; action?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <header className="pt-[calc(var(--safe-top)+12px)] pb-2 flex items-start gap-2">
      {back && (
        <button aria-label="Volver" onClick={() => navigate(-1)} className="-ml-2 mt-1 h-10 w-10 grid place-items-center rounded-full active:bg-surface-2">
          <Icon name="chevronLeft" />
        </button>
      )}
      <div className="flex-1 min-w-0">
        <h1 className="text-[28px] leading-tight font-bold tracking-tight truncate">{title}</h1>
        {subtitle && <div className="text-muted text-sm mt-0.5">{subtitle}</div>}
      </div>
      {action}
    </header>
  );
}
