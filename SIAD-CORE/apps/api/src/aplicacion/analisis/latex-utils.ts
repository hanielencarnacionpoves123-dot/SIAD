/** Escapa texto para LaTeX (UTF-8, babel spanish). */
export function escaparLatex(texto: string): string {
  return texto
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/([#%&_$~^{}[\]])/g, '\\$1')
    .replace(/</g, '\\textless{}')
    .replace(/>/g, '\\textgreater{}')
    .replace(/"/g, "''")
    .replace(/'/g, "'");
}

/** Escapa código dentro de lstlisting (menos agresivo). */
export function escaparListing(codigo: string): string {
  return codigo.replace(/\u2028/g, '\n').replace(/\u2029/g, '\n');
}
