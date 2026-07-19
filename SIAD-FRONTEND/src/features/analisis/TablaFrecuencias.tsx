import { useMemo, useState } from 'react';

const ENCABEZADOS: Record<string, string> = {
  modalidad: 'Modalidad / valor',
  etiqueta: 'Intervalo',
  Li: 'L_i',
  Ls: 'L_s',
  Xi: 'X_i',
  fi: 'f_i',
  hi: 'h_i',
  hiPorc: 'h_i (%)',
  Fi: 'F_i',
  Hi: 'H_i',
  HiPorc: 'H_i (%)',
};

export function formatCelda(columna: string, valor: unknown): string {
  if (valor === null || valor === undefined) return '—';
  if (columna === 'hiPorc' || columna === 'HiPorc') return `${valor}%`;
  if (columna === 'hi' || columna === 'Hi') return String(valor);
  return String(valor);
}

export function encabezadoColumna(key: string): string {
  return ENCABEZADOS[key] ?? key;
}

type Props = {
  filas: Record<string, string | number>[];
  maxFilas?: number;
  titulo?: string;
};

export function TablaFrecuencias({ filas, maxFilas = 15, titulo = 'Tabla de frecuencias' }: Props) {
  const [verTodas, setVerTodas] = useState(false);
  const ordenadas = useMemo(() => {
    if (!filas.length || !('fi' in filas[0]!)) return filas;
    return [...filas].sort((a, b) => Number(b.fi ?? 0) - Number(a.fi ?? 0));
  }, [filas]);
  const visibles = verTodas ? ordenadas : ordenadas.slice(0, maxFilas);
  const columnas = Object.keys(filas[0] ?? {});

  if (filas.length === 0) return null;

  return (
    <div className="tabla-frec-block reporte-panel-claro">
      <div className="tabla-frec-head">
        <h3 className="bloque-titulo">{titulo}</h3>
        <span className="pill pill-muted">{ordenadas.length} filas</span>
      </div>
      <div className="table-wrap tabla-frecuencias">
        <table>
          <thead>
            <tr>
              {columnas.map((k) => (
                <th key={k}>{encabezadoColumna(k)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibles.map((row, i) => (
              <tr key={i} className={i % 2 === 0 ? 'row-alt' : undefined}>
                {columnas.map((k) => (
                  <td key={k} className={k === 'modalidad' || k === 'etiqueta' ? 'cell-modalidad' : undefined}>
                    {formatCelda(k, row[k])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {ordenadas.length > maxFilas && (
        <button type="button" className="btn-link" onClick={() => setVerTodas((v) => !v)}>
          {verTodas ? 'Mostrar menos' : `Ver todas las filas (${ordenadas.length})`}
        </button>
      )}
    </div>
  );
}
