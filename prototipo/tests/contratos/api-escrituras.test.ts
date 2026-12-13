import { expect, it } from 'vitest';
import { IDS } from '../../src/domain/manifiesto';
import { POST } from '../../src/pages/api/conversaciones/[id]/turnos';
import { PUT } from '../../src/pages/api/yo/guardados/[id]';

const rutas = [
  { metodo: 'POST', ejecutar: POST, id: 'nueva', tipoInvalido: '{"pregunta":false}', cuerpoGrande: 'x'.repeat(16_385) },
  { metodo: 'PUT', ejecutar: PUT, id: IDS.fuenteHallazgo, tipoInvalido: '{"activo":"sí"}', cuerpoGrande: 'x'.repeat(1025) },
] as const;

it.each(rutas)('$metodo exige JSON, limita bytes y valida tipos', async ({ metodo, ejecutar, id, tipoInvalido, cuerpoGrande }) => {
  const url = new URL('https://example.test/');
  const enviar = (body: string, tipo: string) => ejecutar({
    url, params: { id }, request: new Request(url, { method: metodo, body, headers: { 'Content-Type': tipo } }),
  });
  for (const [cuerpo, tipo, estado] of [
    ['{}', 'text/plain', 415],
    [cuerpoGrande, 'application/json', 413],
    ['{', 'application/json', 400],
    ['[]', 'application/json', 400],
    [tipoInvalido, 'application/json; charset=utf-8', 400],
  ] as const) {
    const respuesta = await enviar(cuerpo, tipo);
    expect(respuesta.status).toBe(estado);
    expect(await respuesta.json()).toMatchObject({ ok: false, fallo: { mensaje: expect.any(String), reintentable: false } });
  }
});

it('rechaza preguntas demasiado largas e intentos inválidos', async () => {
  const url = new URL('https://example.test/');
  for (const [pregunta, intentoId, estado] of [
    ['a'.repeat(2001), '4ea480be-9fd2-4d2e-ac5b-9d8187c127b8', 413],
    ['¿Qué reviso?', 'invalido', 400],
  ] as const) {
    const request = new Request(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pregunta, intentoId }),
    });
    const respuesta = await POST({ url, params: { id: 'nueva' }, request });
    expect(respuesta.status).toBe(estado);
  }
});

it.each(rutas)('$metodo exige identidad activa cuando la demo indica que se cerró sesión', async ({ metodo, ejecutar, id }) => {
  const url = new URL('https://example.test/');
  const request = new Request(url, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', 'X-Identidad-Demo': 'sin-sesion' },
    body: '{}',
  });
  const respuesta = await ejecutar({ url, params: { id }, request });
  expect(respuesta.status).toBe(403);
  expect(await respuesta.json()).toMatchObject({ ok: false, fallo: { codigo: 'sin_permiso' } });
});
