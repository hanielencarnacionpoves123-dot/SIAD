export type SturgesPasoCalculo = {
  magnitud: string;
  expresion: string;
  valorDecimal: number;
  reglaRedondeo: string;
  valorAplicado: number;
};

function formatDecimal(v: number): string {
  if (Number.isInteger(v)) return String(v);
  return v.toFixed(6).replace(/\.?0+$/, '');
}

export function TablaPasosSturges({ pasos }: { pasos: SturgesPasoCalculo[] }) {
  return (
    <table className="pasos-sturges">
      <thead>
        <tr>
          <th>Magnitud</th>
          <th>Cálculo</th>
          <th>Valor decimal</th>
          <th>Redondeo</th>
          <th>Valor usado</th>
        </tr>
      </thead>
      <tbody>
        {pasos.map((p) => (
          <tr key={p.magnitud}>
            <td>{p.magnitud}</td>
            <td className="mono">{p.expresion}</td>
            <td>{formatDecimal(p.valorDecimal)}</td>
            <td>{p.reglaRedondeo}</td>
            <td>
              <strong>{formatDecimal(p.valorAplicado)}</strong>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
