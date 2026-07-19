import type { ModuloInforme } from '../../api/client';

const ORDEN_CATEGORIA = [
  'importacion',
  'inferencia',
  'tablas',
  'derivadas',
  'muestreo',
  'reporte',
  'visualizacion',
] as const;

const TITULO_CATEGORIA: Record<string, string> = {
  importacion: 'Carga de datos',
  inferencia: 'Detección de columnas',
  tablas: 'Tablas de frecuencia',
  derivadas: 'Variables calculadas',
  muestreo: 'Muestreo (M.A.S.)',
  reporte: 'Armado del reporte',
  visualizacion: 'Gráficos en pantalla',
};

type Props = {
  modulos: ModuloInforme[];
};

export function ModulosAnalisis({ modulos }: Props) {
  const porCategoria = ORDEN_CATEGORIA.map((cat) => ({
    id: cat,
    titulo: TITULO_CATEGORIA[cat] ?? cat,
    items: modulos
      .filter((m) => (m.categoria ?? 'reporte') === cat)
      .sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99)),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="modulos-panel">
      <p className="hint modulos-intro">
        SIAD procesa su Excel en pasos: importación, detección de tipos, muestreo sobre la población cargada y
        estadística descriptiva sobre la muestra. Hoy la <strong>importación completa</strong> usa el perfil de
        egresados UNHEVAL (mismos encabezados); la vista previa puede leer otros Excel y sugerir análisis por columna.
      </p>
      {porCategoria.map((grupo) => (
        <div key={grupo.id} className="modulos-grupo">
          <h4 className="modulos-grupo-titulo">{grupo.titulo}</h4>
          <div className="modulos-grid">
            {grupo.items.map((m) => (
              <article key={m.id} className="modulo-card">
                <h5>{m.titulo}</h5>
                <p>{m.responsabilidad}</p>
                {m.funcionesClave && m.funcionesClave.length > 0 && (
                  <div className="modulo-tags">
                    {m.funcionesClave.map((f) => (
                      <span key={f} className="tag">
                        {f}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
