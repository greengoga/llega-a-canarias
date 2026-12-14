/* ¿Llega a Canarias? — motor de cálculo (sin dependencias).
 * Reglas verificadas el 14-12-2026 con fuentes oficiales; ver ../README.md y research/SOURCES.md.
 * Se usa en el navegador (variables globales) y en Node (module.exports) para los tests.
 */
var LAC_REGLAS = {
  verificado: "2026-12-14",
  umbralValorIntrinseco: 150,      // € por envío, valor de los bienes SIN transporte ni despacho (ATC, modelo H7)
  arancelFijoPorCategoria: 3,      // € por categoría arancelaria, envíos de fuera de la UE ≤150 € (1-7-2026 a 1-7-2028)
  tasaGestionPorCategoria: 2,      // € por categoría arancelaria, compras a distancia de fuera de la UE, cualquier valor (desde 1-11-2026)
  ivaGeneral: 0.21
};

var LAC_CATEGORIAS = [
  { id: "ropa", nombre: "Ropa (prendas de vestir)", igic: 0.03, aiem: 0 },
  { id: "calzado", nombre: "Calzado", igic: 0.03, aiem: 0 },
  { id: "bolsos", nombre: "Bolsos, maletas, mochilas", igic: 0.03, aiem: 0 },
  { id: "gafas", nombre: "Gafas de sol", igic: 0.07, aiem: 0 },
  { id: "bisuteria", nombre: "Bisutería", igic: 0.07, aiem: 0 },
  { id: "joyeria", nombre: "Joyería chapada en metal precioso", igic: 0.15, aiem: 0 },
  { id: "relojes", nombre: "Relojes (pulsera, inteligentes, deportivos)", igic: 0.07, aiem: 0 },
  { id: "relojes_lujo", nombre: "Relojes de metal precioso", igic: 0.15, aiem: 0 },
  { id: "informatica", nombre: "Ordenadores, e-readers, almacenamiento", igic: 0.07, aiem: 0 },
  { id: "moviles", nombre: "Teléfonos móviles", igic: 0.07, aiem: 0 },
  { id: "camaras", nombre: "Cámaras, CD/DVD, instrumentos musicales", igic: 0.07, aiem: 0 },
  { id: "perfume", nombre: "Perfumes", igic: 0.15, aiem: 0, excluida: true },
  { id: "colonia", nombre: "Aguas de colonia / de tocador", igic: 0.07, aiem: 0, excluida: true },
  { id: "cosmetica", nombre: "Cosmética, cuidado del cabello, higiene dental, desodorantes", igic: 0.07, aiem: 0 },
  { id: "jabon", nombre: "Jabón y gel de baño", igic: 0.07, aiem: 0.05 },
  { id: "libros", nombre: "Libros", igic: 0, aiem: 0 },
  { id: "tarjetas", nombre: "Tarjetas de felicitación, fotos impresas", igic: 0.07, aiem: 0.15 },
  { id: "cafe", nombre: "Café (normal)", igic: 0, aiem: 0.15 },
  { id: "chocolate", nombre: "Chocolate, embutidos", igic: 0.03, aiem: 0.10 },
  { id: "dieteticos", nombre: "Productos dietéticos y nutricionales", igic: 0.03, aiem: 0.15 },
  { id: "energeticas", nombre: "Bebidas energéticas", igic: 0.15, aiem: 0.05 },
  { id: "chandal", nombre: "Chándals", igic: 0.03, aiem: 0.05 },
  { id: "deporte", nombre: "Artículos deportivos, juguetes, bicis infantiles", igic: 0.07, aiem: 0 },
  { id: "vitaminas", nombre: "Vitaminas, homeopatía", igic: 0.03, aiem: 0 },
  { id: "bicis", nombre: "Bicicletas y e-bikes (≤250 W), scooters de movilidad", igic: 0, aiem: 0 },
  { id: "recambios", nombre: "Recambios de vehículo o bici, carritos de bebé", igic: 0.07, aiem: 0 },
  { id: "textil_hogar", nombre: "Ropa de cama y mesa", igic: 0.03, aiem: 0 },
  { id: "cortinas", nombre: "Cortinas", igic: 0.03, aiem: 0.05 },
  { id: "velas", nombre: "Velas", igic: 0.07, aiem: 0.10 },
  { id: "limpieza", nombre: "Productos de limpieza, detergentes", igic: 0.03, aiem: 0.05 },
  { id: "herramientas", nombre: "Herramientas manuales, tijeras", igic: 0.07, aiem: 0 },
  { id: "mascotas", nombre: "Pienso para mascotas", igic: 0.03, aiem: 0 },
  { id: "alcohol_tabaco", nombre: "Alcohol o tabaco (no calculado)", noSoportado: true }
];

function lacRedondear(x) { return Math.round(x * 100) / 100; }

