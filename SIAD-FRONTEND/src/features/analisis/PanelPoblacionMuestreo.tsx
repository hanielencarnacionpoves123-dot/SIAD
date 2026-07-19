import type { DatasetEstado, MuestreoResult, PoblacionResumen } from '../../api/client';

type Props = {
  poblacion: PoblacionResumen | null;
  dataset: DatasetEstado | null;
  muestreo: MuestreoResult | null;
  loading: boolean;
  limpiando?: boolean;
  onCalcular: () => void;
  onLimpiar?: () => void;
};

export function PanelPoblacionMuestreo({
  poblacion,
  dataset,
  muestreo,
  loading,
  limpiando,
  onCalcular,
  onLimpiar,
}: Props) {
  const N = poblacion?.poblacion.N ?? dataset?.poblacionN ?? 0;
  const fuente = poblacion?.poblacion.fuente ?? dataset?.nombreArchivo ?? '—';
  const importadoEn = poblacion?.poblacion.importadoEn ?? dataset?.importadoEn;

  const catalogo = new Map(
    (poblacion?.variablesDisponibles ?? []).map((v) => [v.codigo, v]),
  );
  const codigos =
    dataset?.variablesSeleccionadas && dataset.variablesSeleccionadas.length > 0
      ? dataset.variablesSeleccionadas
      : (poblacion?.variablesDisponibles ?? []).map((v) => v.codigo);

  const variables = codigos.map((codigo) => {
    const meta = catalogo.get(codigo);
    return {
      codigo,
      etiqueta: meta?.etiqueta ?? codigo,
      tipo: meta?.tipo ?? '',
    };
  });

  const p = muestreo?.parametros;

  return (
    <section className="card card-paso-analisis">
      <div className="paso-analisis-grid">
        <div className="paso-bloque">
          <h2>2. Población cargada</h2>
          <div className="stat-hero">
            <span className="stat-hero-num">{N > 0 ? N.toLocaleString('es-PE') : '—'}</span>
            <span className="stat-hero-label">egresados (N)</span>
          </div>
          <dl className="stat-dl">
            <div>
              <dt>Archivo</dt>
              <dd>{fuente}</dd>
            </div>
            {importadoEn && (
              <div>
                <dt>Última importación</dt>
                <dd>{new Date(importadoEn).toLocaleString('es-PE')}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="paso-bloque">
          <h2>3. Muestra y reportes</h2>
          <p className="hint paso-hint">
            M.A.S. sin reemplazo · confianza 95 % · error máximo 5 %
          </p>
          <button
            type="button"
            className="btn btn-block"
            disabled={loading || N === 0 || variables.length === 0}
            onClick={onCalcular}
          >
            {loading ? 'Calculando muestra…' : 'Calcular muestra y mostrar análisis'}
          </button>
          {N === 0 && <p className="hint warn-hint">Importe un Excel en el paso 1.</p>}
          {N > 0 && variables.length === 0 && (
            <p className="hint warn-hint">Seleccione al menos una variable en el paso 1.</p>
          )}

          {p && (
            <div className="muestreo-resumen">
              <div className="muestreo-kpi">
                <span className="muestreo-kpi-val">{String(p.n)}</span>
                <span className="muestreo-kpi-lbl">n (muestra)</span>
              </div>
              <dl className="stat-dl compact">
                <div>
                  <dt>n₀</dt>
                  <dd>{Number(p.n0).toFixed(2)}</dd>
                </div>
                <div>
                  <dt>n_f</dt>
                  <dd>{Number(p.nf).toFixed(2)}</dd>
                </div>
                <div>
                  <dt>Semilla</dt>
                  <dd>{String(p.semilla)}</dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </div>

      <div className="variables-incluidas">
        <div className="variables-incluidas-head">
          <h3>Variables a analizar en el reporte</h3>
          <span className="pill">{variables.length} seleccionadas</span>
        </div>
        {variables.length === 0 ? (
          <p className="hint">Marque variables en el paso 1 y guarde o importe.</p>
        ) : (
          <ul className="variables-incluidas-list">
            {variables.map((v, i) => (
              <li key={v.codigo}>
                <span className="var-idx">{i + 1}</span>
                <div className="var-info">
                  <strong>{v.etiqueta}</strong>
                  <span className="var-code">{v.codigo}</span>
                </div>
                {v.tipo && <span className="tag tag-muted tag-sm">{tipoLegible(v.tipo)}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
      {onLimpiar && (
        <p className="hint limpiar-footer">
          <button type="button" className="btn-link btn-link-danger" disabled={limpiando} onClick={onLimpiar}>
            Limpiar todos los datos y empezar de cero
          </button>
        </p>
      )}
    </section>
  );
}

function tipoLegible(tipo: string): string {
  if (tipo.includes('nominal')) return 'Nominal';
  if (tipo.includes('continua')) return 'Continua';
  if (tipo.includes('discreta')) return 'Discreta';
  return tipo;
}
