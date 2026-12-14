# OS Agéntico: propuesta de rediseño

[![Verificación](https://github.com/AlejandroAP9/os-agentico-propuesta/actions/workflows/ci.yml/badge.svg)](https://github.com/AlejandroAP9/os-agentico-propuesta/actions/workflows/ci.yml)

Propuesta para los Juegos Imperiales (Imperio Agéntico, diciembre de 2026): rediseño del OS Agéntico con los cinco entregables del concurso y una demo que funciona.

- **Propuesta:** https://os-agentico-propuesta-weld.vercel.app
- **Demo:** https://os-agentico-propuesta-weld.vercel.app/demo/hoy/
- **Código:** [`prototipo/`](prototipo/). Empieza por [prototipo/README.md](prototipo/README.md).

Hoy te saluda por tu nombre, con «Hola, Camila» en la cuenta de muestra. En la cabecera de todas las pantallas de la demo, el botón con la llama y los días de racha abre el detalle de los últimos siete días y lo que falta para el próximo nivel. El anillo del avatar muestra tu avance de nivel.

La barra del celular muestra Hoy, Roadmap, Wrapped, Buscar y Menú. Wrapped 2026 tiene un botón dorado al centro en el celular y un acceso dorado junto a la fecha en escritorio. Comunidad (Resumen, Ranking, Radar y Sesiones) está en Menú en el celular y en el menú lateral en escritorio.

| Entregable | Dónde |
|---|---|
| 1. Mapa de secciones y cómo se pasa de una a otra | [/mapa/](https://os-agentico-propuesta-weld.vercel.app/mapa/) |
| 2. Navegación en compu y celu (menú, sesiones en vivo, perfil) | [/navegacion/](https://os-agentico-propuesta-weld.vercel.app/navegacion/) |
| 3. Pantallas de entrada (primera vez e inicio de sesión) | [/entrada/](https://os-agentico-propuesta-weld.vercel.app/entrada/) |
| 4. Buscar con BenjaBot, Roadmap y Hoy, en compu y celu | [/pantallas/](https://os-agentico-propuesta-weld.vercel.app/pantallas/) |
| 5. Qué problemas del informe se resolvieron (57 casos, 38 del informe, P01 a P38, y 19 propios, N01 a N19) | [/que-resolvi/](https://os-agentico-propuesta-weld.vercel.app/que-resolvi/) |

Además: [antes y después](https://os-agentico-propuesta-weld.vercel.app/antes-y-despues/) de quince pantallas, [cómo evaluar](https://os-agentico-propuesta-weld.vercel.app/evaluar/) y la [ficha técnica](https://os-agentico-propuesta-weld.vercel.app/ficha-tecnica/).

## Verificación

```bash
cd prototipo
npm ci
npm run verify        # tipos, pruebas de contrato y compilación
npx playwright install chromium webkit   # una vez, los navegadores de prueba
npm run test:e2e      # recorridos, fallos, teclado y accesibilidad en Chromium y WebKit
```

[.github/workflows/ci.yml](.github/workflows/ci.yml) corre lo mismo en cada push.

## Documentos técnicos
- [Arquitectura y decisiones](prototipo/docs/arquitectura.md)
- [Cómo llevarlo al OS real](prototipo/docs/integracion-os-real.md)
- [Qué se verifica y cómo](prototipo/docs/verificacion.md)
- [Contrato de las islas](prototipo/docs/islas.md) y [de los componentes](prototipo/docs/ui.md)
- [Derechos y licencias](LICENSE.md)

Los títulos usan Outfit Variable en pesos 250 y 300, con acentos dorados en redonda. La interfaz usa Manrope Variable. [Sistema de diseño](https://os-agentico-propuesta-weld.vercel.app/sistema/).
