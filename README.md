<p align="center">
  <a href="https://os-agentico-propuesta-weld.vercel.app">
    <img src=".github/assets/hero.webp" width="100%" alt="OS Agéntico. Abres el OS con diez minutos libres y ya sabes qué hacer: la sesión en vivo, el paso que dejaste a medias y lo que BenjaBot te encontró. Al lado, dos celulares con Wrapped 2026 y la pantalla Hoy.">
  </a>
</p>

<p align="center">
  <a href="https://os-agentico-propuesta-weld.vercel.app"><b>Ver la propuesta</b></a>
  &emsp;✦&emsp;
  <a href="https://os-agentico-propuesta-weld.vercel.app/demo/hoy/"><b>Abrir la demo</b></a>
  &emsp;✦&emsp;
  <a href="https://os-agentico-propuesta-weld.vercel.app/evaluar/"><b>Cómo evaluarla</b></a>
</p>

<p align="center">
  <a href="https://github.com/AlejandroAP9/os-agentico-propuesta/actions/workflows/ci.yml"><img src="https://github.com/AlejandroAP9/os-agentico-propuesta/actions/workflows/ci.yml/badge.svg" alt="Verificación"></a>
  <img src="https://img.shields.io/badge/Astro-7.5-ffd36b?style=flat-square&labelColor=070a09" alt="Astro 7.5">
  <img src="https://img.shields.io/badge/Lighthouse-100-14c457?style=flat-square&labelColor=070a09" alt="Lighthouse 100 en celular">
  <img src="https://img.shields.io/badge/PWA-instalable-ffd36b?style=flat-square&labelColor=070a09" alt="App instalable">
</p>

<br>

> *Abres el OS desde el celu con diez minutos libres. Dejaste una misión del Roadmap a medias, hay una sesión en vivo y BenjaBot te encontró una clase ayer. ¿Qué te gustaría ver primero?*
>
> La pregunta de los Juegos Imperiales de Imperio Agéntico, diciembre de 2026.

La respuesta de esta propuesta es **Hoy**: una sola pantalla que te saluda por tu nombre y te pone delante la sesión en vivo con su «Entrar», el paso exacto que te falta («unos 3 min») con su «Continuar», y lo que BenjaBot encontró para tu misión. Nada que buscar, nada que decidir.

<br>

<p align="center">
  <img src=".github/assets/telefonos.webp" width="100%" alt="Cuatro celulares con la demo publicada: Hoy, Wrapped 2026, el jefe «El Muro del Silencio» y Buscar con BenjaBot.">
</p>

<br>

## ✦ Los cinco entregables

