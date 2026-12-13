/**
 * Proyección del progreso de la demo sobre el HTML estático (Opus · pantallas C). No escribe estado: lee
 * `estadoDemo` con `suscribirEstado` y calcula con `src/domain/progreso.ts` (Sol), por identidad, para que ninguna
 * cifra contradiga a otra después de completar o vencer (A3-10, A3-11). Pinta atributos propios (`data-proy*`),
 * nunca las regiones de las islas.
 *
 *  - `[data-proy-jefe="<id>"]`: tramos `[data-seg]`, `[data-proy="vida"]`, `[data-proy="dados"]`,
 *    `[data-proy-evidencia="<golpe>"]` y, si la raíz no es la isla, su `data-estado`.
 *  - `[data-proy-impacto]` dentro de esa raíz: `data-impacto="si"` 400 ms cuando baja la vida.
 *  - `[data-desbloqueo="<jefe>"]`: `data-bloqueada="si|no"` según si el jefe está vencido.
 *  - `[data-proy-siguiente]`: la misión actual según `siguienteAccion` (título, paso, minutos, XP, Continuar).
 *  - `[data-proy="misiones-hechas|xp-plan|pasos-hechos|golpes-semana"]`: cifras de `totales` y del estado.
 *  - `[data-proy-notas-reunion]`: las dos respuestas del golpe final, como punto de partida de la propuesta.
 *  - `[data-proy-seg-mision="<mision>"]`: estado del tramo del presupuesto según las casillas de la misión.
 */
import type { EstadoDemo, Plan } from '../../domain/contratos';
import { proyectarJefe, siguienteAccion, totales } from '../../domain/progreso';
import { rutas } from '../../domain/manifiesto';
import { duracion, miles, xp } from '../../domain/formato';
import { suscribirEstado } from '../../interactions/estado-demo';

function leerPlan(): Plan | undefined {
  const nodo = document.getElementById('datos-plan');
  try {
    return nodo?.textContent ? (JSON.parse(nodo.textContent) as Plan) : undefined;
  } catch {
    return undefined;
  }
}

const poner = (raiz: ParentNode, nombre: string, valor: string) =>
  raiz.querySelectorAll<HTMLElement>(`[data-proy="${nombre}"]`).forEach((n) => { n.textContent = valor; });

function pintarPresupuesto() {
  document.querySelectorAll<HTMLElement>('[data-proy-seg-mision]').forEach((seg) => {
    const casillas = [...document.querySelectorAll<HTMLInputElement>(`[data-mision="${seg.dataset['proySegMision']}"] input[data-action="paso"]`)];
    if (!casillas.length) return;
    const hechas = casillas.filter((c) => c.checked).length;
    seg.dataset['estado'] = hechas === casillas.length ? 'hecha' : hechas > 0 ? 'en_curso' : 'pendiente';
  });
}

function pintarSiguiente(plan: Plan, estado: EstadoDemo) {
  const accion = siguienteAccion(plan, estado);
  document.querySelectorAll<HTMLElement>('[data-proy-siguiente]').forEach((raiz) => {
    const semanaVista = Number(raiz.dataset['proySiguiente']);
    const continuar = raiz.querySelector<HTMLAnchorElement>('[data-action="continuar-mision"]');
    const enEstaSemana = (semana: number) => (semana === semanaVista ? '' : rutas.roadmap({ semana }));
    let titulo = '';
    let paso = '';
    let destino = rutas.roadmap({ semana: plan.semanaActual });
    let minutos = '';
    let premio = '';
    let semana = plan.semanaActual as number;
    if (accion.tipo === 'paso') {
      titulo = accion.mision.titulo;
      paso = `Paso ${accion.indice} de ${accion.total}: ${accion.paso.texto}`;
      destino = `${enEstaSemana(accion.mision.semana)}#${accion.paso.id}`;
      minutos = duracion(accion.mision.minutos);
      premio = xp(accion.mision.xp);
      semana = accion.mision.semana;
    } else if (accion.tipo === 'recompensa') {
      titulo = accion.mision.titulo;
      paso = 'La desbloqueaste al vencer al jefe. Empieza con lo que anotaste de la reunión.';
      destino = `${enEstaSemana(accion.mision.semana)}#${accion.mision.id}`;
      minutos = duracion(accion.mision.minutos);
      premio = xp(accion.mision.xp);
      semana = accion.mision.semana;
    } else if (accion.tipo === 'jefe') {
      titulo = `Jefe: ${accion.jefe.nombre}`;
      paso = `Golpe pendiente: ${accion.golpe.titulo}.`;
      destino = rutas.jefe(accion.jefe.semana);
      minutos = `${accion.golpe.dano} de vida`;
      premio = '';
      semana = accion.jefe.semana;
    } else {
      titulo = 'Completaste todo lo de esta semana';
      paso = 'La semana siguiente se abre en su primer día.';
      destino = rutas.roadmap({ semana: plan.semanaActual, vista: 'historial' });
    }
    poner(raiz, 'siguiente-titulo', titulo);
    poner(raiz, 'paso-actual', paso);
    poner(raiz, 'siguiente-minutos', minutos);
    poner(raiz, 'siguiente-xp', premio);
    poner(raiz, 'siguiente-semana', `Semana ${semana} de 4`);
    raiz.dataset['tipo'] = accion.tipo;
    if (continuar) continuar.href = destino;
  });
}

