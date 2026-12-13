import type { Resultado, EstadoGuardado } from '../domain/contratos';
import type { DatosOS } from '../domain/datos';
import { identidadActual, marcarGuardado } from './estado-demo';

export interface CambioGuardado {
  id: string;
  activo: boolean;
  titulo: string;
}

export function cambiosDeGuardados(datos: Pick<DatosOS, 'guardar'>) {
  let identidad = identidadActual();
  let version = 0;
  const enCurso = new Map<string, symbol>();
  let ultimo: symbol | undefined;

  return {
    actualizarIdentidad(miembroId: string) {
      if (miembroId === identidad) return false;
      identidad = miembroId;
      version++;
      enCurso.clear();
      ultimo = undefined;
      return true;
    },
    async cambiar(
      cambio: CambioGuardado,
      iniciar: () => void,
      terminar: (resultado: Resultado<EstadoGuardado>, mostrarAviso: boolean) => void,
    ) {
      const { id, activo } = cambio;
      const miembroId = identidadActual();
      if (miembroId !== identidad || miembroId === 'sin-sesion' || enCurso.has(id)) return;
      const versionInicial = version;
      const operacion = Symbol(id);
      enCurso.set(id, operacion);
      ultimo = operacion;
      iniciar();

      let resultado: Resultado<EstadoGuardado>;
      try {
        resultado = await datos.guardar(id, activo);
      } catch {
        resultado = { ok: false, fallo: { codigo: 'temporal', mensaje: 'No pudimos actualizar Guardados.', reintentable: true } };
      }
      if (versionInicial !== version || miembroId !== identidadActual() || enCurso.get(id) !== operacion) return;
      if (resultado.ok) await marcarGuardado(id, resultado.dato.activo, miembroId);
      if (versionInicial !== version || miembroId !== identidadActual() || enCurso.get(id) !== operacion) return;
      enCurso.delete(id);
      terminar(resultado, ultimo === operacion);
    },
  };
}
