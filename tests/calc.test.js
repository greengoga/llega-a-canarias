// Ejecutar: node tests/calc.test.js   (desde la carpeta del proyecto)
// Cada test comprueba una regla con su fuente (ver README.md, tabla de reglas).
const assert = require("assert");
const { lacCalcular, LAC_CATEGORIAS } = require("../src/calc.js");

let passed = 0;
function t(name, fn) { fn(); passed++; console.log("ok -", name); }
const base = { origen: "peninsula", valor: 100, envio: 0, categoria: "informatica", nCategorias: 1, tarifaGestion: 0, arancelPct: 0, ivaCobrado: false, cargosUEIncluidos: false };

t("≤150 € desde la Península: sin IGIC, sin DUA (H7)  [ATC H7, OMIC]", () => {
  const r = calcular({});
  assert.strictEqual(r.exentoIGIC, true);
  assert.strictEqual(r.requiereDeclaracion, false);
  assert.match(r.declaracion, /H7/);
  assert.strictEqual(r.total, 100);
});
function calcular(over) { return lacCalcular({ ...base, ...over }); }

t("exactamente 150 € sigue exento (no supera el límite)", () => assert.strictEqual(calcular({ valor: 150 }).exentoIGIC, true));
t("150,01 € ya no está exento", () => assert.strictEqual(calcular({ valor: 150.01 }).exentoIGIC, false));

t("el límite se mide sin el envío  [ATC: sin gastos de transporte]", () => {
  assert.strictEqual(calcular({ valor: 145, envio: 40 }).exentoIGIC, true);
});

t(">150 €: IGIC 7 % sobre productos + envío, declaración y tasa", () => {
  const r = calcular({ valor: 200, envio: 10, tarifaGestion: 15 });
  assert.strictEqual(r.lineas.igic, 14.7);
  assert.strictEqual(r.lineas.gestion, 15);
  assert.strictEqual(r.total, 239.7);
  assert.strictEqual(r.requiereDeclaracion, true);
});

t("perfume: nunca exento, siempre declaración (IGIC 15 %)  [OMIC, ATC tipos]", () => {
  const r = calcular({ categoria: "perfume", valor: 50 });
  assert.strictEqual(r.exentoIGIC, false);
  assert.strictEqual(r.lineas.igic, 7.5);
  assert.strictEqual(r.requiereDeclaracion, true);
});

t("AIEM se paga a cualquier importe  [OMIC]", () => {
  const r = calcular({ categoria: "cafe", valor: 40 });
  assert.strictEqual(r.lineas.aiem, 6);
  assert.strictEqual(r.lineas.igic, 0);
});

t("producto con AIEM no puede ir en H7: requiere declaración aunque sea ≤150 €  [ATC H7]", () => {
  const r = calcular({ categoria: "cafe", valor: 40, tarifaGestion: 10 });
  assert.strictEqual(r.requiereDeclaracion, true);
  assert.strictEqual(r.lineas.gestion, 10);
});

t("fuera de la UE ≤150 €: 3 € + 2 € por tipo de producto  [Reg. 2026/382, Reg. Del. 2026/2152]", () => {
  const r = calcular({ origen: "no_ue", valor: 30, nCategorias: 2, categoria: "ropa" });
  assert.strictEqual(r.lineas.arancelFijo, 6);
  assert.strictEqual(r.lineas.tasaGestion, 4);
  assert.strictEqual(r.lineas.igic, 0);
  assert.strictEqual(r.total, 40);
});

t("fuera de la UE >150 €: sin arancel fijo, pero tasa de 2 € a cualquier importe", () => {
  const r = calcular({ origen: "no_ue", valor: 200, categoria: "ropa", arancelPct: 12 });
  assert.strictEqual(r.lineas.arancelFijo, 0);
  assert.strictEqual(r.lineas.tasaGestion, 2);
  assert.strictEqual(r.lineas.arancelPct, 24);
});

t("si la tienda ya cobra los cargos UE, no se suman otra vez", () => {
  const r = calcular({ origen: "no_ue", valor: 30, nCategorias: 1, categoria: "ropa", cargosUEIncluidos: true });
  assert.strictEqual(r.total, 30);
});

t("UE (no España) ≤150 €: sin cargos europeos", () => {
  const r = calcular({ origen: "ue", valor: 30 });
  assert.strictEqual(r.lineas.arancelFijo + r.lineas.tasaGestion, 0);
});

t("IVA cobrado por tienda peninsular se señala  [Sendcloud: factura sin IVA]", () => {
  const r = calcular({ valor: 121, ivaCobrado: true });
  assert.strictEqual(r.ivaIndebido, 21);
  assert.ok(r.avisos.some(a => /sin IVA/.test(a)));
});

t("alcohol/tabaco no soportado", () => assert.strictEqual(calcular({ categoria: "alcohol_tabaco" }).soportado, false));
t("libros: IGIC 0 % por encima del límite", () => assert.strictEqual(calcular({ categoria: "libros", valor: 300 }).lineas.igic, 0));
t("entradas inválidas no rompen el cálculo", () => {
  const r = calcular({ valor: "abc", envio: -5, nCategorias: 0 });
  assert.strictEqual(r.total, 0);
});
t("todas las categorías calculan sin error", () => {
  LAC_CATEGORIAS.forEach(c => calcular({ categoria: c.id, valor: 200 }));
});

console.log(`\n${passed} tests OK`);
