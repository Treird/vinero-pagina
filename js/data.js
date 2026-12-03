/* =========================================================
   Catálogo de productos
   Referencias reales de Scopone: Brunello 2018 y 2019, Rosso di
   Montalcino, Toscana Rosso «Rimani» IGT 2021.
   PROVISIONAL (confirmar con la bodega): precios, añada del Rosso,
   uvas del Rimani, perfiles de cata y maridajes.
   Los campos { it, es, en } se muestran según el idioma.
   profile: cuerpo, taninos, acidez, persistencia (1 a 5).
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
    label: "#F4EEE6", ink: "#3A271C", capsule: "#6B4730", gold: true,
    short: "Brunello",
    story: "brunello-2018.html",
    badge: { it: "Prima annata sul mercato", es: "Primera añada en el mercado", en: "First vintage released" },
    desc: {
      it: "La prima annata di Scopone uscita sul mercato. Sangiovese delle parcelle alte, a circa 500 metri, su galestro e alberese, con lo sguardo rivolto al Monte Amiata.",
      es: "La primera añada de Scopone que sale al mercado. Sangiovese de las parcelas altas, a unos 500 metros, sobre galestro y alberese, con la mirada puesta en el Monte Amiata.",
      en: "Scopone’s first vintage to reach the market. Sangiovese from the upper parcels, at about 500 metres, on galestro and alberese, looking out to Monte Amiata."
    },
    aging: { it: "Grandi botti di rovere francese da 25 a 65 hl", es: "Grandes toneles de roble francés de 25 a 65 hl", en: "Large French oak casks of 25 to 65 hl" },
    serve: { it: "16–18 °C, aprire in anticipo", es: "16–18 °C, abrir con antelación", en: "16–18 °C, open ahead of time" },
    profile: [4, 4, 4, 5],
    pairs: ["pici", "cinghiale", "pecorino"]
  },
  {
    id: "brunello-2019",
    name: "Brunello di Montalcino",
    vintage: "2019",
    denom: "DOCG",
    grape: "Sangiovese 100%",
    size: "0,75 l",
    price: 62,
    label: "#EFE6DA", ink: "#3A271C", capsule: "#4B3223", gold: true,
    short: "Brunello",
    badge: { it: "Nuova annata", es: "Nueva añada", en: "New vintage" },
    desc: {
      it: "La seconda annata della nuova Scopone. Lo stesso Sangiovese d’altura, cinque anni tra botte e bottiglia prima di uscire.",
      es: "La segunda añada de la nueva Scopone. El mismo Sangiovese de altura, cinco años entre tonel y botella antes de salir.",
      en: "The second vintage of the new Scopone. The same high-altitude Sangiovese, five years between cask and bottle before release."
    },
    aging: { it: "Grandi botti di rovere francese da 25 a 65 hl", es: "Grandes toneles de roble francés de 25 a 65 hl", en: "Large French oak casks of 25 to 65 hl" },
    serve: { it: "16–18 °C, aprire in anticipo", es: "16–18 °C, abrir con antelación", en: "16–18 °C, open ahead of time" },
    profile: [4, 4, 4, 4],
    pairs: ["bistecca", "peposo", "pecorino"]
  },
  {
    id: "rosso-montalcino",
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
    serve: { it: "15–16 °C", es: "15–16 °C", en: "15–16 °C" },
    profile: [3, 3, 4, 3],
    pairs: ["salumi", "pici", "funghi"]
  },
  {
    id: "rimani-2021",
    name: "Rimani",
    vintage: "2021",
    denom: "Toscana IGT",
    grape: { it: "Uvaggio della tenuta", es: "Ensamblaje de la finca", en: "Estate blend" },
    size: "0,75 l",
    price: 32,
    label: "#3A271C", ink: "#F4EEE6", capsule: "#22180F",
    short: "Rimani",
    desc: {
      it: "Il Toscana Rosso di Scopone: le varietà della tenuta riunite in un vino da tavola nel senso più bello, da aprire senza aspettare.",
      es: "El Toscana Rosso de Scopone: las variedades de la finca reunidas en un vino para la mesa, para abrir sin esperar.",
      en: "Scopone’s Toscana Rosso: the estate’s varieties brought together in a wine for the table, to open without waiting."
    },
    aging: { it: "Rovere francese", es: "Roble francés", en: "French oak" },
    serve: { it: "16–17 °C", es: "16–17 °C", en: "16–17 °C" },
    profile: [3, 3, 3, 3],
    pairs: ["salumi", "funghi", "bistecca"]
  },
  {
    id: "cassetta-degustazione",
    name: { it: "Cassetta degustazione", es: "Caja degustación", en: "Tasting box" },
    vintage: { it: "3 bottiglie", es: "3 botellas", en: "3 bottles" },
    denom: { it: "Selezione", es: "Selección", en: "Selection" },
    grape: { it: "Brunello, Rosso e Rimani", es: "Brunello, Rosso y Rimani", en: "Brunello, Rosso and Rimani" },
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

// Maridajes: imagen opcional (en assets/img)
window.SCOPONE_PAIRS = {
  pici: { img: "pici" }, pecorino: { img: "pecorino" }, cinghiale: {}, bistecca: {}, peposo: {}, salumi: {}, funghi: {}
};

// Experiencias de visita (precios de prueba)
window.SCOPONE_VISITS = { visita: { price: 35, min: 90 }, brunello: { price: 50, min: 75 }, gruppi: { price: null, min: 120 } };

window.SCOPONE_SHIPPING = { flat: 12, freeFrom: 150 };
window.SCOPONE_PLACE = { lat: 43.0366983, lng: 11.5118602, gmaps: "https://www.google.com/maps/search/?api=1&query=43.0366983%2C11.5118602" };
