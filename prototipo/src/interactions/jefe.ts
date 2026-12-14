/** [data-isla="jefe"][data-jefe="j-2"], barras, golpes y diálogo de evidencia. Ver docs/islas.md. */
import { plan } from '../data/roadmap';
import type { DatosOS } from '../domain/datos';
import { IDS } from '../domain/manifiesto';
import { montarDialogo } from './dialogo';
import { darGolpe, evidenciaValida, identidadActual, MIN_NOTA, MIN_RESPUESTA, progresoJefe, suscribirEstado } from './estado-demo';
import { accion, region, texto } from './regiones';

const etiquetas = { disponible: 'Disponible', herido: 'Herido', vencido: 'Vencido', bloqueado: 'Bloqueado' };

export function montarJefe(raiz: HTMLElement, _datos: DatosOS) {
  const jefe = plan.jefes.find((j) => j.id === IDS.jefe && j.id === raiz.dataset['jefe']);
  const dialogo = region<HTMLDialogElement>(raiz, 'evidencia');
  const nota = accion<HTMLTextAreaElement>(raiz, 'nota');
  const form = accion<HTMLFormElement>(raiz, 'confirmar-golpe');
  if (!jefe || !dialogo || !nota || !form) return;
  const grupoNota = region<HTMLFieldSetElement>(form, 'nota-golpe');
  const grupoFinal = region<HTMLFieldSetElement>(form, 'notas-reunion');
  const problema = accion<HTMLTextAreaElement>(form, 'problema');
  const acuerdo = accion<HTMLTextAreaElement>(form, 'acuerdo');
  const campos = [nota, problema, acuerdo];
  const mostrar = (grupo: HTMLFieldSetElement | null, visible: boolean) => {
    if (!grupo) return;
    grupo.hidden = !visible;
    grupo.disabled = !visible;
  };
  const { abrir, cerrar } = montarDialogo(dialogo);
  const vida = region(raiz, 'vida');
  const nivel = region<HTMLProgressElement>(raiz, 'nivel-vida');
  const recompensas = region(raiz, 'recompensas');
  const botones = Array.from(raiz.querySelectorAll<HTMLButtonElement>('[data-action="golpear"]'));
  const movimiento = matchMedia('(prefers-reduced-motion: reduce)');
  const actualizarMovimiento = () => { raiz.dataset['movimiento'] = movimiento.matches ? 'reducido' : 'normal'; };
  movimiento.addEventListener('change', actualizarMovimiento);
  actualizarMovimiento();
  let golpeId: string | undefined;
  let miembro = identidadActual();
  let progreso = progresoJefe(jefe);

  suscribirEstado((estado) => {
    if (miembro !== estado.miembroId) {
      if (dialogo.open) cerrar();
      golpeId = undefined;
      miembro = estado.miembroId;
    }
    progreso = progresoJefe(jefe, estado);
    raiz.dataset['estado'] = progreso.estado;
    vida?.setAttribute('aria-valuemin', '0');
    vida?.setAttribute('aria-valuemax', String(progreso.vidaMax));
    vida?.setAttribute('aria-valuenow', String(progreso.vida));
    vida?.setAttribute('aria-valuetext', `${progreso.vida} de ${progreso.vidaMax} de vida`);
    if (nivel) {
      nivel.max = progreso.vidaMax;
      nivel.value = progreso.vida;
    }
    texto(raiz, 'estado', etiquetas[progreso.estado]);
    const faltanPrevios = progreso.golpes.some((g) => !g.final && g.estado !== 'dado');
    for (const boton of botones) {
      const golpe = progreso.golpes.find((g) => g.id === boton.dataset['golpe']);
      if (!golpe) continue;
      boton.setAttribute('aria-pressed', String(golpe.estado === 'dado'));
      boton.disabled = progreso.estado === 'bloqueado' || (golpe.final && faltanPrevios);
      boton.setAttribute('aria-disabled', String(golpe.estado === 'dado' || boton.disabled));
    }
    if (recompensas) recompensas.hidden = progreso.recompensas.length === 0;
  });

  for (const boton of botones) boton.addEventListener('click', () => {
    const golpe = progreso.golpes.find((g) => g.id === boton.dataset['golpe']);
    if (!golpe || boton.getAttribute('aria-disabled') === 'true') return;
    if (golpe.final && (!grupoNota || !grupoFinal || !problema || !acuerdo)) {
      texto(raiz, 'aviso', 'Faltan los campos de la reunión.');
      return;
    }
    golpeId = golpe.id;
    form.reset();
    for (const campo of campos) campo?.setCustomValidity('');
    mostrar(grupoNota, !golpe.final);
    mostrar(grupoFinal, golpe.final);
    texto(dialogo, 'prueba', golpe.prueba);
    abrir(boton);
    (golpe.final ? problema : nota)?.focus();
  });
  for (const campo of campos) campo?.addEventListener('input', () => campo.setCustomValidity(''));
  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const golpe = progreso.golpes.find(({ id }) => id === golpeId);
    if (!golpe) return;
    const activos = golpe.final ? [problema, acuerdo] : [nota];
    const minimo = golpe.final ? MIN_RESPUESTA : MIN_NOTA;
    for (const campo of activos) {
      if (!campo) return;
      if (!evidenciaValida(campo.value, minimo)) {
        campo.setCustomValidity(`Escribe entre ${minimo} y 280 caracteres.`);
        campo.reportValidity();
        return;
      }
    }
    const evidencia = golpe.final && problema && acuerdo
      ? { problema: problema.value, acuerdo: acuerdo.value }
      : nota.value;
    cerrar();
    const aplicado = await darGolpe(jefe, golpe.id, evidencia);
    const vencido = aplicado && progreso.estado === 'vencido';
    texto(raiz, 'aviso', aplicado
      ? vencido ? 'Venciste al jefe. Tus recompensas ya están abiertas.' : 'Golpe registrado.'
      : 'Este golpe ya está registrado o todavía está bloqueado.');
    if (vencido) {
      // La victoria se ve: el foco y la vista van a las recompensas, que suben junto al estado «Vencido».
      const recompensas = raiz.querySelector<HTMLElement>('[data-region="titulo-recompensas"]');
      const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
      requestAnimationFrame(() => {
        // Sólo se desplaza si las recompensas no quedaron enteras a la vista (en el celular, sobre la barra inferior).
        const lista = raiz.querySelector('[data-region="recompensas"]')?.getBoundingClientRect();
        const libre = innerHeight - (matchMedia('(max-width: 899px)').matches ? 96 : 0);
        if (!lista || lista.top < 0 || lista.bottom > libre) {
          raiz.scrollIntoView({ block: 'start', behavior: quieto ? 'auto' : 'smooth' });
        }
        recompensas?.focus({ preventScroll: true });
      });
    }
  });
  raiz.dataset['montado'] = 'true';
}
