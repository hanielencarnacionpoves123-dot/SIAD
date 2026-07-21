type Props = {
  tipo: 'word' | 'pdf' | 'latex';
  pct: number;
  mensaje: string;
};

export function DescargaInformeOverlay({ tipo, pct, mensaje }: Props) {
  const titulo =
    tipo === 'word' ? 'Word (.docx)' : tipo === 'pdf' ? 'PDF (.pdf)' : 'LaTeX (.tex)';

  return (
    <div className="descarga-overlay" role="dialog" aria-modal="true" aria-labelledby="descarga-titulo">
      <div className="descarga-panel">
        <h3 id="descarga-titulo">Generando informe {titulo}</h3>
        <p className="descarga-mensaje">{mensaje}</p>
        <div className="descarga-bar-track" aria-hidden>
          <div className="descarga-bar-fill" style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
        </div>
        <div className="descarga-meta">
          <span className="descarga-pct">{pct}%</span>
          <span className="descarga-hint">Puede tardar hasta 1 minuto (tablas y gráficos).</span>
        </div>
      </div>
    </div>
  );
}
