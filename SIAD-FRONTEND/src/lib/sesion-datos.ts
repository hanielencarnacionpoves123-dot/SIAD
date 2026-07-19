const SESSION_KEY = 'siad_datos_activos';

export function marcarDatosActivosEnSesion(): void {
  sessionStorage.setItem(SESSION_KEY, '1');
}

export function hayDatosActivosEnSesion(): boolean {
  return sessionStorage.getItem(SESSION_KEY) === '1';
}

export function quitarDatosActivosEnSesion(): void {
  sessionStorage.removeItem(SESSION_KEY);
}
