import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TablaPasosSturges } from '../../components/TablaPasosSturges';
import { api, type ReporteVariable } from '../../api/client';
import { TablaFrecuencias } from './TablaFrecuencias';
import { ResumenMedidas } from './ResumenMedidas';
import { InterpretacionReporte } from './InterpretacionReporte';
import { CHART_COLORS, CHART_AXIS_TICK, CHART_GRID_STROKE, CHART_TOOLTIP_PROPS, CHART_LEGEND_STYLE, acortarEtiqueta, pastelTopMasOtros } from './chart-utils';

function tipoAnalisisLabel(tipo: string, esContinua: boolean): string {
  if (esContinua) return 'Cuantitativa continua';
  if (tipo === 'nominal') return 'Cualitativa nominal';
  if (tipo === 'discreta') return 'Cuantitativa discreta';
  return tipo;
}

export function VariableReporte({ data: initialData }: { data: ReporteVariable }) {
  const [data, setData] = useState(initialData);
  const [cargandoAgrupacion, setCargandoAgrupacion] = useState(false);
  const [verDatosCrudos, setVerDatosCrudos] = useState(false);

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  const { variable, tabla, graficos, resumen, metodologiaRangos, datosCrudos } = data;
  const filas = tabla.filas as Record<string, string | number>[];

  const esEdad = variable.codigo === 'EDAD';
  const esNominal = tabla.tipo === 'nominal';
  const esContinua = tabla.tipo === 'agrupada_sturges';
  const esDiscreta = tabla.tipo === 'discreta';
  const agrupacion = (data.agrupacion ?? variable.agrupacion ?? 'discreta') as 'discreta' | 'continua';
  const modos = variable.agrupacionesPermitidas ?? [];

  async function cambiarAgrupacion(modo: 'discreta' | 'continua') {
    if (modo === agrupacion) return;
    setCargandoAgrupacion(true);
    try {
      setData(await api.reporteVariable(variable.codigo, modo));
    } finally {
      setCargandoAgrupacion(false);
    }
  }

  const barData =
    graficos.barras?.labels?.map((label, i) => ({
      name: label,
      fi: graficos.barras?.fi?.[i] ?? 0,
      hiPorc: graficos.barras?.hiPorc?.[i] ?? 0,
    })) ?? [];

  const barChartHeight =
    esNominal || (esDiscreta && barData.length > 14)
      ? Math.max(360, barData.length * (esNominal ? 26 : 14))
      : esDiscreta && esEdad
        ? Math.max(280, barData.length * 14)
        : 280;

  const pieData =
    graficos.pastel?.labels?.map((label, i) => ({
      name: label,
      value: graficos.pastel?.hiPorc?.[i] ?? 0,
    })) ?? [];
  const pieCompact = esNominal
    ? pastelTopMasOtros(pieData, 8)
    : pieData.map((p) => ({ name: acortarEtiqueta(p.name, 28), value: p.value }));

  const ojivaData =
    graficos.ojiva?.labels?.map((label, i) => ({
      name: label,
      fi: graficos.ojiva?.fi?.[i] ?? graficos.barras?.fi?.[i] ?? 0,
      Fi: graficos.ojiva?.Fi?.[i] ?? 0,
    })) ?? [];

  const histData =
    graficos.histograma?.labels?.map((label, i) => ({
      name: label,
      hiPorc: graficos.histograma?.hiPorc?.[i] ?? 0,
    })) ?? [];

  return (
    <article className="card reporte-variable">
      <header className="reporte-variable-header">
        <div>
          <h2 className="reporte-variable-title">{variable.etiqueta}</h2>
          <p className="reporte-variable-code">{variable.codigo}</p>
        </div>
        <div className="reporte-badges">
          <span className="badge-analisis">{tipoAnalisisLabel(variable.tipo, esContinua)}</span>
          <span className="badge-analisis badge-n">n = {variable.nValidos}</span>
        </div>
      </header>

      {modos.length > 1 && (
        <div className="agrupacion-toggle" role="group" aria-label="Tipo de agrupación">
          <button
            type="button"
            className={agrupacion === 'discreta' ? 'active' : ''}
            disabled={cargandoAgrupacion}
            onClick={() => void cambiarAgrupacion('discreta')}
          >
            Valores exactos
          </button>
          <button
            type="button"
            className={agrupacion === 'continua' ? 'active' : ''}
            disabled={cargandoAgrupacion}
            onClick={() => void cambiarAgrupacion('continua')}
          >
            Rangos (Sturges)
          </button>
        </div>
      )}

      {esContinua && metodologiaRangos && (
        <div className="nota-sturges">
          <strong>Intervalos — regla de Sturges</strong>
          <p className="hint sturges-meta">
            <span>m = {metodologiaRangos.m} clases</span>
            <span>R = {metodologiaRangos.R}</span>
            <span>C = {metodologiaRangos.C}</span>
          </p>
          {Array.isArray(metodologiaRangos.pasos) && metodologiaRangos.pasos.length > 0 && (
            <TablaPasosSturges pasos={metodologiaRangos.pasos} />
          )}
        </div>
      )}

      {resumen && Object.keys(resumen).length > 0 && (
        <div className="reporte-panel-claro">
          <ResumenMedidas resumen={resumen as Record<string, unknown>} esNominal={esNominal} />
        </div>
      )}

      <TablaFrecuencias filas={filas} />

      <div className="graficos-block">
        <div className="reporte-panel-claro">
          <h3 className="bloque-titulo">Gráficos</h3>
          <div className="charts-grid">
          {esNominal && barData.length > 0 && (
            <div className="chart-panel chart-panel-wide">
              <h4>Frecuencias por categoría (f_i)</h4>
              <ResponsiveContainer width="100%" height={barChartHeight}>
                <BarChart layout="vertical" data={barData} margin={{ top: 8, right: 24, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={CHART_GRID_STROKE} />
                  <XAxis type="number" allowDecimals={false} tick={CHART_AXIS_TICK} stroke={CHART_GRID_STROKE} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={220}
                    tick={{ ...CHART_AXIS_TICK, fontSize: 10 }}
                    stroke={CHART_GRID_STROKE}
                    tickFormatter={(v: string) => acortarEtiqueta(v, 36)}
                  />
                  <Tooltip
                    {...CHART_TOOLTIP_PROPS}
                    formatter={(value, _name, item) => {
                      const p = (item?.payload as { hiPorc?: number })?.hiPorc;
                      return [`${value} (${p ?? 0}%)`, 'f_i'];
                    }}
                  />
                  <Bar dataKey="fi" fill="#2563eb" radius={[0, 4, 4, 0]} legendType="none" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {!esNominal && esDiscreta && barData.length > 0 && (
            <div className="chart-panel chart-panel-wide">
              <h4>Distribución de frecuencias (f_i)</h4>
              <ResponsiveContainer width="100%" height={barChartHeight}>
                <BarChart data={barData} margin={{ bottom: 72, left: 8, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} />
                  <XAxis
                    dataKey="name"
                    interval={0}
                    angle={-40}
                    textAnchor="end"
                    height={90}
                    tick={{ ...CHART_AXIS_TICK, fontSize: 10 }}
                    stroke={CHART_GRID_STROKE}
                  />
                  <YAxis allowDecimals={false} tick={CHART_AXIS_TICK} stroke={CHART_GRID_STROKE} />
                  <Tooltip
                    {...CHART_TOOLTIP_PROPS}
                    formatter={(value, _name, item) => {
                      const p = (item?.payload as { hiPorc?: number })?.hiPorc;
                      return [`${value} (${p ?? 0}%)`, 'f_i'];
                    }}
                  />
                  <Bar dataKey="fi" fill="#2563eb" legendType="none" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {pieCompact.length > 0 && esNominal && (
            <div className="chart-panel">
              <h4>Participación porcentual (h_i %)</h4>
              <p className="chart-subhint">Principales categorías + «Otros»</p>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieCompact}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={50}
                    outerRadius={88}
                    paddingAngle={2}
                  >
                    {pieCompact.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip {...CHART_TOOLTIP_PROPS} formatter={(v) => [`${Number(v ?? 0).toFixed(2)}%`, 'h_i %']} />
                  <Legend layout="horizontal" verticalAlign="bottom" wrapperStyle={CHART_LEGEND_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {histData.length > 0 && (
            <div className="chart-panel chart-panel-wide">
              <h4>Histograma (h_i % por intervalo)</h4>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={histData} margin={{ bottom: 72 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} />
                  <XAxis
                    dataKey="name"
                    interval={0}
                    angle={-28}
                    textAnchor="end"
                    height={80}
                    tick={{ ...CHART_AXIS_TICK, fontSize: 10 }}
                    stroke={CHART_GRID_STROKE}
                  />
                  <YAxis unit="%" tick={CHART_AXIS_TICK} stroke={CHART_GRID_STROKE} />
                  <Tooltip {...CHART_TOOLTIP_PROPS} formatter={(v) => [`${Number(v ?? 0).toFixed(2)}%`, 'h_i %']} />
                  <Bar dataKey="hiPorc" fill="#7c3aed" legendType="none" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {ojivaData.length > 0 && (esDiscreta || esContinua) && (
            <div className="chart-panel chart-panel-wide">
              <h4>Ojiva (f_i y F_i acumulada)</h4>
              <ResponsiveContainer width="100%" height={300}>
                <ComposedChart data={ojivaData} margin={{ bottom: 48, right: 16, left: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_STROKE} />
                  <XAxis
                    dataKey="name"
                    tick={{ ...CHART_AXIS_TICK, fontSize: 10 }}
                    stroke={CHART_GRID_STROKE}
                    interval={esContinua ? 'preserveStartEnd' : 0}
                  />
                  <YAxis yAxisId="left" allowDecimals={false} tick={CHART_AXIS_TICK} stroke={CHART_GRID_STROKE} />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    allowDecimals={false}
                    tick={CHART_AXIS_TICK}
                    stroke={CHART_GRID_STROKE}
                  />
                  <Tooltip
                    {...CHART_TOOLTIP_PROPS}
                    formatter={(value, name) => {
                      if (name === 'fi') return [value, 'f_i'];
                      if (name === 'Fi') return [value, 'F_i acum.'];
                      return [value, name];
                    }}
                  />
                  <Bar yAxisId="left" dataKey="fi" fill="#93c5fd" legendType="none" />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="Fi"
                    stroke="#059669"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    legendType="none"
                  />
                </ComposedChart>
                </ResponsiveContainer>
            </div>
          )}
        </div>
        </div>
      </div>

      <InterpretacionReporte
        codigo={variable.codigo}
        etiqueta={variable.etiqueta}
        tipoTabla={tabla.tipo}
        nValidos={variable.nValidos}
        filas={filas}
        resumen={resumen as Record<string, unknown> | undefined}
      />

      {datosCrudos && (
        <details className="datos-crudos-details">
          <summary>Datos de la muestra (min, max, valores)</summary>
          <p className="hint">
            n = {datosCrudos.n} · min = {datosCrudos.min} · max = {datosCrudos.max}
          </p>
          {verDatosCrudos && <p className="valores-crudos">{datosCrudos.valores.join(', ')}</p>}
          <button type="button" className="btn-link" onClick={() => setVerDatosCrudos((v) => !v)}>
            {verDatosCrudos ? 'Ocultar listado' : 'Mostrar todos los valores'}
          </button>
        </details>
      )}
    </article>
  );
}
