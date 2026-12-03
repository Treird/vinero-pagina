/* =========================================================
   Mapa de la finca
   - Sin consentimiento: dibujo propio (no se conecta a nadie)
   - Con "contenido externo": mapa real de OpenStreetMap (Leaflet,
     alojado en la propia web), fijo, centrado en la finca
   - Tocar el mapa o el botón abre Google Maps en esa ubicación
   ========================================================= */
(function () {
  "use strict";
  const P = window.SCOPONE_PLACE;
  const cards = [...document.querySelectorAll("[data-map]")];
  if (!cards.length) return;
  let leafletLoading = null;

  function loadLeaflet() {
    if (window.L) return Promise.resolve();
    if (leafletLoading) return leafletLoading;
    leafletLoading = new Promise((res, rej) => {
      const css = document.createElement("link");
      css.rel = "stylesheet"; css.href = "../assets/vendor/leaflet/leaflet.css";
      document.head.appendChild(css);
      const s = document.createElement("script");
      s.src = "../assets/vendor/leaflet/leaflet.js"; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
    return leafletLoading;
  }

  function mount(card) {
    if (card.dataset.mounted) return;
    card.dataset.mounted = "1";
    const box = card.querySelector("[data-map-canvas]");
    loadLeaflet().then(() => {
      const div = document.createElement("div");
      div.className = "map-card__leaflet";
      box.appendChild(div);
      const map = window.L.map(div, {
        center: [P.lat, P.lng], zoom: 13, zoomControl: false, attributionControl: true,
        dragging: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, touchZoom: false, tap: false
      });
      window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18, attribution: "© OpenStreetMap", referrerPolicy: "strict-origin-when-cross-origin"
      }).addTo(map);
      card.classList.add("is-live");
      // el mapa no captura el clic: el enlace que lo envuelve abre Google Maps
      setTimeout(() => map.invalidateSize(), 200);
    }).catch(() => { delete card.dataset.mounted; });
  }

  function update() {
    const ok = window.ScoponeConsent && window.ScoponeConsent.has("ext");
    cards.forEach((c) => {
      c.querySelector("[data-map-consent]").hidden = ok;
      if (ok) mount(c);
    });
  }
  update();
  document.addEventListener("consent:change", update);
})();
