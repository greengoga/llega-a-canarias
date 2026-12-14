#!/usr/bin/env python3
"""Genera el sitio estático de «¿Llega a Canarias?» en dist/.

Uso:  python3 build.py            (desde la carpeta del proyecto)
Config: variables BASE_URL, REPO_URL y GOATCOUNTER_CODE abajo.
"""
import html
import json
import os
import shutil

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "src")
DIST = os.path.join(HERE, "dist")

BASE_URL = "https://greengoga.github.io/llega-a-canarias/"   # URL pública de GitHub Pages
REPO_URL = "https://github.com/greengoga/llega-a-canarias"
GOATCOUNTER_CODE = "llega-a-canarias"   # p. ej. "llega-a-canarias" cuando exista la cuenta; vacío = sin analítica

DATA = json.load(open(os.path.join(SRC, "tiendas.json"), encoding="utf-8"))
FECHA = DATA["consultado"]
FECHA_ES = "-".join(reversed(FECHA.split("-")))
E = html.escape

ESTADOS = {
    "si": ("Sí envía", "si"),
    "no": ("No envía", "no"),
    "depende": ("Depende", "depende"),
    "web_canaria": ("Web propia para Canarias", "canaria"),
}

FUENTES_OFICIALES = [
    ("Agencia Tributaria Canaria – tipos de IGIC y AIEM de las importaciones más frecuentes",
     "https://www3.gobiernodecanarias.org/tributos/atc/es/tipos-impositivos-aplicables-a-la-importaci%C3%B3n-de-mercanc%C3%ADas-frecuentes"),
    ("Agencia Tributaria Canaria – modelo H7 (envíos de escaso valor)", "https://www3.gobiernodecanarias.org/tributos/atc/w/modelo-h7"),
    ("Agencia Tributaria Canaria – formulario simplificado para más de 150 €",
     "https://www3.gobiernodecanarias.org/tributos/atc/w/formulario-simplificado-de-importacion-para-particulares-150-"),
    ("OMIC Las Palmas de Gran Canaria – impuestos en compras online",
     "https://www.laspalmasgc.es/export/sites/laspalmasgc/.galleries/documentos-omic/Impuestos-compras-online_con-sello.pdf"),
    ("AEAT – novedades del comercio electrónico desde el 1 de julio de 2026",
     "https://sede.agenciatributaria.gob.es/Sede/eu_es/aduanas/novedades/2026/abril/30/novedades-comercio-electronico-1-julio.html"),
    ("Ministerio de Consumo – nuevo arancel a paquetes pequeños",
     "https://portal-cec.consumo.gob.es/sites/default/files/documentos/NI_Nuevo_Arancel_Paquetes_Peque%C3%B1os_12_08_2026.pdf"),
    ("Garrigues – tasa de gestión de 2 € (Reglamento Delegado (UE) 2026/2152)",
     "https://www.garrigues.com/es_ES/noticia/union-europea-1-noviembre-2026-comienza-aplicacion-tasa-gestion-comercio-electronico"),
    ("AEAT – devolución del IVA a viajeros residentes en Canarias",
     "https://sede.agenciatributaria.gob.es/Sede/eu_es/viajeros-trabajadores-desplazados-fronterizos/devoluciones-iva-compras-viajeros/residentes-islas-canarias-ceuta-melilla.html"),
]


def analytics_tag():
    if not GOATCOUNTER_CODE:
        return ""
    return ('<script data-goatcounter="https://%s.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>'
            % E(GOATCOUNTER_CODE))


def page(title, description, body, depth, path, extra_head=""):
    up = "../" * depth
    canonical = BASE_URL + path
    return f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(description)}">
<link rel="canonical" href="{E(canonical)}">
<link rel="stylesheet" href="{up}assets/style.css">
{extra_head}{analytics_tag()}
</head>
<body>
<header class="top"><div class="wrap">
  <a class="brand" href="{up}">¿Llega a Canarias?</a>
  <nav><a href="{up}">Calculadora</a><a href="{up}tiendas/">Tiendas</a><a href="{up}normas/">Normas 2026</a></nav>
