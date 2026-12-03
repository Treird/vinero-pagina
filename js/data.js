/* =========================================================
   Catálogo de productos
   OJO: solo el Brunello di Montalcino 2018 está confirmado
   por la web de la bodega. Las demás referencias, añadas y
   TODOS los precios son provisionales: confirmar con Scopone.
   Los campos con { it, es, en } se muestran según el idioma.
   ========================================================= */
window.SCOPONE_PRODUCTS = [
  {
    id: "brunello-2018",
    name: "Brunello di Montalcino",
    vintage: "2018",
    denom: "DOCG",
    grape: "Sangiovese 100%",
    size: "0,75 l",
    price: 58,
    label: "#F4EEE6", ink: "#3A271C", capsule: "#6B4730",
    short: "Brunello",
    badge: { it: "Prima annata sul mercato", es: "Primera añada en el mercado", en: "First vintage released" },
    desc: {
      it: "La prima annata di Scopone uscita sul mercato. Sangiovese delle parcelle alte, a circa 500 metri, su galestro e alberese, con lo sguardo rivolto al Monte Amiata.",
      es: "La primera añada de Scopone que sale al mercado. Sangiovese de las parcelas altas, a unos 500 metros, sobre galestro y alberese, con la mirada puesta en el Monte Amiata.",
      en: "Scopone’s first vintage to reach the market. Sangiovese from the upper parcels, at about 500 metres, on galestro and alberese, looking out to Monte Amiata."
    },
    aging: { it: "Grandi botti di rovere francese da 25 a 65 hl", es: "Grandes toneles de roble francés de 25 a 65 hl", en: "Large French oak casks of 25 to 65 hl" },
    serve: { it: "16–18 °C, aprire in anticipo", es: "16–18 °C, abrir con antelación", en: "16–18 °C, open ahead of time" }
  },
  {
    id: "rosso-2021",
    name: "Rosso di Montalcino",
    vintage: "2021",
    denom: "DOC",
    grape: "Sangiovese 100%",
    size: "0,75 l",
    price: 24,
    label: "#E9DED1", ink: "#3A271C", capsule: "#A8825F",
    short: "Rosso",
    desc: {
      it: "Il Sangiovese di Scopone nella sua versione più diretta: frutto rosso, freschezza d’altura e un affinamento più breve.",
      es: "El Sangiovese de Scopone en su versión más directa: fruta roja, frescura de altura y una crianza más corta.",
      en: "Scopone’s Sangiovese at its most direct: red fruit, high-altitude freshness and a shorter ageing."
    },
    aging: { it: "Rovere francese, affinamento breve", es: "Roble francés, crianza breve", en: "French oak, short ageing" },
    serve: { it: "15–16 °C", es: "15–16 °C", en: "15–16 °C" }
  },
  {
    id: "toscana-igt",
    name: "Toscana Rosso",
    vintage: "2020",
    denom: "IGT",
    grape: "Merlot, Cabernet Sauvignon, Syrah",
    size: "0,75 l",
    price: 32,
    label: "#3A271C", ink: "#F4EEE6", capsule: "#22180F",
    short: "Toscana",
    desc: {
      it: "Le piccole parcelle di varietà internazionali che affiancano il Sangiovese nella tenuta, riunite in un solo vino.",
      es: "Las pequeñas parcelas de variedades internacionales que acompañan al Sangiovese en la finca, reunidas en un solo vino.",
      en: "The small parcels of international varieties that grow beside the Sangiovese, brought together in one wine."
    },
    aging: { it: "Rovere francese", es: "Roble francés", en: "French oak" },
    serve: { it: "16–18 °C", es: "16–18 °C", en: "16–18 °C" }
  },
  {
    id: "cassetta-degustazione",
    name: { it: "Cassetta degustazione", es: "Caja degustación", en: "Tasting box" },
    vintage: { it: "3 bottiglie", es: "3 botellas", en: "3 bottles" },
    denom: { it: "Selezione", es: "Selección", en: "Selection" },
    grape: { it: "Brunello, Rosso e Toscana", es: "Brunello, Rosso y Toscana", en: "Brunello, Rosso and Toscana" },
    size: "3 × 0,75 l",
    price: 105,
    label: "#F4EEE6", ink: "#6B4730", capsule: "#3A271C",
    short: { it: "Selezione", es: "Selección", en: "Selection" },
    desc: {
      it: "Una bottiglia per ogni vino in cassetta di legno. Pensata per un regalo o per conoscere la tenuta in un colpo solo.",
      es: "Una botella de cada vino en caja de madera. Pensada para regalar o para conocer la finca de una sola vez.",
      en: "One bottle of each wine in a wooden box. Made for gifting, or for getting to know the estate in one go."
    },
    aging: "—",
    serve: { it: "Secondo ogni vino", es: "Según cada vino", en: "As for each wine" }
  }
];

window.SCOPONE_SHIPPING = { flat: 12, freeFrom: 150 };
