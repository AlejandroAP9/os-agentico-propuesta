/**
 * Set de íconos del OS Agéntico. Dueño: Opus · sistema y marco.
 * Una sola familia: línea de 1,75 sobre una grilla de 24 × 24, puntas y uniones redondeadas, `currentColor`.
 * Cada valor es el contenido interior del <svg>. Para sumar un ícono, pídeselo al dueño (no se crean sueltos).
 */
export const ICONOS = {
  hoy: '<circle cx="12" cy="12" r="4"/><path d="M12 2.75v2M12 19.25v2M2.75 12h2M19.25 12h2M5.46 5.46l1.41 1.41M17.13 17.13l1.41 1.41M5.46 18.54l1.41-1.41M17.13 6.87l1.41-1.41"/>',
  buscar: '<circle cx="10.75" cy="10.75" r="6.25"/><path d="m15.4 15.4 4.85 4.85"/>',
  roadmap: '<path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5-5.5 2.5Z"/><path d="M9 4v13.5M15 6.5V20"/>',
  comunidad: '<circle cx="9" cy="8.5" r="3.25"/><path d="M3.25 19.5c0-3.2 2.6-5.25 5.75-5.25s5.75 2.05 5.75 5.25"/><circle cx="16.75" cy="9.25" r="2.5"/><path d="M16.5 14.25c2.55.1 4.25 1.9 4.25 4.75"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  resumen: '<path d="M9.5 7h10.5M9.5 12h10.5M9.5 17h6.5"/><circle cx="5" cy="7" r="1" fill="currentColor" stroke="none"/><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="5" cy="17" r="1" fill="currentColor" stroke="none"/>',
  ranking: '<path d="M3.5 20.25h17"/><path d="M4.75 20.25v-6.5h4.5v6.5M9.25 20.25V8.25h5.5v12M14.75 20.25v-4.5h4.5v4.5"/>',
  radar: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="m12 12 5.25-5.25"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
  sesiones: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.75h17M8 3v4M16 3v4"/>',
  'mis-cosas': '<rect x="3.25" y="4.5" width="17.5" height="4.5" rx="1.5"/><path d="M5 9v9.25c0 .97.78 1.75 1.75 1.75h10.5c.97 0 1.75-.78 1.75-1.75V9M10 13h4"/>',
  beneficios: '<rect x="3.75" y="8.25" width="16.5" height="4" rx="1"/><path d="M5.25 12.25v7.75h13.5v-7.75M12 8.25V20"/><path d="M12 8.25c-2.2 0-4.5-.6-4.5-2.35A1.9 1.9 0 0 1 10.6 4.6C11.7 5.5 12 8.25 12 8.25Zm0 0c2.2 0 4.5-.6 4.5-2.35a1.9 1.9 0 0 0-3.1-1.3C12.3 5.5 12 8.25 12 8.25Z"/>',
  perfil: '<circle cx="12" cy="8.25" r="3.75"/><path d="M4.75 20.25c0-3.75 3.2-6.25 7.25-6.25s7.25 2.5 7.25 6.25"/>',
  ajustes: '<path d="M4 7h9M17.5 7H20M4 17h2.5M11 17h9"/><circle cx="15.25" cy="7" r="2.25"/><circle cx="8.75" cy="17" r="2.25"/>',
  salir: '<path d="M13.5 4.25H6.75c-1.1 0-2 .9-2 2v11.5c0 1.1.9 2 2 2h6.75"/><path d="M10 12h10.25M16.75 8.5 20.25 12l-3.5 3.5"/>',
  volver: '<path d="M19.5 12H5M11 6l-6 6 6 6"/>',
  siguiente: '<path d="m9.5 5.75 6.25 6.25-6.25 6.25"/>',
  anterior: '<path d="M14.5 5.75 8.25 12l6.25 6.25"/>',
  abajo: '<path d="m5.75 9.5 6.25 6.25 6.25-6.25"/>',
  cerrar: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
  guardar: '<path d="M6.5 4.75c0-.69.56-1.25 1.25-1.25h8.5c.69 0 1.25.56 1.25 1.25V20.5L12 16.75 6.5 20.5Z"/>',
  guardado: '<path d="M6.5 4.75c0-.69.56-1.25 1.25-1.25h8.5c.69 0 1.25.56 1.25 1.25V20.5L12 16.75 6.5 20.5Z"/><path d="m9.5 10 1.75 1.75 3.25-3.5"/>',
  enviar: '<path d="M12 19.5V5M6 11l6-6 6 6"/>',
  detener: '<rect x="6.75" y="6.75" width="10.5" height="10.5" rx="1.75"/>',
  reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  'en-vivo': '<circle cx="12" cy="12" r="2"/><path d="M8.1 8.1a5.5 5.5 0 0 0 0 7.8M15.9 8.1a5.5 5.5 0 0 1 0 7.8M5.3 5.3a9.5 9.5 0 0 0 0 13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2.25"/><path d="m16 10.25 5-3v9.5l-5-3"/>',
  clase: '<path d="M12 6.5C10 5 7 4.4 3.5 4.9v13.25c3.5-.5 6.5.1 8.5 1.6 2-1.5 5-2.1 8.5-1.6V4.9C17 4.4 14 5 12 6.5Zm0 0v13.25"/>',
  post: '<path d="M13.75 3.5H7c-1.1 0-2 .9-2 2v13c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V8.75Z"/><path d="M13.75 3.5v5.25H19M8.75 13h6.5M8.75 16.5H13"/>',
  comentario: '<path d="M5 4.75h14c.83 0 1.5.67 1.5 1.5v9.25c0 .83-.67 1.5-1.5 1.5h-8l-4.5 3.5V17H5c-.83 0-1.5-.67-1.5-1.5V6.25c0-.83.67-1.5 1.5-1.5Z"/>',
  nota: '<path d="M4 20h4L19.1 8.9a2.1 2.1 0 0 0-3-3L5 17Z"/><path d="m14.5 7.5 3 3"/>',
  idea: '<path d="M9.25 17.5h5.5M10.25 20.5h3.5"/><path d="M12 3.5a6 6 0 0 0-3.6 10.8c.6.45.85 1.1.85 1.8v1.4h5.5v-1.4c0-.7.25-1.35.85-1.8A6 6 0 0 0 12 3.5Z"/>',
  candado: '<rect x="5" y="10.5" width="14" height="10" rx="2.25"/><path d="M8.25 10.5V8a3.75 3.75 0 0 1 7.5 0v2.5M12 14.5v2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  espada: '<path d="M20.25 3.75v3.5l-9.5 9.5-3.5-3.5 9.5-9.5Z"/><path d="m5.25 12 6.75 6.75M8 16l-3.75 3.75"/>',
  corona: '<path d="M4.25 17.25 3 7.5l5 3.75 4-6 4 6 5-3.75-1.25 9.75Z"/><path d="M4.25 20.5h15.5"/>',
  escudo: '<path d="M12 3.5 19.5 6v5.75c0 4.4-3.15 7.7-7.5 8.9-4.35-1.2-7.5-4.5-7.5-8.9V6Z"/>',
  xp: '<path d="m12 3.5 2.25 5.4 5.75.45-4.4 3.75 1.4 5.65L12 15.8l-5 2.95 1.4-5.65L4 9.35l5.75-.45Z"/>',
  filtro: '<path d="M4 6.5h16M7 12h10M10 17.5h4"/>',
  externo: '<path d="M14 4.25h5.75V10M19.75 4.25 11 13"/><path d="M17.25 14v4.5c0 .83-.67 1.5-1.5 1.5H5.5c-.83 0-1.5-.67-1.5-1.5V8.25c0-.83.67-1.5 1.5-1.5H10"/>',
  error: '<path d="M10.3 4.6a2 2 0 0 1 3.4 0l7.3 12.5a2 2 0 0 1-1.7 3H4.7a2 2 0 0 1-1.7-3Z"/><path d="M12 9.5v4"/><circle cx="12" cy="16.6" r=".95" fill="currentColor" stroke="none"/>',
  reintentar: '<path d="M19.75 12a7.75 7.75 0 1 1-2.27-5.48"/><path d="M19.75 4.25v4.5h-4.5"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.25"/><circle cx="12" cy="7.9" r=".95" fill="currentColor" stroke="none"/>',
} as const;

export type NombreIcono = keyof typeof ICONOS;
export const NOMBRES_ICONOS = Object.keys(ICONOS) as NombreIcono[];
