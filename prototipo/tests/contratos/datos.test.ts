import { describe, expect, it } from 'vitest';
import {
  beneficios, conversacion, conversaciones, fuente, fuentes, hallazgo, miembro, miembros, notas,
  otraIdentidad, plan, ranking, resumen, resumenes, sesion, sesiones, yo,
} from '../../src/data/catalogo';
import { AHORA_DEMO, IDS, rutas } from '../../src/domain/manifiesto';

const normalizar = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

describe('catálogo ficticio', () => {
  it('mantiene 500 fichas navegables, niveles completos y nombres largos', () => {
    expect(miembros).toHaveLength(500);
    expect(new Set(miembros.map(({ id }) => id)).size).toBe(500);
    expect(new Set(miembros.map(({ usuario }) => usuario)).size).toBe(500);
    expect(new Set(miembros.map(({ nivel }) => nivel)).size).toBe(9);
    expect(miembros.filter(({ nombre }) => nombre.length > 55 && nombre.split(' ').length >= 8).length)
      .toBeGreaterThan(3);

    for (const ficha of miembros) {
      expect(miembro(ficha.id)).toBe(ficha);
      expect(ficha).toMatchObject({ ciudad: expect.any(String), rol: expect.any(String) });
      expect(ficha.ofrece.length).toBeGreaterThan(0);
      expect(ficha.busca.length).toBeGreaterThan(0);
      expect(ficha.puntos).toBeGreaterThanOrEqual(0);
    }
    expect(miembro(IDS.yo)).toBe(yo);
    expect(miembro(IDS.otraIdentidad)).toBe(otraIdentidad);
    expect(miembro(IDS.miembroDestacado)).toBe(miembros[0]);
    expect(miembro('no-existe')).toBeUndefined();
  });

  it('mantiene fuentes legibles con autores, fechas y citas válidas', () => {
    expect(fuentes).toHaveLength(40);
    expect(new Set(fuentes.map(({ id }) => id)).size).toBe(fuentes.length);
    expect(new Set(fuentes.map(({ tipo }) => tipo))).toEqual(new Set(['post', 'comentario', 'clase', 'video']));
    expect(fuentes.some(({ titulo }) => titulo.length > 115)).toBe(true);
    for (const ficha of fuentes) {
      expect(miembro(ficha.autorId)).toBeDefined();
      expect(ficha.cuerpo.length).toBeGreaterThanOrEqual(3);
      expect(ficha.cuerpo.length).toBeLessThanOrEqual(6);
      expect(ficha.extracto).not.toMatch(/[*#_`\[\]<>]|\b(?:m|p|c|cl|v)-\d+\b|\n/);
    }

    expect(hallazgo).toMatchObject({ conversacionId: IDS.conversacion, fuenteId: IDS.fuenteHallazgo });
    expect(fuente(hallazgo.fuenteId)?.tipo).toBe('video');
    const hilo = conversacion(IDS.conversacion)!;
    expect(hilo.turnos.map(({ rol }) => rol)).toEqual(['persona', 'benjabot']);
    expect(hilo.turnos[1]?.fuentes).toHaveLength(3);
    expect(hilo.turnos[1]?.fuentes).toContainEqual(expect.objectContaining({ id: hallazgo.fuenteId }));
    expect(hallazgo.fecha).toBe(hilo.actualizada);
    for (const { turnos } of conversaciones) {
      for (const turno of turnos) {
        for (const cita of turno.fuentes) {
          const citada = fuente(cita.id)!;
          expect(Date.parse(citada.fecha)).toBeLessThanOrEqual(Date.parse(turno.fecha));
        }
      }
    }
  });

  it('sitúa la sesión en vivo y la próxima en el reloj de la demo', () => {
    const ahora = Date.parse(AHORA_DEMO);
    expect(sesiones.filter(({ inicio, fin }) => Date.parse(inicio) <= ahora && ahora < Date.parse(fin)))
      .toEqual([sesion(IDS.sesionEnVivo)]);
    const viva = sesion(IDS.sesionEnVivo)!;
    expect([viva.inicio, viva.fin]).toEqual(['2026-12-14T19:00:00-03:00', '2026-12-14T20:00:00-03:00']);
    expect(sesiones.filter(({ inicio }) => Date.parse(inicio) > ahora)
      .sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio))[0]).toBe(sesion(IDS.sesionProxima));
    expect(sesiones.find(({ fin, grabacion }) => Date.parse(fin) < ahora && grabacion)?.grabacion)
      .toBe(rutas.fuente(IDS.fuenteHallazgo));
  });

  it('permite retomar la misión y completar el golpe final', () => {
    expect(plan.id).toBe(IDS.plan);
    expect(plan.semanaActual).toBe(2);
    expect(plan.misiones.filter(({ semana }) => semana === 1).every(({ estado }) => estado === 'hecha')).toBe(true);
    const mision = plan.misiones.find(({ id }) => id === IDS.misionEnCurso)!;
    expect(mision.estado).toBe('en_curso');
    expect(mision.pasos.map(({ hecho }) => hecho)).toEqual([true, true, true, false]);
    for (const mision of plan.misiones) {
      expect(fuente(mision.fuenteSugerida!)?.titulo).toBeDefined();
      for (const { minutos } of mision.pasos) {
        expect(minutos).toBeGreaterThanOrEqual(2);
        expect(minutos).toBeLessThanOrEqual(10);
      }
      expect(mision.pasos.reduce((total, paso) => total + (paso.minutos ?? 0), 0)).toBe(mision.minutos);
    }

    const jefe = plan.jefes.find(({ id }) => id === IDS.jefe)!;
    expect(jefe).toMatchObject({ semana: 2, nombre: 'Primera reunión con un cliente', estado: 'herido' });
    expect(jefe.golpes.map(({ titulo, final }) => [titulo, final])).toEqual([
      ['Prospectos o recomendación', false], ['Cinco mensajes enviados', false], ['Cita acordada', false], ['Reunión hecha', true],
    ]);
    expect(jefe.golpes.map(({ estado }) => estado)).toEqual(['dado', 'dado', 'pendiente', 'pendiente']);
    expect(jefe.golpes[0]?.prueba).toMatch(/20 prospectos.*una recomendación te presentó a alguien/);
    expect(jefe.golpes[3]?.prueba).toMatch(/dos preguntas sobre la reunión/);
    expect(jefe.golpes.reduce((suma, { dano }) => suma + dano, 0)).toBe(jefe.vidaMax);
    expect(jefe.vidaMax - jefe.golpes.filter(({ estado }) => estado === 'dado').reduce((suma, { dano }) => suma + dano, 0))
      .toBe(jefe.vida);
    for (const golpe of jefe.golpes) {
      expect(fuentes.some(({ titulo }) => normalizar(titulo).includes(normalizar(golpe.consultaBenjaBot)))).toBe(true);
    }

    const siguiente = plan.misiones.find(({ semana, titulo }) => semana === 3 && titulo === 'Redacta tu propuesta')!;
    expect(jefe.recompensas.map(({ tipo, ruta }) => [tipo, ruta])).toEqual([
      ['mision', rutas.roadmap({ semana: 3, vista: 'mision' })],
      ['beneficio', rutas.beneficio(IDS.plantillaPropuesta)],
      ['insignia', rutas.perfil()],
      ['xp', rutas.roadmap({ semana: 2, vista: 'historial' })],
    ]);
    expect(jefe.recompensas.map(({ id }) => id)).toEqual([siguiente.id, IDS.plantillaPropuesta, IDS.insigniaJefe, 'xp-j-2']);
    expect(jefe.recompensas.find(({ tipo }) => tipo === 'xp')?.cantidad).toBe(120);
    expect(beneficios.find(({ id }) => id === IDS.plantillaPropuesta)?.requiere).toBe('jefe-vencido');
    expect(yo.insignias).not.toContain(IDS.insigniaJefe);
  });

  it('atribuye las cifras y los destacados al periodo correcto', () => {
    expect(resumen()).toBe(resumen('2026-W50'));
    expect(resumenes.map(({ semana }) => semana)).toEqual(['2026-W50', '2026-W49', '2026-W48']);
    expect(new Set(resumenes.map(({ miembrosNuevos }) => miembrosNuevos)).size).toBe(3);
    for (const { desde, hasta, destacados, posts } of resumenes) {
      const publicaciones = fuentes.filter(({ fecha }) => Date.parse(desde) <= Date.parse(fecha) && Date.parse(fecha) <= Date.parse(hasta));
      expect(destacados.every((id) => publicaciones.some((item) => item.id === id))).toBe(true);
      expect(posts).toBe(publicaciones.filter(({ tipo }) => tipo === 'post').length);
    }
  });

  it.each(['7d', '30d', 'historico'] as const)('ordena el ranking de %s y conserva tu fila', (periodo) => {
    const { top, tuFila } = ranking(periodo);
    expect(top).toHaveLength(10);
    expect(top.map(({ puesto }) => puesto)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(top.map(({ puntos }) => puntos)).toEqual(top.map(({ puntos }) => puntos).sort((a, b) => b - a));
    for (const { miembroId, puntos } of [...top, tuFila]) expect(puntos).toBeLessThanOrEqual(miembro(miembroId)!.puntos);
    expect(tuFila.miembroId).toBe(IDS.yo);
    if (periodo === '30d') expect(tuFila).toMatchObject({ puesto: yo.puesto30d, puntos: yo.puntos });
    if (periodo === 'historico') expect(top[0]?.puntos).toBe(miembro(top[0]!.miembroId)?.puntos);
  });

  it('mantiene el catálogo sin rayas largas', () => {
    expect(JSON.stringify({ miembros, yo, otraIdentidad, fuentes, conversaciones, sesiones, plan, notas, beneficios, resumenes, hallazgo }))
      .not.toContain('\u2014');
  });
});