</div></header>
<main class="wrap">
{body}
</main>
<footer class="wrap foot">
  <p>Proyecto gratuito y sin publicidad. Información orientativa, no es asesoramiento fiscal. Reglas comprobadas con fuentes oficiales el {FECHA_ES}.
  <a href="{up}normas/">Fuentes</a> · <a href="{up}aviso-legal/">Aviso legal</a> · <a href="{REPO_URL}/issues/new?title=Correcci%C3%B3n" rel="noopener">Avisar de un error</a></p>
</footer>
<script src="{up}assets/app.js"></script>
</body>
</html>
"""


def badge(estado):
    label, cls = ESTADOS[estado]
    return f'<span class="tag {cls}">{E(label)}</span>'


def fuentes_html(fuentes):
    items = "".join(f'<li><a href="{E(f["url"])}" rel="noopener" target="_blank">{E(f["titulo"])}</a></li>' for f in fuentes)
    return f'<ul class="src">{items}</ul><p class="hint">Fuentes consultadas el {FECHA_ES}.</p>'


def build_index():
    body = f"""
<h1>¿Cuánto me cuesta que llegue a Canarias?</h1>
<p class="lead">Calcula el IGIC, el AIEM, los cargos europeos de 3 € y 2 € y el papeleo de tu compra online antes de pagar. Gratis, sin registro y con las reglas oficiales de 2026.</p>
<div class="grid">
<section class="card">
  <h2>Tu compra</h2>
  <label for="origen">¿Desde dónde se envía?</label>
  <select id="origen">
    <option value="peninsula">Península o Baleares</option>
    <option value="ue">Otro país de la UE</option>
    <option value="no_ue">Fuera de la UE (China, EE. UU., Reino Unido…)</option>
  </select>
  <div class="row">
    <div><label for="valor">Valor de los productos (€) <span class="hint">sin envío</span></label>
      <input id="valor" type="number" min="0" step="0.01" value="120" inputmode="decimal"></div>
    <div><label for="envio">Gastos de envío (€)</label>
      <input id="envio" type="number" min="0" step="0.01" value="9.95" inputmode="decimal"></div>
  </div>
  <label for="categoria">Tipo de producto</label>
  <select id="categoria"></select>
  <div class="row">
    <div><label for="ncat">Tipos de producto distintos en el paquete</label>
      <input id="ncat" type="number" min="1" step="1" value="1" inputmode="numeric"></div>
    <div><label for="gestion">Tasa de aduana del transportista (€) <span class="hint">pregúntala</span></label>
      <input id="gestion" type="number" min="0" step="0.01" value="0" inputmode="decimal"></div>
  </div>
  <div id="bloque_no_ue">
    <label for="arancel">Arancel % (fuera de la UE y más de 150 €) <span class="hint">opcional</span></label>
    <input id="arancel" type="number" min="0" step="0.1" value="0" inputmode="decimal">
    <div class="check"><input id="incluidos" type="checkbox"><label for="incluidos">La tienda ya me cobra los cargos europeos (3 € + 2 €) en la cesta</label></div>
  </div>
  <div class="check"><input id="iva" type="checkbox"><label for="iva">La tienda me ha cobrado IVA (21 %)</label></div>
</section>
<section class="card" aria-live="polite">
  <h2>Resultado</h2>
  <div id="resultado"></div>
  <button id="compartir" class="btn" type="button">Copiar enlace con este cálculo</button>
  <p id="copiado" class="hint" hidden>Enlace copiado.</p>
</section>
</div>
<section class="card">
  <h2>¿La tienda envía a Canarias?</h2>
  <p>Consulta nuestra <a href="tiendas/">lista de tiendas con fuente y fecha</a>: cuáles envían, cuáles no y cuáles tienen una web propia para Canarias.</p>