export function montarProyeccion() {
  const plan = leerPlan();
  if (!plan) return;
  const vidaAnterior = new Map<string, number>();

  suscribirEstado((estado) => {
    for (const jefe of plan.jefes) {
      const p = proyectarJefe(jefe, estado);
      const dados = p.golpes.filter((g) => g.estado === 'dado').length;
      document.querySelectorAll<HTMLElement>(`[data-proy-jefe="${jefe.id}"]`).forEach((raiz) => {
        if (!raiz.hasAttribute('data-isla')) raiz.dataset['estado'] = p.estado;
        raiz.querySelectorAll<HTMLElement>('[data-seg]').forEach((seg) => {
          const g = p.golpes.find((x) => x.id === seg.dataset['seg']);
          seg.dataset['dado'] = g?.estado === 'dado' ? 'si' : 'no';
        });
        poner(raiz, 'vida', String(p.vida));
        poner(raiz, 'dados', String(dados));
        poner(raiz, 'restantes', String(p.golpes.length - dados));
        raiz.querySelectorAll<HTMLElement>('[data-proy-evidencia]').forEach((n) => {
          const g = p.golpes.find((x) => x.id === n.dataset['proyEvidencia']);
          const nota = n.querySelector<HTMLElement>('[data-proy-nota]');
          n.hidden = !g?.evidencia;
          if (nota) nota.textContent = g?.evidencia ?? '';
        });
        const antes = vidaAnterior.get(jefe.id);
        if (antes !== undefined && p.vida < antes) {
          raiz.querySelectorAll<HTMLElement>('[data-proy-impacto]').forEach((n) => {
            n.dataset['impacto'] = 'no';
            void n.offsetWidth;
            n.dataset['impacto'] = p.estado === 'vencido' ? 'final' : 'si';
            window.setTimeout(() => { n.dataset['impacto'] = 'no'; }, 700);
          });
        }
      });
      vidaAnterior.set(jefe.id, p.vida);
      document.querySelectorAll<HTMLElement>(`[data-desbloqueo="${jefe.id}"]`).forEach((n) => {
        n.dataset['bloqueada'] = p.estado === 'vencido' ? 'no' : 'si';
      });
    }

    const t = totales(plan, estado);
    poner(document, 'misiones-hechas', miles(t.misionesHechas));
    poner(document, 'xp-plan', xp(t.xpTotal));
    poner(document, 'pasos-hechos', miles(estado.pasosHechos.length));
    const jefeSemana = plan.jefes.find((j) => j.semana === plan.semanaActual);
    const golpesSemana = jefeSemana ? proyectarJefe(jefeSemana, estado).golpes.filter((g) => g.estado === 'dado').length : 0;
    poner(document, 'golpes-semana', miles(golpesSemana));

    document.querySelectorAll<HTMLElement>('[data-proy-notas-reunion]').forEach((n) => {
      const notas = estado.notasReunion;
      n.hidden = !notas;
      if (notas) {
        poner(n, 'problema', notas.problema);
        poner(n, 'acuerdo', notas.acuerdo);
      }
    });

    pintarSiguiente(plan, estado);
    requestAnimationFrame(pintarPresupuesto);
  });

  document.addEventListener('change', (e) => {
    if ((e.target as HTMLElement | null)?.matches?.('input[data-action="paso"]')) requestAnimationFrame(pintarPresupuesto);
  });
}
