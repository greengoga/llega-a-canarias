/* ¿Llega a Canarias? — interfaz. Sin cookies ni almacenamiento: el estado vive en la URL. */
(function () {
  "use strict";

  function evento(nombre) {
    try {
      if (window.goatcounter && typeof window.goatcounter.count === "function") {
        window.goatcounter.count({ path: nombre, title: nombre, event: true });
      }
    } catch (e) { /* la analítica nunca debe romper la página */ }
  }

  // Clics salientes marcados con data-ev y enlaces externos
  document.addEventListener("click", function (ev) {
    var a = ev.target.closest ? ev.target.closest("a") : null;
    if (!a) return;
    if (a.dataset && a.dataset.ev) evento(a.dataset.ev);
    else if (a.hostname && a.hostname !== location.hostname) evento("salida-" + a.hostname);
  });

  function $(id) { return document.getElementById(id); }
  function eur(x) { return x.toLocaleString("es-ES", { style: "currency", currency: "EUR" }); }
  function pct(x) { return (x * 100).toLocaleString("es-ES", { maximumFractionDigits: 1 }) + " %"; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- Calculadora ---------- */
  if ($("resultado") && typeof lacCalcular === "function") {
    var sel = $("categoria");
    LAC_CATEGORIAS.forEach(function (c) {
      var o = document.createElement("option"); o.value = c.id; o.textContent = c.nombre; sel.appendChild(o);
    });
    sel.value = "informatica";

    var campos = ["origen", "valor", "envio", "categoria", "ncat", "gestion", "arancel"];
    var checks = ["incluidos", "iva"];
    var q = new URLSearchParams(location.search);
    campos.forEach(function (id) { if (q.has(id) && $(id)) $(id).value = q.get(id); });
    checks.forEach(function (id) { if (q.get(id) === "1") $(id).checked = true; });

    var contado = false;
    function leer() {
      return {
        origen: $("origen").value, valor: $("valor").value, envio: $("envio").value, categoria: $("categoria").value,
        nCategorias: $("ncat").value, tarifaGestion: $("gestion").value, arancelPct: $("arancel").value,
        cargosUEIncluidos: $("incluidos").checked, ivaCobrado: $("iva").checked
      };
    }
    function pintar(interaccion) {
      var e = leer();
      $("bloque_no_ue").hidden = e.origen !== "no_ue";
      var r = lacCalcular(e), out = $("resultado");
      if (!r.soportado) { out.innerHTML = '<p class="bad">' + esc(r.avisos[0]) + "</p>"; return; }
      var L = r.lineas, filas = [["Productos", L.productos], ["Envío", L.envio]];
      if (L.arancelFijo) filas.push([L.cargosUEyaIncluidos ? "Arancel UE 3 € × tipo (ya en el precio)" : "Arancel UE (3 € × tipo)", L.cargosUEyaIncluidos ? 0 : L.arancelFijo]);
      if (L.tasaGestion) filas.push([L.cargosUEyaIncluidos ? "Tasa de gestión UE 2 € × tipo (ya en el precio)" : "Tasa de gestión UE (2 € × tipo)", L.cargosUEyaIncluidos ? 0 : L.tasaGestion]);
      if (L.arancelPct) filas.push(["Arancel aduanero", L.arancelPct]);
      if (r.tipos.aiem > 0) filas.push(["AIEM (" + pct(r.tipos.aiem) + ")", L.aiem]);
      filas.push([r.exentoIGIC ? "IGIC (exento hasta 150 €)" : "IGIC (" + pct(r.tipos.igic) + ")", L.igic]);
      if (r.requiereDeclaracion) filas.push(["Tasa de aduana del transportista", L.gestion]);
      var h = "<table>";
      filas.forEach(function (f) { h += "<tr><td>" + esc(f[0]) + '</td><td class="num">' + eur(f[1]) + "</td></tr>"; });
      h += '<tr class="total"><td>Total estimado</td><td class="num">' + eur(r.total) + "</td></tr></table>";
      h += '<div class="doc"><b>Trámite:</b> ' + esc(r.declaracion) + "</div>";
      r.avisos.forEach(function (a) { h += '<div class="warn">' + esc(a) + "</div>"; });
      out.innerHTML = h;
      if (interaccion && !contado) { contado = true; evento("calculo-completado"); }
    }
    campos.concat(checks).forEach(function (id) {
      $(id).addEventListener("input", function () { pintar(true); });
      $(id).addEventListener("change", function () { pintar(true); });
    });
    $("compartir").addEventListener("click", function () {
      var p = new URLSearchParams();
      campos.forEach(function (id) { p.set(id, $(id).value); });
      checks.forEach(function (id) { if ($(id).checked) p.set(id, "1"); });
      var url = location.origin + location.pathname + "?" + p.toString();
      var hecho = function () { $("copiado").hidden = false; evento("compartir"); };
      if (navigator.share) navigator.share({ title: "¿Llega a Canarias?", url: url }).then(hecho).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(hecho).catch(function () { prompt("Copia este enlace:", url); });
      else prompt("Copia este enlace:", url);
    });
    pintar(false);
  }

  /* ---------- Directorio ---------- */
  if ($("lista")) {
    var filtro = "todas";
    function aplicar() {
      var t = ($("buscar").value || "").toLowerCase().trim(), vis = 0;
      Array.prototype.forEach.call(document.querySelectorAll("#lista .shop"), function (li) {
        var ok = (filtro === "todas" || li.dataset.estado === filtro) && (!t || li.dataset.nombre.indexOf(t) >= 0);
        li.hidden = !ok; if (ok) vis++;
      });
      $("vacio").hidden = vis > 0;
    }
    $("buscar").addEventListener("input", aplicar);
    Array.prototype.forEach.call(document.querySelectorAll(".chip"), function (b) {
      b.addEventListener("click", function () {
        filtro = b.dataset.f;
        Array.prototype.forEach.call(document.querySelectorAll(".chip"), function (x) { x.classList.toggle("on", x === b); });
        aplicar();
      });
    });
  }
})();