</section>
"""
    return page("¿Llega a Canarias? Calculadora de IGIC, AIEM y aduana para compras online",
                "Calcula cuánto pagarás de IGIC, AIEM, arancel de 3 €, tasa de 2 € y gestión aduanera en tus compras online desde Canarias. Reglas oficiales de 2026.",
                body, 0, "", '<meta name="lac-page" content="calculadora">\n')


def build_directory():
    tiendas = sorted(DATA["tiendas"], key=lambda t: t["nombre"].lower())
    rows = "".join(
        f'<li class="shop" data-estado="{t["estado"]}" data-nombre="{E(t["nombre"].lower())}">'
        f'<div><a href="{t["slug"]}/"><b>{E(t["nombre"])}</b></a><span>{E(t["resumen"])}</span></div>{badge(t["estado"])}</li>'
        for t in tiendas)
    reenvio = "".join(f'<li><a href="{E(r["url"])}" rel="noopener" target="_blank" data-ev="reenvio-{E(r["nombre"].lower().replace(" ", "-"))}">{E(r["nombre"])}</a>: {E(r["resumen"])}</li>'
                      for r in DATA["reenvio"])
    body = f"""
<h1>¿Qué tiendas online envían a Canarias?</h1>
<p class="lead">{len(tiendas)} tiendas comprobadas, cada una con su fuente y fecha. Más de la mitad de las tiendas online españolas no envían a Canarias, así que mira antes de llenar la cesta.</p>
<div class="filters">
  <input id="buscar" type="search" placeholder="Buscar tienda…" aria-label="Buscar tienda">
  <div class="chips" role="group" aria-label="Filtrar">
    <button class="chip on" data-f="todas" type="button">Todas</button>
    <button class="chip" data-f="si" type="button">Envían</button>
    <button class="chip" data-f="web_canaria" type="button">Web canaria</button>
    <button class="chip" data-f="depende" type="button">Depende</button>
    <button class="chip" data-f="no" type="button">No envían</button>
  </div>
</div>
<ul id="lista" class="list">{rows}</ul>
<p id="vacio" class="hint" hidden>Sin resultados. <a href="{REPO_URL}/issues/new?title=Nueva%20tienda%3A%20&body=Tienda%3A%0AURL%20de%20su%20pol%C3%ADtica%20de%20env%C3%ADos%3A%0A%C2%BFEnv%C3%ADa%20a%20Canarias%3F%3A" rel="noopener">Propón una tienda</a>.</p>
<section class="card">
  <h2>Si la tienda no envía: servicios de reenvío</h2>
  <ul>{reenvio}</ul>
  <p class="hint">Son servicios de pago de terceros; no tenemos relación con ellos. Compara precios antes de usarlos.</p>
</section>
<p class="hint">¿Falta una tienda o ha cambiado algo? <a href="{REPO_URL}/issues/new?title=Nueva%20tienda%3A%20" rel="noopener">Avísanos</a> (necesitas cuenta de GitHub).</p>
"""
    return page("¿Qué tiendas online envían a Canarias? Lista con fuentes (2026)",
                "Lista de tiendas online que envían o no envían a Canarias, con fuente y fecha: PcComponentes, El Corte Inglés, Zara, MediaMarkt, IKEA, Amazon, Shein, Temu y más.",
                body, 1, "tiendas/", '<meta name="lac-page" content="directorio">\n')


def build_shop(t):
    label, _ = ESTADOS[t["estado"]]
    preguntas = {"si": "Sí.", "no": "No.", "depende": "Depende.", "web_canaria": "Sí, desde su web para Canarias."}
    calc_q = f"../../?origen={t['origen'] if t['origen'] != 'canarias' else 'peninsula'}"
    extra = ""
    if t.get("web_canaria"):
        extra = f'<p><a class="btn" href="{E(t["web_canaria"])}" rel="noopener" target="_blank" data-ev="clic-tienda-{t["slug"]}">Ir a la web de {E(t["nombre"])} para Canarias</a></p>'
    alternativas = ""
    if t["estado"] in ("no", "depende"):
        alternativas = '<p>Si no te lo envían, puedes usar un <a href="../#reenvio">servicio de reenvío</a> o buscar otra tienda en la <a href="../">lista</a>.</p>'
    if t["origen"] == "canarias":
        coste_txt = "Al comprar en su web para Canarias, el pedido se sirve desde las islas y normalmente no hay trámites de aduana. Si comparas con una compra a la Península, calcula aquí lo que pagarías de más."
    else:
        origen_txt = {"peninsula": "la Península", "no_ue": "fuera de la UE", "ue": "otro país de la UE"}[t["origen"]]
        coste_txt = f"Envío desde {origen_txt}. Calcula IGIC, AIEM, cargos europeos y tasas de aduana con tu importe real."
    body = f"""
