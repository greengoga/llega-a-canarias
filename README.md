# ¿Llega a Canarias?

Calculadora gratuita de lo que cuesta que una compra online llegue a Canarias (IGIC, AIEM, arancel UE de 3 €, tasa de gestión de 2 €, tasa de aduana del transportista y trámite) y lista de tiendas que envían o no a Canarias, con fuente y fecha.

**Web:** https://greengoga.github.io/llega-a-canarias/

Sin cookies, sin publicidad, sin enlaces de afiliado. Información orientativa: no es asesoramiento fiscal.

## How it works (EN)
- `src/calc.js`: pure calculation engine (browser + Node), rules verified against official sources on 2026-12-14
- `src/tiendas.json`: shop data with sources (single source of truth)
- `build.py`: generates the static site into `dist/` (standard library only)
- `tests/calc.test.js`: 17 rule tests (`node tests/calc.test.js`)
- `.github/workflows/deploy.yml`: runs the tests on every push; deploys to GitHub Pages only if they pass

## Correcciones
¿Una tienda ha cambiado su política o hay un error? Abre una [incidencia](https://github.com/greengoga/llega-a-canarias/issues).
