/* =========================================================
   Hora y tiempo en Montalcino
   Sin consentimiento: solo la hora local (no sale nada del navegador).
   Con "contenido externo": temperatura y cielo de Open-Meteo, y el
   modo día/noche automático usa el amanecer y el atardecer reales.
   ========================================================= */
(function () {
  "use strict";
  const { t, locale } = window.Scopone;
  const P = window.SCOPONE_PLACE;
  const CACHE = "scopone_wx";
  const URL = `https://api.open-meteo.com/v1/forecast?latitude=${P.lat}&longitude=${P.lng}&current=temperature_2m,weather_code,is_day&timezone=Europe%2FRome`;

  const els = () => document.querySelectorAll("[data-weather]");
  const icon = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18Z"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M7 15h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 15Z"/><path d="m9 18-1 2M13 18l-1 2M17 18l-1 2"/></svg>'
  };
  const codeKey = (c) => (c === 0 ? 0 : c <= 2 ? 1 : c === 3 ? 3 : c <= 48 ? 45 : c <= 57 ? 51 : c <= 67 ? 61 : c <= 77 ? 71 : c <= 82 ? 80 : 95);
  const romeTime = () => new Intl.DateTimeFormat(locale(), { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit" }).format(new Date());
  const romeNight = () => { const h = +new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", hour: "numeric", hourCycle: "h23" }).format(new Date()); return h < 7 || h >= 19; };

  function renderClock() {
    els().forEach((el) => { el.innerHTML = `${romeNight() ? icon.moon : icon.sun}<span>${t("wx.time", { t: romeTime() })}</span>`; });
  }
  function renderWeather(w) {
    const k = codeKey(w.code);
    const ic = k >= 51 ? icon.rain : k >= 3 ? icon.cloud : (w.isDay ? icon.sun : icon.moon);
    els().forEach((el) => { el.innerHTML = `${ic}<span>${t("wx.now")}: ${Math.round(w.temp)} °C, ${t("wx." + k)}</span>`; });
    window.ScoponeTheme && window.ScoponeTheme.auto(!w.isDay);
  }

  async function load() {
    try {
      const c = JSON.parse(sessionStorage.getItem(CACHE) || "null");
      if (c && Date.now() - c.at < 30 * 60 * 1000) return renderWeather(c.w);
    } catch (e) { /* */ }
    try {
      const r = await fetch(URL, { referrerPolicy: "no-referrer" });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      const w = { temp: j.current.temperature_2m, code: j.current.weather_code, isDay: j.current.is_day === 1 };
      try { sessionStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), w })); } catch (e) { /* */ }
      renderWeather(w);
    } catch (e) { renderClock(); }
  }

  function start() {
    if (window.ScoponeConsent && window.ScoponeConsent.has("ext")) load();
    else { renderClock(); window.ScoponeTheme && window.ScoponeTheme.auto(romeNight()); }
  }
  start();
  setInterval(() => { if (!(window.ScoponeConsent && window.ScoponeConsent.has("ext"))) renderClock(); }, 30000);
  document.addEventListener("consent:change", start);
})();