<p class="crumbs"><a href="../">Tiendas</a> › {E(t["nombre"])}</p>
<h1>¿Envía {E(t["nombre"])} a Canarias?</h1>
<section class="card answer">
  <p class="big">{E(preguntas[t["estado"]])} {badge(t["estado"])}</p>
  <p>{E(t["resumen"])}</p>
  {extra}
  {alternativas}
</section>
<section class="card">
  <h2>¿Cuánto pagarás de más?</h2>
  <p>{coste_txt}</p>
  <p><a class="btn" href="{calc_q}">Abrir la calculadora</a></p>
</section>
<section class="card">
  <h2>Fuentes</h2>
  {fuentes_html(t["fuentes"])}
  <p class="hint">¿Ha cambiado su política? <a href="{REPO_URL}/issues/new?title=Cambio%3A%20{E(t["nombre"])}" rel="noopener">Avísanos</a>.</p>
</section>
"""
    return page(f"¿Envía {t['nombre']} a Canarias? ({label}, {FECHA[:4]})",
                f"{t['nombre']} y los envíos a Canarias: {t['resumen'][:120]}",
                body, 2, f"tiendas/{t['slug']}/", '<meta name="lac-page" content="tienda">\n')


def build_normas():
    fuentes = "".join(f'<li><a href="{E(u)}" rel="noopener" target="_blank">{E(t)}</a></li>' for t, u in FUENTES_OFICIALES)
    body = f"""
<h1>Compras online en Canarias: las normas de 2026</h1>
<p class="lead">Resumen comprobado con fuentes oficiales el {FECHA_ES}. Las normas cambian: revisa la fecha.</p>
<section class="card"><h2>1. Hasta 150 €: sin IGIC y sin DUA (casi siempre)</h2>
<p>Si el valor de los productos del envío no supera 150 €, no se paga IGIC y el transportista lo tramita con la declaración simplificada H7. El límite se mide sobre el <b>valor de los productos</b>, sin contar transporte, impuestos ni gastos de despacho.</p>
<p><b>Excepciones:</b> tabaco, bebidas alcohólicas, perfumes y colonias pagan IGIC y necesitan declaración aunque valgan menos.</p></section>
<section class="card"><h2>2. El AIEM se paga a cualquier importe</h2>
<p>Algunos productos que también se fabrican en Canarias (por ejemplo café, chocolate, jabón, velas, tarjetas impresas o detergentes) pagan AIEM aunque la compra sea pequeña, y no pueden declararse con el H7: hace falta declaración de importación y suele haber tasa del transportista.</p></section>
<section class="card"><h2>3. Más de 150 €: IGIC y declaración</h2>
<p>Se paga IGIC según el producto (0 %, 3 %, 7 % o 15 % en los más frecuentes) y hace falta DUA o el formulario simplificado para particulares. Los transportistas cobran por tramitarlo.</p></section>
<section class="card"><h2>4. Compras de fuera de la UE (Shein, Temu, AliExpress…)</h2>
<ul><li><b>Arancel fijo de 3 €</b> por tipo de producto en envíos de hasta 150 €, desde el 1 de julio de 2026 y hasta el 1 de julio de 2028.</li>
<li><b>Tasa de gestión de 2 €</b> por tipo de producto, desde el 1 de noviembre de 2026, a cualquier importe. Legalmente la paga quien declara la importación, pero puede repercutirse en el precio.</li>
<li>Ambos se aplican también en Canarias.</li></ul></section>
<section class="card"><h2>5. Compras a la Península: sin IVA</h2>
<p>Los envíos de una tienda peninsular a Canarias se facturan normalmente sin IVA, porque en Canarias se paga IGIC. Si te han cobrado IVA, pide la factura sin IVA. Si compras en persona en la Península y te llevas el producto, puedes pedir la devolución del IVA con el sistema DIVA; las compras enviadas a domicilio no cuentan.</p></section>
<section class="card"><h2>Fuentes oficiales y de referencia</h2><ul class="src">{fuentes}</ul></section>
"""
    return page("Compras online en Canarias 2026: IGIC, AIEM, DUA, arancel de 3 € y tasa de 2 €",
                "Las normas de 2026 para compras online en Canarias explicadas con fuentes oficiales: límite de 150 €, AIEM, DUA, arancel de 3 €, tasa de gestión de 2 € e IVA.",
                body, 1, "normas/")


def build_legal():
    body = f"""
