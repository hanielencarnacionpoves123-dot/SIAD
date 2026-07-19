import { useEffect, useRef, useState } from 'react';
import {
  api,
  mensajeErrorApi,
  type ColumnaDataset,
  type DatasetEstado,
  type DatasetPreview,
} from '../../api/client';
import { ModulosAnalisis } from './ModulosAnalisis';

type Props = {
  datosActivos: boolean;
  hayRestosEnBd: boolean;
  dataset: DatasetEstado | null;
  limpiando: boolean;
  onImported: () => void;
  onContinuarDatosGuardados: () => void;
  onLimpiar: () => void;
};

function badgeTipo(tipo: string | undefined) {
  if (!tipo) return 'dato';
  if (tipo.includes('nominal')) return 'Nominal';
  if (tipo.includes('continua')) return 'Continua';
  return 'Discreta';
}

export function PanelDataset({
  datosActivos,
  hayRestosEnBd,
  dataset,
  limpiando,
  onImported,
  onContinuarDatosGuardados,
  onLimpiar,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [preview, setPreview] = useState<DatasetPreview | null>(null);
  const [columnas, setColumnas] = useState<ColumnaDataset[]>([]);
  const [seleccion, setSeleccion] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verModulos, setVerModulos] = useState(false);
  const [modulos, setModulos] = useState<Awaited<ReturnType<typeof api.modulosCodigo>>['modulos']>([]);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    void api.modulosCodigo().then((r) => setModulos(r.modulos));
  }, []);

  useEffect(() => {
    if (!datosActivos) {
      setColumnas([]);
      setPreview(null);
      setArchivo(null);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    void api.datasetColumnas().then((r) => {
      if (r.columnas.length) {
        setColumnas(r.columnas);
        setSeleccion(
          new Set(
            r.columnas
              .filter((c) => c.enPerfil && c.seleccionada && c.codigoVariable)
              .map((c) => c.codigoVariable!),
          ),
        );
      }
    });
  }, [datosActivos]);

  async function onElegirArchivo(file: File) {
    setArchivo(file);
    setError(null);
    setLoading(true);
    try {
      const p = await api.datasetPreview(file);
      setPreview(p);
      const varsPerfil = p.columnas.filter((c) => c.enPerfil && c.codigoVariable);
      setColumnas(p.columnas);
      setSeleccion(new Set(varsPerfil.map((c) => c.codigoVariable!)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al leer archivo');
    } finally {
      setLoading(false);
    }
  }

  async function importar() {
    if (!archivo) return;
    setLoading(true);
    setError(null);
    try {
      await api.datasetImportar(archivo, [...seleccion]);
      setPreview(null);
      setArchivo(null);
      if (inputRef.current) inputRef.current.value = '';
      onImported();
    } catch (e) {
      setError(mensajeErrorApi(e instanceof Error ? e.message : 'Error al importar'));
    } finally {
      setLoading(false);
    }
  }

  async function guardarSeleccion() {
    setLoading(true);
    setError(null);
    try {
      await api.guardarVariablesAnalisis([...seleccion]);
      onImported();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al guardar');
    } finally {
      setLoading(false);
    }
  }

  function toggleCodigo(codigo: string) {
    setSeleccion((prev) => {
      const next = new Set(prev);
      if (next.has(codigo)) next.delete(codigo);
      else next.add(codigo);
      return next;
    });
  }

  function onDropFile(file: File) {
    if (!file.name.match(/\.xlsx?$/i)) {
      setError('Use un archivo .xlsx o .xls');
      return;
    }
    void onElegirArchivo(file);
  }

  const variablesAnalisis = columnas.filter((c) => c.enPerfil && c.codigoVariable);
  const mostrarVariables = datosActivos && variablesAnalisis.length > 0;
  const enPreview = Boolean(preview && archivo);

  return (
    <section className="card card-upload-hero">
      <div className="card-upload-head">
        <h2 className="step-title">
          <span className="step-num">1</span> Subir Excel y elegir variables
        </h2>
        <p className="hint">
          Arrastra tu archivo o impórtalo; los siguientes pasos se desbloquean al cargar datos.
        </p>
      </div>

      {hayRestosEnBd && (
        <div className="banner-restos-bd">
          <p>
            Hay <strong>{dataset?.poblacionN ?? '—'}</strong> registros guardados
            {dataset?.nombreArchivo ? ` («${dataset.nombreArchivo}»)` : ''} de una carga anterior.
          </p>
          <div className="btn-row">
            <button type="button" className="btn secondary" onClick={onContinuarDatosGuardados}>
              Usar esos datos
            </button>
            <button type="button" className="btn btn-danger" disabled={limpiando} onClick={onLimpiar}>
              {limpiando ? 'Limpiando…' : 'Limpiar y subir otro Excel'}
            </button>
          </div>
        </div>
      )}

      <div
        className={`upload-zone-tech ${dragOver ? 'upload-zone-tech--drag' : ''}`}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const f = e.dataTransfer.files[0];
          if (f) onDropFile(f);
        }}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onElegirArchivo(f);
          }}
        />
        <div className="upload-icon-wrap" aria-hidden>
          <span className="upload-icon-cloud">☁</span>
          <span className="upload-icon-sheet">XLS</span>
        </div>
        <p className="upload-lead">
          Arrastra tu archivo Excel (<strong>.xlsx</strong>, <strong>.xls</strong>) aquí o haz clic para subir
        </p>
        <button
          type="button"
          className="btn btn-glow"
          disabled={loading}
          onClick={(e) => {
            e.stopPropagation();
            inputRef.current?.click();
          }}
        >
          {loading ? 'Leyendo archivo…' : 'Seleccionar archivo Excel'}
        </button>
        {archivo && !preview && <p className="upload-filename">{archivo.name}</p>}
        {preview && (
          <div className="preview-pills">
            <span className="pill">N = {preview.N}</span>
            <span className="pill">{preview.nombreHoja}</span>
            <span className={`pill ${preview.validoUnheval ? 'pill-ok' : 'pill-warn'}`}>
              {preview.validoUnheval ? 'Listo para importar' : 'Faltan columnas UNHEVAL'}
            </span>
          </div>
        )}
      </div>

      {(mostrarVariables || enPreview) && (
        <>
          <h3 className="section-subtitle">Variables disponibles ({seleccion.size} seleccionadas)</h3>
          <div className="variables-grid">
            {variablesAnalisis.map((c) => {
              const codigo = c.codigoVariable!;
              const activa = seleccion.has(codigo);
              return (
                <button
                  key={codigo}
                  type="button"
                  className={`variable-card ${activa ? 'variable-card--on' : ''}`}
                  onClick={() => toggleCodigo(codigo)}
                >
                  <span className="variable-card-check" aria-hidden>
                    {activa ? '✓' : ''}
                  </span>
                  <span className="variable-card-title">{c.etiqueta ?? codigo}</span>
                  <span className="variable-card-code">{codigo}</span>
                  <div className="variable-card-badges">
                    <span className="tag tag-muted">{c.tipoDatoInferido}</span>
                    <span className="tag">{badgeTipo(c.tipoEstadistico)}</span>
                  </div>
                  <p className="variable-card-desc">{c.analisisDescripcion.replace(/ · gráficos:.+$/i, '.')}</p>
                  <div className="variable-card-graficos">
                    {c.graficosSugeridos.map((g) => (
                      <span key={g} className="tag tag-outline">
                        {g}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="btn-row">
            {enPreview && (
              <button
                type="button"
                className="btn"
                disabled={loading || !preview?.validoUnheval || seleccion.size === 0}
                onClick={() => void importar()}
              >
                Importar datos y continuar
              </button>
            )}
            {datosActivos && !enPreview && (
              <>
                <button
                  type="button"
                  className="btn secondary"
                  disabled={loading || seleccion.size === 0}
                  onClick={() => void guardarSeleccion()}
                >
                  Guardar variables seleccionadas
                </button>
                <button type="button" className="btn btn-danger-outline" disabled={limpiando} onClick={onLimpiar}>
                  Limpiar datos cargados
                </button>
              </>
            )}
          </div>
        </>
      )}

      {error && <p className="alert-inline">{error}</p>}

      <button type="button" className="btn-link modulos-toggle" onClick={() => setVerModulos((v) => !v)}>
        {verModulos ? 'Ocultar' : 'Ver'} componentes del análisis
      </button>
      {verModulos && <ModulosAnalisis modulos={modulos} />}
    </section>
  );
}
