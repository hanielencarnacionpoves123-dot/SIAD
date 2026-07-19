export const CHART_COLORS = [
  '#2563eb',
  '#7c3aed',
  '#059669',
  '#d97706',
  '#dc2626',
  '#0891b2',
  '#4f46e5',
  '#64748b',
];

/** Ejes y rejilla legibles sobre fondo claro del panel de gráfico */
export const CHART_AXIS_TICK = { fill: '#334155', fontSize: 11 };
export const CHART_GRID_STROKE = '#cbd5e1';

export const CHART_TOOLTIP_PROPS = {
  contentStyle: {
    background: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: 8,
    color: '#0f172a',
    boxShadow: '0 4px 12px rgb(15 23 42 / 12%)',
  },
  labelStyle: { color: '#475569', fontWeight: 600 },
  itemStyle: { color: '#0f172a' },
};

export const CHART_LEGEND_STYLE = { fontSize: 11, color: '#334155' };

export function acortarEtiqueta(texto: string, max = 36): string {
  return texto.length > max ? `${texto.slice(0, max)}…` : texto;
}

export function pastelTopMasOtros(
  items: { name: string; value: number }[],
  topN = 8,
): { name: string; value: number }[] {
  const sorted = [...items].sort((a, b) => b.value - a.value);
  const top = sorted.slice(0, topN).map((x) => ({
    name: acortarEtiqueta(x.name, 30),
    value: x.value,
  }));
  const rest = sorted.slice(topN);
  if (rest.length === 0) return top;
  const otros = rest.reduce((acc, x) => acc + x.value, 0);
  top.push({
    name: `Otros (${rest.length})`,
    value: Math.round(otros * 1000) / 1000,
  });
  return top;
}
