const ETIQUETAS: Record<string, string> = {
  media: 'Media',
  mediana: 'Mediana',
  moda: 'Moda',
  varianza: 'Varianza',
  desviacionEstandar: 'Desv. estándar',
  coeficienteVariacionPorc: 'Coef. variación (%)',
};

type Props = {
  resumen: Record<string, unknown>;
  esNominal: boolean;
};

export function ResumenMedidas({ resumen, esNominal }: Props) {
  const entries = Object.entries(resumen).filter(([, v]) => v !== undefined && v !== null);
  if (entries.length === 0) return null;

  return (
    <div className="medidas-block">
      <h3 className="bloque-titulo">Medidas de resumen</h3>
      <div className="medidas-grid">
        {entries.map(([key, val]) => (
          <div key={key} className="medida-card">
            <span className="medida-label">{ETIQUETAS[key] ?? key}</span>
            <span className="medida-valor">{formatearValor(key, val, esNominal)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatearValor(key: string, val: unknown, esNominal: boolean): string {
  if (key === 'moda') {
    const arr = Array.isArray(val) ? val : [val];
    const texto = arr.map(String).join(', ');
    return esNominal && arr.length > 1 ? `${texto} (empate)` : texto;
  }
  if (typeof val === 'number') {
    return Number.isInteger(val) ? String(val) : val.toFixed(4).replace(/\.?0+$/, '');
  }
  return String(val);
}
