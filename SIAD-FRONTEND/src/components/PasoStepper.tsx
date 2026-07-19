type Paso = {
  num: number;
  titulo: string;
  estado: 'activo' | 'bloqueado' | 'completo' | 'aviso';
};

type Props = {
  datosActivos: boolean;
  tieneReporte: boolean;
};

export function PasoStepper({ datosActivos, tieneReporte }: Props) {
  const pasos: Paso[] = [
    { num: 1, titulo: 'Subir Excel', estado: 'activo' },
    {
      num: 2,
      titulo: 'Definir variables',
      estado: datosActivos ? 'completo' : 'bloqueado',
    },
    {
      num: 3,
      titulo: 'Configurar análisis',
      estado: datosActivos ? 'activo' : 'bloqueado',
    },
    {
      num: 4,
      titulo: 'Generar reporte',
      estado: tieneReporte ? 'completo' : datosActivos ? 'aviso' : 'bloqueado',
    },
  ];

  return (
    <aside className="paso-stepper" aria-label="Pasos del flujo">
      <p className="paso-stepper-label">Flujo de trabajo</p>
      <ol className="paso-stepper-list">
        {pasos.map((p, i) => (
          <li key={p.num} className={`paso-item paso-item--${p.estado}`}>
            <div className="paso-line">
              <span className="paso-dot">{p.estado === 'completo' ? '✓' : p.num}</span>
              {i < pasos.length - 1 && <span className="paso-connector" />}
            </div>
            <div className="paso-text">
              <span className="paso-titulo">{p.titulo}</span>
              {p.estado === 'bloqueado' && <span className="paso-icon" title="Bloqueado">🔒</span>}
              {p.estado === 'aviso' && <span className="paso-icon" title="Pendiente">⚠</span>}
            </div>
          </li>
        ))}
      </ol>
    </aside>
  );
}
