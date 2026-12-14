import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const AXIS = { stroke: '#8b948f', fontSize: 11, tickLine: false, axisLine: false } as const;
const tooltipStyle = {
  contentStyle: { background: '#1c201e', border: '1px solid #272c29', borderRadius: 12, fontSize: 13, color: '#f2f5f3' },
  labelStyle: { color: '#8b948f' },
  itemStyle: { color: '#f2f5f3' },
};

export interface Point {
  label: string;
  value: number;
}

/** Línea de una sola serie (sin leyenda): evolución de una magnitud en el tiempo. */
export function TrendLine({ data, unit, height = 180 }: { data: Point[]; unit: string; height?: number }) {
  const values = data.map((d) => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = Math.max(1, (max - min) * 0.15);
  return (
    <div style={{ height }} className="-ml-2">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="#272c29" vertical={false} />
          <XAxis dataKey="label" {...AXIS} minTickGap={24} />
          <YAxis {...AXIS} width={40} domain={[Math.floor(min - pad), Math.ceil(max + pad)]} />
          <Tooltip {...tooltipStyle} cursor={{ stroke: '#8b948f', strokeDasharray: '3 3' }} formatter={(v) => [`${String(v).replace('.', ',')} ${unit}`, '']} separator="" />
          <Line type="monotone" dataKey="value" stroke="#c6f432" strokeWidth={2} dot={{ r: 4, fill: '#c6f432', stroke: '#141716', strokeWidth: 2 }} activeDot={{ r: 6 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Barras de una sola serie, ancladas en cero. */
export function Bars({ data, unit, height = 160 }: { data: Point[]; unit: string; height?: number }) {
  return (
    <div style={{ height }} className="-ml-2">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="#272c29" vertical={false} />
          <XAxis dataKey="label" {...AXIS} minTickGap={8} />
          <YAxis {...AXIS} width={40} allowDecimals={false} />
          <Tooltip {...tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.04)' }} formatter={(v) => [`${String(v).replace('.', ',')} ${unit}`, '']} separator="" />
          <Bar dataKey="value" fill="#c6f432" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Barras horizontales en HTML con etiqueta y valor directos (fácil de leer en móvil). */
export function HBars({ data, format }: { data: Point[]; format: (v: number) => string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="space-y-2">
      {data.map((d) => (
        <li key={d.label}>
          <div className="flex justify-between text-[13px]">
            <span>{d.label}</span>
            <span className="tabular text-muted">{format(d.value)}</span>
          </div>
          <div className="h-2 mt-1 rounded-full bg-surface-2">
            <div className="h-2 rounded-full bg-accent" style={{ width: `${(d.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
