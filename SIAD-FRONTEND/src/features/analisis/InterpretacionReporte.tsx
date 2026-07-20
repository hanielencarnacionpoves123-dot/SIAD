import { useMemo } from 'react';
import { construirParrafosInterpretacion } from './interpretacion-reporte';

type Props = {
  codigo: string;
  etiqueta: string;
  tipoTabla: string;
  nValidos: number;
  filas: Record<string, string | number>[];
  resumen?: Record<string, unknown>;
};

export function InterpretacionReporte(props: Props) {
  const { codigo, etiqueta, tipoTabla, nValidos, filas, resumen } = props;
  const parrafos = useMemo(
    () => construirParrafosInterpretacion({ codigo, etiqueta, tipoTabla, nValidos, filas, resumen }),
    [codigo, etiqueta, tipoTabla, nValidos, filas, resumen],
  );

  if (parrafos.length === 0) return null;

  return (
    <section className="interpretacion-block reporte-panel-claro" aria-labelledby={`interp-${props.codigo}`}>
      <h3 className="bloque-titulo" id={`interp-${props.codigo}`}>
        Interpretación
      </h3>
      <p className="interpretacion-nota">Lectura descriptiva sobre la muestra (no sobre la población N).</p>
      <div className="interpretacion-texto">
        {parrafos.map((texto, i) => (
          <p key={i}>{texto}</p>
        ))}
      </div>
    </section>
  );
}