| | Entregable | Dónde verlo |
|:-:|---|---|
| **1** | Mapa de secciones y cómo se pasa de una a otra | [/mapa/](https://os-agentico-propuesta-weld.vercel.app/mapa/) |
| **2** | Navegación en compu y celu: menú, sesiones en vivo y perfil | [/navegacion/](https://os-agentico-propuesta-weld.vercel.app/navegacion/) |
| **3** | Las dos entradas: primera vez e inicio de sesión | [/entrada/](https://os-agentico-propuesta-weld.vercel.app/entrada/) |
| **4** | Buscar con BenjaBot, el Roadmap y Hoy, en compu y celu | [/pantallas/](https://os-agentico-propuesta-weld.vercel.app/pantallas/) |
| **5** | Qué problemas del informe se resolvieron, de P01 a P38, más N01 a N19 | [/que-resolvi/](https://os-agentico-propuesta-weld.vercel.app/que-resolvi/) |

Para leer con calma: [antes y después](https://os-agentico-propuesta-weld.vercel.app/antes-y-despues/) de quince pantallas, [por qué así](https://os-agentico-propuesta-weld.vercel.app/por-que-asi/) (nueve principios, cada uno con su prueba), el [sistema de diseño](https://os-agentico-propuesta-weld.vercel.app/sistema/) y la [ficha técnica](https://os-agentico-propuesta-weld.vercel.app/ficha-tecnica/).

<br>

## ✦ Lo que la distingue

**Cada caso trae su evidencia.** Los 57 casos de usabilidad (38 del informe y 19 que el informe no vio) dicen qué se puede comprobar y dónde: 12 del informe quedan demostrados enteros, 19 en parte y 7 como diseño explicado. Cada caso demostrado cita la prueba automática que lo cumple, por archivo y título, y una prueba falla si alguna cita apunta a algo que no existe.

**El jefe se vence en el mundo real.** «El Muro del Silencio» es tu primera reunión con un cliente. Cuatro golpes, el último bloqueado hasta dar los otros tres, y al vencerlo tus dos respuestas pasan a ser el punto de partida de la misión siguiente, «Redacta tu propuesta».

**Wrapped 2026, a la vista.** Una joya dorada al centro de la barra del celular y un acceso dorado en la cabecera de la compu. Adentro, tu año como cartas coleccionables: tu personaje del Roadmap, tu personalidad imperial con su rareza («La Prospectora», la tiene el 11,4 % del Imperio de muestra) y tus cifras, con un botón para compartirlo.

**Se instala como app.** En el celular aparece el aviso para instalarla; abre en Hoy a pantalla completa, con atajos a Buscar, Roadmap y Wrapped, y sigue funcionando sin conexión con lo que ya viste.

**En la compu, todo cabe.** Las 16 vistas principales entran enteras en una pantalla, desde 1280 × 650 hasta 1920 × 1080.

<br>

<p align="center">
  <img src=".github/assets/cifras.webp" width="100%" alt="57 casos de usabilidad, 232 recorridos en navegador, Lighthouse 100 en celular y 207 KB la ruta más pesada, bajo un tope de 300 KB.">
</p>

<br>

<p align="center">
  <img src=".github/assets/escritorio.webp" width="100%" alt="Wrapped 2026 en la compu, con el menú lateral, la cabecera dorada y la carta de personalidad imperial: La Prospectora, rareza Rara.">
</p>

<br>

## ✦ Cómo está hecha

Astro 7.5 con páginas precompiladas, islas pequeñas de interacción y seis rutas de servidor (`/api/contenidos`, `/api/conversaciones`, `/api/miembros`, `/api/ranking` y dos bajo `/api/yo`). Las páginas leen la base de muestra al compilar y las islas piden lo suyo a través de un puerto de datos; una prueba de contrato comprueba que otra implementación de ese puerto cumple las mismas reglas. Cómo cambiar la base de muestra por la del OS real está escrito [pieza por pieza](prototipo/docs/integracion-os-real.md).

```bash
cd prototipo
npm ci
npm run verify                          # tipos, pruebas, compilación y peso
npx playwright install chromium webkit  # una vez
npm run test:e2e                        # recorridos, fallos, teclado y accesibilidad
```

La [verificación de GitHub](.github/workflows/ci.yml) corre todo esto en cada cambio. Requiere Node 24.

| Para entrar al código | |
|---|---|
| [prototipo/README.md](prototipo/README.md) | Qué es real, qué se simula y cómo correrlo |
| [Arquitectura y decisiones](prototipo/docs/arquitectura.md) | Seis decisiones y sus porqués |
| [Cómo llevarlo al OS real](prototipo/docs/integracion-os-real.md) | Pieza por pieza |
| [Qué se verifica y cómo](prototipo/docs/verificacion.md) | Pruebas, accesibilidad, rendimiento y peso |
| [Contrato de las islas](prototipo/docs/islas.md) y [de los componentes](prototipo/docs/ui.md) | Para quien construya encima |

<br>

<p align="center">
  <img src="prototipo/src/assets/corona.png" width="34" alt="">
</p>

<p align="center">
  <sub>Títulos en Outfit ligera, interfaz en Manrope, cristal líquido sobre noche, esmeralda para actuar y champaña para lo ganado.<br>
  Los miembros de la demo son ficticios. Nombre y corona de Imperio Agéntico. <a href="LICENSE.md">Derechos y licencias</a>.</sub>
</p>