<h1>Aviso legal y privacidad</h1>
<section class="card">
<p><b>Qué es:</b> un proyecto personal, gratuito y sin ánimo de lucro, alojado en GitHub Pages y publicado desde la cuenta de GitHub <a href="https://github.com/greengoga" rel="noopener">greengoga</a>. No vende nada y no contiene enlaces de afiliado.</p>
<p><b>Información orientativa:</b> los cálculos son aproximados y no sustituyen el asesoramiento de un profesional ni la información oficial de la Agencia Tributaria Canaria o de la AEAT. Las políticas de envío de las tiendas pueden cambiar sin aviso; cada ficha indica su fuente y la fecha de consulta.</p>
<p><b>Privacidad:</b> no usamos cookies ni pedimos datos personales. Los cálculos se hacen en tu navegador. {"Usamos GoatCounter, una analítica sin cookies, para contar visitas de forma agregada." if GOATCOUNTER_CODE else "Ahora mismo no hay analítica activa."}</p>
<p><b>Contacto y correcciones:</b> <a href="{REPO_URL}/issues" rel="noopener">abre una incidencia en GitHub</a>.</p>
<p><b>Marcas:</b> los nombres de tiendas se citan solo para informar sobre sus envíos; no hay relación con ellas.</p>
</section>
"""
    return page("Aviso legal y privacidad – ¿Llega a Canarias?", "Aviso legal y política de privacidad de ¿Llega a Canarias?: quién lo hace, qué datos se recogen y fuentes.", body, 1, "aviso-legal/")


def write(rel, content):
    path = os.path.join(DIST, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)


def main():
    if os.path.isdir(DIST):
        shutil.rmtree(DIST)
    os.makedirs(os.path.join(DIST, "assets"))
    shutil.copy(os.path.join(SRC, "calc.js"), os.path.join(DIST, "assets", "calc.js"))
    shutil.copy(os.path.join(SRC, "app.js"), os.path.join(DIST, "assets", "app.js"))
    shutil.copy(os.path.join(SRC, "style.css"), os.path.join(DIST, "assets", "style.css"))
    write("index.html", build_index().replace('<script src="assets/app.js"></script>',
                                              '<script src="assets/calc.js"></script>\n<script src="assets/app.js"></script>'))
    write("tiendas/index.html", build_directory().replace('id="lista"', 'id="lista"').replace(
        '<section class="card">\n  <h2>Si la tienda', '<section class="card" id="reenvio">\n  <h2>Si la tienda'))
    for t in DATA["tiendas"]:
        write(f"tiendas/{t['slug']}/index.html", build_shop(t))
    write("normas/index.html", build_normas())
    write("aviso-legal/index.html", build_legal())
    write("404.html", page("Página no encontrada", "Página no encontrada.",
                           '<h1>Página no encontrada</h1><p><a href="/llega-a-canarias/">Volver a la calculadora</a></p>', 0, "404.html"))
    write("robots.txt", f"User-agent: *\nAllow: /\nSitemap: {BASE_URL}sitemap.xml\n")
    urls = ["", "tiendas/", "normas/", "aviso-legal/"] + [f"tiendas/{t['slug']}/" for t in DATA["tiendas"]]
    sm = "".join(f"<url><loc>{BASE_URL}{u}</loc><lastmod>{FECHA}</lastmod></url>" for u in urls)
    write("sitemap.xml", f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{sm}</urlset>\n')
    n = sum(len(fs) for _, _, fs in os.walk(DIST))
    print(f"dist: {n} ficheros, {len(DATA['tiendas'])} fichas de tienda")


if __name__ == "__main__":
    main()
