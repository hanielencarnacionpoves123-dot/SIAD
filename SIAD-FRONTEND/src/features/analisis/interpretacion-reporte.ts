function fmtPct(val: number): string {
  if (!Number.isFinite(val)) return '—';
  return val.toFixed(2).replace(/\.?0+$/, '');
}

function fmtNum(val: unknown, dec = 2): string {
  if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
  if (Number.isInteger(val)) return String(val);
  return val.toFixed(dec).replace(/\.?0+$/, '');
}

function etiquetaFila(row: Record<string, string | number>): string {
  if (row.etiqueta != null && String(row.etiqueta).trim()) return String(row.etiqueta);
  if (row.modalidad != null) return String(row.modalidad);
  return '—';
}

export type InterpretacionInput = {
  codigo: string;
  etiqueta: string;
  tipoTabla: string;
  nValidos: number;
  filas: Record<string, string | number>[];
  resumen?: Record<string, unknown>;
};

/** Párrafos de interpretación descriptiva para la UI (muestra n). */
export function construirParrafosInterpretacion(input: InterpretacionInput): string[] {
  const { etiqueta, tipoTabla, nValidos: n, resumen } = input;
  const filas = [...input.filas].sort((a, b) => Number(b.fi ?? 0) - Number(a.fi ?? 0));
  if (n <= 0 || filas.length === 0) return [];

  const out: string[] = [
    `Los cuadros y gráficos anteriores describen la variable «${etiqueta}» en la muestra seleccionada (n = ${n} casos válidos).`,
  ];

  const top = filas[0]!;
  const topFi = Number(top.fi ?? 0);
  const topHiPct =
    top.hiPorc != null ? Number(top.hiPorc) : top.hi != null ? Number(top.hi) * 100 : (topFi / n) * 100;
  const topEt = etiquetaFila(top);

  if (tipoTabla === 'nominal') {
    out.push(
      `La categoría de mayor frecuencia es «${topEt}», con f_i = ${topFi}, equivalente al ${fmtPct(topHiPct)} % de la muestra (h_i).`,
    );
    if (filas[1]) {
      const s = filas[1];
      const hi2 =
        s.hiPorc != null ? Number(s.hiPorc) : s.hi != null ? Number(s.hi) * 100 : (Number(s.fi) / n) * 100;
      out.push(
        `En segundo lugar aparece «${etiquetaFila(s)}» (f_i = ${s.fi}, ${fmtPct(hi2)} %). El gráfico circular resume la participación porcentual de las principales modalidades.`,
      );
    }
    if (filas.length > 2) {
      const otrosFi = filas.slice(2).reduce((acc, r) => acc + Number(r.fi ?? 0), 0);
      out.push(
        `Las demás modalidades suman ${otrosFi} casos (${fmtPct((otrosFi / n) * 100)} %), lo que indica una distribución ${filas.length > 6 ? 'dispersa entre varias escuelas' : 'concentrada en pocas categorías'}.`,
      );
    }
  }

  if (tipoTabla === 'discreta') {
    const sufijo = input.codigo === 'EDAD' ? ' años' : '';
    out.push(
      `El valor más frecuente es ${topEt}${sufijo}, con f_i = ${topFi} (${fmtPct(topHiPct)} % de la muestra).`,
    );
    const ult = filas[filas.length - 1];
    if (ult && filas.length > 1) {
      const hiAcum = ult.HiPorc != null ? Number(ult.HiPorc) : ult.Hi != null ? Number(ult.Hi) * 100 : null;
      if (hiAcum != null) {
        out.push(
          `La ojiva muestra que el ${fmtPct(hiAcum)} % de los egresados acumula hasta la modalidad «${etiquetaFila(ult)}» (F_i acumulada).`,
        );
      }
    }
  }

  if (tipoTabla === 'agrupada_sturges') {
    out.push(
      `El intervalo con mayor frecuencia absoluta es ${topEt}, con f_i = ${topFi} (${fmtPct(topHiPct)} % en ese intervalo).`,
    );
    const ult = filas[filas.length - 1];
    if (ult?.HiPorc != null) {
      out.push(
        `Hasta el intervalo «${etiquetaFila(ult)}» se acumula el ${fmtPct(Number(ult.HiPorc))} % de los casos (H_i).`,
      );
    }
  }

  if (resumen && Object.keys(resumen).length > 0 && tipoTabla !== 'nominal') {
    const partes: string[] = [];
    if (resumen.media != null) partes.push(`media = ${fmtNum(resumen.media)}`);
    if (resumen.mediana != null) partes.push(`mediana = ${fmtNum(resumen.mediana)}`);
    if (resumen.moda != null) {
      const mo = Array.isArray(resumen.moda) ? resumen.moda.join(', ') : String(resumen.moda);
      partes.push(`moda = ${mo}`);
    }
    if (resumen.desviacionEstandar != null) {
      partes.push(`desviación estándar = ${fmtNum(resumen.desviacionEstandar)}`);
    }
    if (resumen.coeficienteVariacionPorc != null && resumen.coeficienteVariacionPorc !== '') {
      partes.push(`CV = ${fmtNum(resumen.coeficienteVariacionPorc)} %`);
    }
    if (partes.length) {
      out.push(`Las medidas de resumen indican: ${partes.join('; ')}.`);
    }
    const cv = Number(resumen.coeficienteVariacionPorc);
    if (Number.isFinite(cv)) {
      if (cv < 15) out.push('El coeficiente de variación sugiere baja dispersión relativa en torno a la media.');
      else if (cv > 30) out.push('El coeficiente de variación refleja alta dispersión relativa en la muestra.');
    }
  }

  if (tipoTabla === 'nominal' && resumen?.moda) {
    const mo = Array.isArray(resumen.moda) ? resumen.moda.join(', ') : String(resumen.moda);
    out.push(`La moda muestral (categoría más repetida) coincide con «${mo}».`);
  }

  return out;
}
