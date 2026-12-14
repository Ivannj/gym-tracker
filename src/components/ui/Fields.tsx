import { useEffect, useState, type InputHTMLAttributes, type ReactNode } from 'react';

/** Convierte texto con coma o punto a número (null si vacío o inválido). */
export function parseNum(v: string): number | null {
  const t = v.trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function fmtNum(n: number | null | undefined): string {
  return n == null ? '' : String(n).replace('.', ',');
}

/**
 * Campo numérico que guarda al cambiar. Mantiene el texto local para permitir "12," mientras se escribe.
 */
export function NumberField({
  value,
  onCommit,
  decimal = true,
  className = '',
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: number | null;
  onCommit: (v: number | null) => void;
  decimal?: boolean;
}) {
  const [text, setText] = useState(fmtNum(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setText(fmtNum(value));
  }, [value, focused]);
  return (
    <input
      inputMode={decimal ? 'decimal' : 'numeric'}
      enterKeyHint="done"
      autoComplete="off"
      value={text}
      onFocus={(e) => {
        setFocused(true);
        e.currentTarget.select();
      }}
      onBlur={() => {
        setFocused(false);
        const n = parseNum(text);
        if (n !== value) onCommit(n != null && n < 0 ? 0 : n);
      }}
      onChange={(e) => {
        const v = e.target.value;
        if (!/^\d*([.,]\d*)?$/.test(v)) return;
        setText(v);
        const n = parseNum(v);
        if (n !== value && !(v.endsWith(',') || v.endsWith('.'))) onCommit(n);
      }}
      className={`bg-surface-2 border border-line rounded-xl text-center tabular outline-none focus:border-accent ${className}`}
      {...rest}
    />
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <span className="block text-xs font-medium text-muted mb-1">{children}</span>;
}

export function TextField({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`w-full h-11 bg-surface-2 border border-line rounded-xl px-3 outline-none focus:border-accent ${className}`} {...rest} />;
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  size = 'md',
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  size?: 'sm' | 'md';
}) {
  return (
    <div className="flex gap-1 p-1 rounded-xl bg-surface-2 border border-line">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={o.value === value}
          className={`flex-1 rounded-lg ${size === 'sm' ? 'h-8 text-xs' : 'h-9 text-sm'} font-medium transition-colors ${
            o.value === value ? 'bg-accent text-accent-ink' : 'text-muted active:bg-line'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-3 py-2 text-left">
      <span className="text-[15px]">{label}</span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? 'bg-accent' : 'bg-line'}`}>
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white transition-transform ${checked ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
      </span>
    </button>
  );
}
