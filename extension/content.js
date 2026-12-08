/* Gmail duela egun
 * Añade "(duela X egun)" junto a la fecha de envío de un email abierto.
 *
 * No inserta ningún nodo en el DOM. Escribe un atributo en el propio
 * elemento de fecha y el texto lo pinta CSS con ::after. Un pseudo-elemento
 * es una propiedad del elemento, no un hijo, así que es imposible que se
 * acumule por muchas veces que Gmail vuelva a renderizar la cabecera.
 */

(() => {
  "use strict";

  const VERSION = "1.7.0-eu";

  // Sello para comprobar qué versión está cargada realmente.
  // En la consola de Gmail escribe:  window.__duelaEgun
  window.__duelaEgun = VERSION;
  console.info("[Gmail duela egun] versión cargada:", VERSION);

  const ATTR = "data-duela-egun";
  const TONO = "data-duela-tono";

  // ---------------------------------------------------------------
  // Meses, para el parser de respaldo (es / en / eu)
  // ---------------------------------------------------------------
  const MESES = {
    ene: 0, jan: 0, urt: 0,
    feb: 1, ots: 1,
    mar: 2,
    abr: 3, apr: 3, api: 3,
    may: 4, mai: 4,
    jun: 5, eka: 5,
    jul: 6, uzt: 6,
    ago: 7, aug: 7, abu: 7,
    sep: 8, set: 8, ira: 8,
    oct: 9, okt: 9, urr: 9,
    nov: 10, aza: 10,
    dic: 11, dec: 11, abe: 11
  };

  function parseFecha(texto) {
    if (!texto) return null;

    const nativo = new Date(texto);
    if (!isNaN(nativo.getTime())) return nativo;

    // "23 jul 2025, 10:14" / "mié, 23 jul 2025 10:14"
    const limpio = texto.toLowerCase().replace(/[.,]/g, " ");
    const m = limpio.match(/(\d{1,2})\s+([a-záéíóúñ]{3,})\.?\s+(\d{4})/);
    if (m) {
      const mes = MESES[m[2].slice(0, 3)];
      if (mes !== undefined) return new Date(Number(m[3]), mes, Number(m[1]));
    }

    // 23/07/2025 o 23-07-2025
    const n = texto.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (n) return new Date(Number(n[3]), Number(n[2]) - 1, Number(n[1]));

    return null;
  }

  function diasDesde(fecha) {
    const a = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
    const hoy = new Date();
    const b = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    return Math.round((b - a) / 86400000);
  }

  function etiqueta(dias) {
    if (dias < 0) return "(programatuta)";
    if (dias === 0) return "(gaur)";
    if (dias === 1) return "(atzo)";
    return "(duela " + dias + " egun)";
  }

  function tono(dias) {
    if (dias <= 2) return "berria";
    if (dias <= 14) return "ertaina";
    return "zaharra";
  }

  // ---------------------------------------------------------------
  // Gmail ya muestra su propio "(10 days ago)" en algunos correos.
  // Si lo detectamos, nos callamos para no duplicar la información.
  // Cambia a "siempre" si prefieres tu etiqueta en euskera en todos.
  // ---------------------------------------------------------------
  const MODO = "complementar"; // "complementar" | "siempre"

  const RELATIVO = new RegExp(
    "\\((?=[^)]*\\d|[^)]*\\b(?:yesterday|ayer|atzo|today|hoy|gaur)\\b)" +
      "[^)]*\\b(?:ago|hace|duela|yesterday|ayer|atzo|today|hoy|gaur)\\b[^)]*\\)",
    "i"
  );

  /** ¿Gmail ya está mostrando la antigüedad en este elemento? */
  function yaLoDiceGmail(el) {
    return RELATIVO.test(el.textContent || "");
  }

  function anotar(el) {
    if (!el) return;

    if (MODO === "complementar" && yaLoDiceGmail(el)) {
      // Gmail se ha puesto a mostrarlo él mismo: retiramos lo nuestro.
      el.removeAttribute(ATTR);
      el.removeAttribute(TONO);
      return;
    }

    const fecha = parseFecha(el.getAttribute("title") || el.getAttribute("aria-label"));
    if (!fecha) return;

    const dias = diasDesde(fecha);
    if (!isFinite(dias) || Math.abs(dias) > 20000) return;

    const texto = etiqueta(dias);

    // Idempotente: si ya dice lo mismo, no tocamos nada.
    if (el.getAttribute(ATTR) === texto) return;

    el.setAttribute(ATTR, texto);
    el.setAttribute(TONO, tono(dias));
  }

  // Limpieza de versiones anteriores. Solo hace falta una vez: ninguna de
  // aquellas versiones sigue activa, así que no pueden generar nada nuevo.
  let legadoLimpiado = false;
  function limpiarLegado() {
    if (legadoLimpiado) return;
    legadoLimpiado = true;

    // v1.0-1.1: insertaban un <span> de verdad.
    document.querySelectorAll(".dias-atras-badge").forEach((b) => b.remove());

    // v1.2-1.6: usaban los atributos con el nombre antiguo.
    document
      .querySelectorAll("[data-dias-atras], [data-dias-tono]")
      .forEach((el) => {
        el.removeAttribute("data-dias-atras");
        el.removeAttribute("data-dias-tono");
      });
  }

  // Selectores de fecha, en un solo querySelectorAll en vez de tres.
  const SELECTOR =
    "span.g3[title], .gE span[title], .iw span[title], td.gH span[title]";

  /** Escanea dentro de una raíz concreta, no en todo el documento. */
  function escanearEn(raiz) {
    if (raiz.nodeType !== 1) return;
    if (raiz.matches && raiz.matches(SELECTOR)) anotar(raiz);
    raiz.querySelectorAll(SELECTOR).forEach(anotar);
  }

  function escanear(raices) {
    limpiarLegado();
    if (!raices || raices.size === 0) {
      escanearEn(document.body);
      return;
    }
    raices.forEach(escanearEn);
  }

  // ---------------------------------------------------------------
  // Observer acotado y filtrado
  // ---------------------------------------------------------------

  // Contenedores de cabecera: los reconocemos aunque el title aún no exista.
  // Gmail inserta primero el esqueleto y rellena el title un instante después.
  const CONTENEDOR = ".gE, .iw, td.gH, span.g3";

  // Solo nos interesan mutaciones que puedan contener o llegar a contener fecha.
  function relevante(nodo) {
    if (!nodo || nodo.nodeType !== 1) return false;
    if (nodo.matches && (nodo.matches(SELECTOR) || nodo.matches(CONTENEDOR))) {
      return true;
    }
    return !!(
      nodo.querySelector &&
      (nodo.querySelector(SELECTOR) || nodo.querySelector(CONTENEDOR))
    );
  }

  const enCola = new Set();
  let programado = false;

  // requestIdleCallback: nunca competimos con la interfaz de Gmail.
  const enReposo =
    window.requestIdleCallback || ((fn) => setTimeout(fn, 300));

  function procesar() {
    programado = false;
    const lote = new Set(enCola);
    enCola.clear();
    escanear(lote);
  }

  const observer = new MutationObserver((mutaciones) => {
    let hayAlgo = false;

    for (const m of mutaciones) {
      if (m.type === "attributes") {
        const t = m.target;
        if (!t.matches) continue;

        // Gmail acaba de rellenar el title: la fecha ya se puede leer.
        if (m.attributeName === "title" && t.matches(SELECTOR)) {
          enCola.add(t);
          hayAlgo = true;
          continue;
        }

        // Gmail nos ha borrado el atributo sin tocar ningún nodo.
        // Solo reaccionamos si de verdad falta: cuando lo reescribimos
        // nosotros esta condición no se cumple, así que no hay bucle.
        if (t.matches(SELECTOR) && !t.hasAttribute(ATTR)) {
          enCola.add(t);
          hayAlgo = true;
        }
        continue;
      }

      for (const nodo of m.addedNodes) {
        if (relevante(nodo)) {
          enCola.add(nodo.nodeType === 1 ? nodo : m.target);
          hayAlgo = true;
        }
      }
    }

    // Si nada de lo ocurrido afecta a una fecha, no hacemos absolutamente nada.
    if (!hayAlgo || programado) return;

    programado = true;

    // Un escaneo acotado a los nodos que acaban de cambiar es baratísimo:
    // lo hacemos ya, sin esperar a que el navegador esté ocioso. El reposo
    // se reserva para el escaneo completo de respaldo.
    if (enCola.size > 0) {
      setTimeout(procesar, 0);
    } else {
      enReposo(procesar, { timeout: 500 });
    }
  });

  // childList para cabeceras nuevas; attributeFilter para el title que Gmail
  // rellena tarde y para el borrado en sitio de nuestro atributo.
  const OPCIONES = {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: [ATTR, "title"]
  };

  /** Observa el contenedor del hilo si existe; si no, el body. */
  function observar() {
    const alcance = document.querySelector(".AO") || document.body;
    observer.observe(alcance, OPCIONES);
    return alcance;
  }

  let alcanceActual = observar();

  // El contenedor .AO puede no existir al arrancar o ser reemplazado.
  // Lo comprobamos de vez en cuando, sin observar todo el documento.
  setInterval(() => {
    const nuevo = document.querySelector(".AO");
    if (nuevo && nuevo !== alcanceActual) {
      observer.disconnect();
      alcanceActual = nuevo;
      observer.observe(nuevo, OPCIONES);
      escanear();
    }
  }, 5000);

  escanear();
})();
