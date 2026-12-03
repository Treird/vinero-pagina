/* Mapa ilustrado de parcelas: al tocar una parcela se muestra su ficha */
(function () {
  "use strict";
  const box = document.querySelector("[data-parcels]");
  if (!box) return;
  const info = box.querySelector("[data-parcel-info]");
  const empty = box.querySelector("[data-parcel-empty]");
  const f = (k) => info.querySelector(`[data-f="${k}"]`);

  function select(g) {
    box.querySelectorAll(".parcel").forEach((p) => p.classList.toggle("is-active", p === g));
    box.querySelectorAll(".parcel").forEach((p) => p.setAttribute("aria-pressed", p === g));
    const d = g.dataset;
    f("name").textContent = d.name;
    f("variety").textContent = d.variety;
    f("ha").textContent = `${d.ha.replace(".", window.Scopone.lang() === "en" ? "." : ",")} ha`;
    f("alt").textContent = `${d.alt} m`;
    f("exp").textContent = d.exp;
    f("soil").textContent = d.soil;
    empty.hidden = true; info.hidden = false;
    info.animate && info.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "ease-out" });
  }
  box.addEventListener("click", (e) => { const g = e.target.closest(".parcel"); if (g) select(g); });
  box.addEventListener("keydown", (e) => {
    const g = e.target.closest(".parcel");
    if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(g); }
  });
})();
