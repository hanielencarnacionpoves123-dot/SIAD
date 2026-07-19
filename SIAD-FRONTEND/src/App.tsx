import { useEffect, useState } from 'react';
import { PasoStepper } from './components/PasoStepper';
import { PanelDataset } from './features/dataset/PanelDataset';
import { PanelPoblacionMuestreo } from './features/analisis/PanelPoblacionMuestreo';
import { VariableReporte } from './features/analisis/VariableReporte';
import { api, mensajeErrorApi, type DatasetEstado } from './api/client';
import {
  hayDatosActivosEnSesion,
  marcarDatosActivosEnSesion,
  quitarDatosActivosEnSesion,
} from './lib/sesion-datos';
import './App.css';

export default function App() {
  const [db, setDb] = useState<Awaited<ReturnType<typeof api.healthDb>> | null>(null);
  const [poblacion, setPoblacion] = useState<Awaited<ReturnType<typeof api.poblacion>> | null>(null);
  const [dataset, setDataset] = useState<DatasetEstado | null>(null);
  const [datosActivos, setDatosActivos] = useState(() => hayDatosActivosEnSesion());
  const [muestreo, setMuestreo] = useState<Awaited<ReturnType<typeof api.calcularMuestreo>> | null>(null);
  const [reporte, setReporte] = useState<Awaited<ReturnType<typeof api.reporteResumen>> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [limpiando, setLimpiando] = useState(false);

  async function refrescarContexto() {
    const [p, d, h] = await Promise.all([api.poblacion(), api.datasetEstado(), api.healthDb()]);
    setPoblacion(p);
    setDataset(d);
    setDb(h);
    if (d.poblacionN === 0) {
      quitarDatosActivosEnSesion();
      setDatosActivos(false);
    }
  }

  useEffect(() => {
    void (async () => {
      try {
        await refrescarContexto();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Error al conectar API');
      }
    })();
  }, []);

  function onDatosListosTrasImportacion() {
    marcarDatosActivosEnSesion();
    setDatosActivos(true);
    void refrescarContexto();
  }

  function onContinuarDatosGuardados() {
    marcarDatosActivosEnSesion();
    setDatosActivos(true);
  }

  async function onLimpiarTodo() {
    setLimpiando(true);
    setError(null);
    try {
      await api.datasetLimpiar();
      quitarDatosActivosEnSesion();
      setDatosActivos(false);
      setMuestreo(null);
      setReporte(null);
      await refrescarContexto();
    } catch (e) {
      setError(mensajeErrorApi(e instanceof Error ? e.message : 'Error al limpiar'));
    } finally {
      setLimpiando(false);
    }
  }

  async function onCalcular() {
    setLoading(true);
    setError(null);
    try {
      const m = await api.calcularMuestreo();
      setMuestreo(m);
      setReporte(await api.reporteResumen());
      await refrescarContexto();
    } catch (e) {
      setError(mensajeErrorApi(e instanceof Error ? e.message : 'Error en muestreo'));
    } finally {
      setLoading(false);
    }
  }

  const N = dataset?.poblacionN ?? poblacion?.poblacion.N ?? 0;
  const hayRestosEnBd = N > 0 && !datosActivos;
  const tieneReporte = Boolean(reporte && reporte.variables.length > 0);

  return (
    <div className="app-shell">
      <div className="app-bg-glow" aria-hidden />
      <div className="layout">
        <header className="header">
          <div>
            <h1 className="brand-title">SIAD</h1>
            <p className="subtitle">Sube tu Excel, elige variables y analiza la muestra</p>
          </div>
          <DbBadge db={db} datosActivos={datosActivos} />
        </header>

        {error && <div className="alert">{error}</div>}

        <div className="workflow-grid">
          <main className="workflow-main">
            <PanelDataset
              datosActivos={datosActivos}
              hayRestosEnBd={hayRestosEnBd}
              dataset={dataset}
              limpiando={limpiando}
              onImported={onDatosListosTrasImportacion}
              onContinuarDatosGuardados={onContinuarDatosGuardados}
              onLimpiar={() => void onLimpiarTodo()}
            />

            {datosActivos && N > 0 && (
              <>
                <PanelPoblacionMuestreo
                  poblacion={poblacion}
                  dataset={dataset}
                  muestreo={muestreo}
                  loading={loading}
                  onCalcular={() => void onCalcular()}
                  onLimpiar={() => void onLimpiarTodo()}
                  limpiando={limpiando}
                />

                {tieneReporte && (
                  <h2 className="reportes-titulo">
                    <span className="step-num">4</span> Resultados (muestra n = {muestreo?.parametros.n ?? '—'})
                  </h2>
                )}

                {reporte?.variables.map((v) => (
                  <VariableReporte key={v.variable.codigo} data={v} />
                ))}
              </>
            )}

            {!datosActivos && N === 0 && (
              <p className="hint empty-hint">No hay datos cargados. Seleccione un Excel arriba para comenzar.</p>
            )}
          </main>

          <PasoStepper datosActivos={datosActivos} tieneReporte={tieneReporte} />
        </div>
      </div>
    </div>
  );
}

function DbBadge({
  db,
  datosActivos,
}: {
  db: Awaited<ReturnType<typeof api.healthDb>> | null;
  datosActivos: boolean;
}) {
  if (!db) return <span className="badge pending">API…</span>;
  const ok = db.status === 'ok' && db.database === 'connected';
  return (
    <div className="db-status db-glass">
      <span className={`badge ${ok ? 'ok' : 'err'}`}>
        {ok ? 'PostgreSQL conectado' : 'BD desconectada'}
      </span>
      {ok && (
        <small>
          {datosActivos ? `${db.egresados} en análisis` : `${db.egresados ?? 0} en BD (sin activar)`} ·{' '}
          {db.latencyMs} ms
        </small>
      )}
      {!ok && db.message && <small>{db.message}</small>}
    </div>
  );
}