function lacCalcular(e) {
  var R = LAC_REGLAS, cat = null, i;
  for (i = 0; i < LAC_CATEGORIAS.length; i++) if (LAC_CATEGORIAS[i].id === e.categoria) cat = LAC_CATEGORIAS[i];
  if (!cat) throw new Error("Categoría desconocida: " + e.categoria);
  if (cat.noSoportado) {
    return { soportado: false, avisos: ["El alcohol y el tabaco no tienen exención por importe y llevan impuestos especiales: esta calculadora no los cubre."] };
  }

  var valor = Math.max(0, +e.valor || 0), envio = Math.max(0, +e.envio || 0);
  var nCat = Math.max(1, Math.floor(+e.nCategorias || 1));
  var noUE = e.origen === "no_ue";
  var bajoUmbral = valor <= R.umbralValorIntrinseco;       // el umbral NO incluye el envío
  var exentoIGIC = bajoUmbral && !cat.excluida;

  var arancelFijo = (noUE && bajoUmbral) ? R.arancelFijoPorCategoria * nCat : 0;
  var tasaGestion = noUE ? R.tasaGestionPorCategoria * nCat : 0;
  var arancelPct = (noUE && !bajoUmbral) ? (Math.max(0, +e.arancelPct || 0) / 100) * (valor + envio) : 0;
  var cargosUEyaIncluidos = noUE && !!e.cargosUEIncluidos;

  var base = valor + envio + arancelFijo + arancelPct;      // aproximación de la base imponible
  var aiem = cat.aiem * base;                              // el AIEM se paga a cualquier importe
  var igic = exentoIGIC ? 0 : cat.igic * base;

  var declaracion, requiereDeclaracion;
  if (cat.excluida) {
    declaracion = "Declaración de importación obligatoria: perfumes y colonias no tienen exención por importe.";
    requiereDeclaracion = true;
  } else if (cat.aiem > 0) {
    declaracion = "Declaración de importación (DUA o formulario simplificado): los productos con AIEM no pueden ir en la declaración H7, aunque valgan menos de 150 €.";
    requiereDeclaracion = true;
  } else if (bajoUmbral) {
    declaracion = "Sin DUA: el transportista lo tramita con la declaración simplificada H7.";
    requiereDeclaracion = false;
  } else {
    declaracion = "Declaración de importación (DUA o formulario simplificado para particulares de más de 150 €).";
    requiereDeclaracion = true;
  }

  var gestion = requiereDeclaracion ? Math.max(0, +e.tarifaGestion || 0) : 0;
  var avisos = [];
  if (requiereDeclaracion && !(+e.tarifaGestion > 0)) {
    avisos.push("El transportista cobrará una tasa por tramitar la aduana que no has indicado. Pregúntala antes de comprar: según la prensa local puede llegar a unos 30 €.");
  }
  if (noUE) {
    avisos.push("Compras de fuera de la UE: arancel fijo de 3 € por tipo de producto (envíos de hasta 150 €, hasta el 1-7-2028) y tasa de gestión de 2 € por tipo de producto (desde el 1-11-2026). Las grandes plataformas suelen cobrarlos ya en la cesta.");
    if (!bajoUmbral && !(+e.arancelPct > 0)) avisos.push("Por encima de 150 € el arancel depende del código TARIC del producto: no está incluido.");
  }
  var ivaIndebido = 0;
  if (e.ivaCobrado && e.origen === "peninsula") {
    ivaIndebido = valor - valor / (1 + R.ivaGeneral);
    avisos.push("Los envíos de la Península a Canarias se facturan normalmente sin IVA. Pide a la tienda una factura sin IVA (unos " + lacRedondear(ivaIndebido).toFixed(2).replace(".", ",") + " € si el precio incluía el 21 %).");
  }
  if (e.ivaCobrado && e.origen === "ue") avisos.push("Revisa el IVA cobrado: Canarias está fuera del territorio IVA de la UE.");
  avisos.push("El límite de 150 € se mide sobre el valor de los productos, sin contar el envío.");

  var cargosUE = cargosUEyaIncluidos ? 0 : arancelFijo + tasaGestion;
  var total = valor + envio + cargosUE + arancelPct + aiem + igic + gestion;
  return {
    soportado: true, exentoIGIC: exentoIGIC, requiereDeclaracion: requiereDeclaracion, declaracion: declaracion,
    lineas: {
      productos: lacRedondear(valor), envio: lacRedondear(envio),
      arancelFijo: lacRedondear(arancelFijo), tasaGestion: lacRedondear(tasaGestion), cargosUEyaIncluidos: cargosUEyaIncluidos,
      arancelPct: lacRedondear(arancelPct), aiem: lacRedondear(aiem), igic: lacRedondear(igic), gestion: lacRedondear(gestion)
    },
    tipos: { igic: cat.igic, aiem: cat.aiem },
    total: lacRedondear(total), ivaIndebido: lacRedondear(ivaIndebido), avisos: avisos
  };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { LAC_REGLAS: LAC_REGLAS, LAC_CATEGORIAS: LAC_CATEGORIAS, lacCalcular: lacCalcular };
}
