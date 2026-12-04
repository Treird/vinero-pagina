# Uso: python3 tools/build.py  (regenera /it, /es, /en y js/i18n.js)
"""Generador de la web de Scopone en tres idiomas (it, es, en).
Escribe /it, /es, /en con páginas estáticas, la raíz con redirección y js/i18n.js."""
import os, re, json, sys, html as H
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from strings import S
from strings2 import S2, S2_OVERRIDE
from strings3 import S3
from strings4 import S4
S = dict(S); S.update(S2); S.update(S2_OVERRIDE); S.update(S3); S.update(S4)

OUT = os.path.dirname(HERE)
BASE = "https://treird.github.io/vinero-pagina/"
LANGS = ["it", "es", "en"]
CREDITS = json.load(open(os.path.join(HERE, "credits.json")))
LAT, LNG = 43.0366983, 11.5118602
AUTH = ["../assets/vendor/supabase/supabase.js", "config.js", "auth.js"]
GMAPS = f"https://www.google.com/maps/search/?api=1&query={LAT}%2C{LNG}"

def tr(key, lang):
    if key not in S: raise KeyError(key)
    return S[key][LANGS.index(lang)]

def render(tpl, lang):
    tpl = re.sub(r"\[\[([\w.]+)\]\]", lambda m: H.escape(tr(m.group(1), lang), quote=True), tpl)
    tpl = re.sub(r"\{\{([\w.]+)\}\}", lambda m: tr(m.group(1), lang), tpl)
    left = re.findall(r"\{\{[^}]*\}\}|\[\[[^\]]*\]\]", tpl)
    if left: raise ValueError(left[:3])
    return tpl

def img(name, alt="", sizes="(max-width: 900px) 100vw, 50vw", cls="", eager=False, style=""):
    c = CREDITS.get(name)
    if c:
        big = 1920 if c["w"] >= 1900 else 1280
        w, h = c["w"], c["h"]
        src = f"../assets/img/{name}-{big}.webp"
        srcset = f'../assets/img/{name}-800.webp 800w, ../assets/img/{name}-{big}.webp {big}w'
        ss = f' srcset="{srcset}" sizes="{sizes}"'
    else:  # fotos propias en jpg
        src, ss, w, h = f"../assets/img/{name}.jpg", "", 632, 772
    load = ' fetchpriority="high"' if eager else ' loading="lazy" decoding="async"'
    a = f'[[{alt}]]' if alt else ""
    return f'<img src="{src}"{ss} width="{w}" height="{h}" alt="{a}"{load}{f" class=\"{cls}\"" if cls else ""}{f" style=\"{style}\"" if style else ""}>'

HEAD_SCRIPT = """<script>(function(){var d=document.documentElement,t=null;try{t=localStorage.getItem("scopone_theme")}catch(e){}
if(t!=="day"&&t!=="night"){var h=+new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Rome",hour:"numeric",hourCycle:"h23"}).format(new Date());t=(h<7||h>=19)?"night":"day";d.dataset.auto="1"}d.dataset.theme=t;})();</script>"""

def page(fname, key, body, hero=False, scripts=(), body_cls=""):
    for lang in LANGS:
        alts = "\n".join(f'  <link rel="alternate" hreflang="{l}" href="{BASE}{l}/{fname}">' for l in LANGS)
        cls = " ".join(x for x in ["has-hero" if hero else "", body_cls] if x)
        sc = "".join((f'\n  <script src="{s}"></script>' if s.startswith("../") else f'\n  <script src="../js/{s}"></script>') if s.endswith(".js") else "\n" + s for s in scripts)
        doc = f'''<!DOCTYPE html>
<html lang="{lang}" data-theme="day">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  {HEAD_SCRIPT}
  <title>[[meta.{key}.title]]</title>
  <meta name="description" content="[[meta.{key}.desc]]">
  <meta name="robots" content="noindex, nofollow"><!-- prototipo: quitar al publicar en el dominio real -->
  <link rel="canonical" href="{BASE}{lang}/{fname}">
{alts}
  <link rel="alternate" hreflang="x-default" href="{BASE}it/{fname}">
  <meta property="og:title" content="[[meta.{key}.title]]">
  <meta property="og:description" content="[[meta.{key}.desc]]">
  <meta property="og:image" content="{BASE}assets/img/hero.jpg">
  <meta name="theme-color" content="#3A271C">
  <link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="../assets/icons/icon-192.png">
  <link rel="manifest" href="../manifest.webmanifest">
  <link rel="preload" href="../assets/fonts/bodoni-moda-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="../assets/fonts/hanken-grotesk-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="../css/style.css">
  <link rel="stylesheet" href="../css/features.css">
</head>
<body data-page="{key}"{f' class="{cls}"' if cls else ""}>
  <div id="site-header"></div>
  <main id="main">
{body}
  </main>
  <div id="site-footer"></div>
  <script src="../js/i18n.js"></script>
  <script src="../js/data.js"></script>
  <script src="../js/qr.js"></script>
  <script src="../js/theme.js"></script>
  <script src="../js/main.js"></script>
  <script src="../js/consent.js"></script>
  <script src="../js/weather.js"></script>{sc}
</body>
</html>
'''
        os.makedirs(f"{OUT}/{lang}", exist_ok=True)
        with open(f"{OUT}/{lang}/{fname}", "w", encoding="utf-8") as f:
            f.write(render(doc, lang))

def page_hero(crumb_key, h1, sub, imgname=None, emblem=True, crumbs_extra=""):
    cls = "page-hero page-hero--image" if imgname else "page-hero"
    bg = f'<div class="page-hero__bg">{img(imgname, "", "100vw", eager=True)}</div>' if imgname else ""
    em = '<div class="emblem3d emblem3d--sm" data-emblem aria-label="[[ui.emblem]]"></div>' if emblem else ""
    return f'''    <section class="{cls}">
      {bg}
      <div class="wrap">
        <div>
          <nav class="crumbs" aria-label="[[ui.crumbs]]"><a href="index.html">Scopone</a> / {crumbs_extra}<span>{{{{{crumb_key}}}}}</span></nav>
          <h1>{{{{{h1}}}}}</h1>
          <p>{{{{{sub}}}}}</p>
        </div>
        {em}
      </div>
    </section>'''

MAP = lambda cls="": f'''<div class="map-card {cls}" data-map>
          <a class="map-card__link" href="{GMAPS}" target="_blank" rel="noopener" aria-label="[[map.openAria]]">
            <div class="map-card__canvas" data-map-canvas>
              <svg class="map-card__static" viewBox="0 0 400 260" aria-hidden="true">
                <rect width="400" height="260" fill="var(--bg-alt)"/>
                <path d="M-10 190 C80 150 140 210 220 170 S360 120 420 150" fill="none" stroke="var(--line)" stroke-width="10"/>
                <path d="M120 -10 C140 60 180 90 210 130 S250 200 300 270" fill="none" stroke="var(--line)" stroke-width="6"/>
                <g fill="none" stroke="var(--line)" stroke-width="1"><path d="M20 60c60-30 120 10 180-10s120-30 190 0"/><path d="M10 230c70-20 140 10 210-10s110-20 170 0"/></g>
                <text x="62" y="58" font-size="11" fill="var(--muted)" font-family="Hanken Grotesk, sans-serif">Montalcino</text>
                <text x="268" y="236" font-size="11" fill="var(--muted)" font-family="Hanken Grotesk, sans-serif">Sant’Antimo</text>
              </svg>
            </div>
            <span class="map-card__pin" aria-hidden="true"><svg viewBox="0 0 60 100"><rect x="3" y="3" width="54" height="94" rx="27" fill="#FBFAF8" stroke="#6B4730" stroke-width="5"/><text x="30" y="66" text-anchor="middle" font-family="Great Vibes, cursive" font-size="58" fill="#6B4730">S</text></svg></span>
          </a>
          <div class="map-card__bar">
            <div><strong>Scopone</strong><span>Località Podere Scopone, 180, Montalcino (SI)</span></div>
            <a class="btn btn--ghost btn--sm" href="{GMAPS}" target="_blank" rel="noopener">{{{{map.open}}}}</a>
          </div>
          <div class="map-card__consent" data-map-consent hidden>
            <p>{{{{map.consent}}}}</p>
            <button class="btn btn--sm" type="button" data-consent-ext>{{{{map.load}}}}</button>
          </div>
        </div>'''

# ================= INICIO =================
slides = [("hero", "slide.1"), ("tramonto", "slide.2"), ("territorio", "slide.3")]
slides_html = "\n".join(
    f'        <figure class="hero__slide{" is-active" if i == 0 else ""}">{img(n, a, "100vw", eager=(i == 0))}</figure>'
    for i, (n, a) in enumerate(slides))
page("index.html", "home", f'''    <section class="hero" aria-label="Scopone">
      <div class="hero__bg" data-slideshow>
{slides_html}
      </div>
      <div class="hero__inner">
        <div class="emblem3d" data-emblem aria-label="[[ui.emblem]]"></div>
        <h1 class="hero__title">
          <span class="hero__name">SCOPONE</span>
          <span class="hero__place">Montalcino</span>
        </h1>
        <p class="hero__line">{{{{home.line}}}}</p>
        <div class="hero__cta btn-row">
          <a class="btn btn--light" href="vinos.html">{{{{home.ctaWines}}}}</a>
          <a class="btn btn--outline-light" href="hospitalidad.html">{{{{home.ctaVisit}}}}</a>
        </div>
      </div>
      <p class="wx-chip wx-chip--hero" data-weather aria-label="[[wx.label]]"></p>
      <a class="hero__scroll" href="#finca"><b>{{{{ui.scroll}}}}</b><span></span></a>
    </section>

    <section class="section paper" id="finca">
      <div class="wrap">
        <div class="intro">
          <p class="intro__statement">{{{{home.motto}}}}</p>
          <div class="intro__text">
            <p class="lead">{{{{home.intro1}}}}</p>
            <p>{{{{home.intro2}}}}</p>
          </div>
        </div>
        <dl class="facts">
          <div><dt>500 m</dt><dd>{{{{fact.alt}}}}</dd></div>
          <div><dt>12 ha</dt><dd>{{{{fact.ha}}}}</dd></div>
          <div><dt>6–10 %</dt><dd>{{{{fact.slope}}}}</dd></div>
          <div><dt>2018</dt><dd>{{{{fact.first}}}}</dd></div>
        </dl>
      </div>
    </section>

    <section class="section section--alt">
      <div class="wrap">
        <div class="section-head"><div><h2>{{{{home.place.h}}}}</h2><p>{{{{home.place.p}}}}</p></div></div>
        <div class="horizons">
          <figure class="horizon">{img("montalcino", "home.place.a", "(max-width: 900px) 100vw, 33vw")}<figcaption>{{{{home.place.a}}}}</figcaption></figure>
          <figure class="horizon horizon--tall">{img("santantimo", "home.place.b", "(max-width: 900px) 100vw, 33vw")}<figcaption>{{{{home.place.b}}}}</figcaption></figure>
          <figure class="horizon">{img("amiata", "home.place.c", "(max-width: 900px) 100vw, 33vw")}<figcaption>{{{{home.place.c}}}}</figcaption></figure>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap split">
        <div class="duo">
          <figure class="duo__main figure">{img("scopone-vigneto", "home.story.alt")}</figure>
          <figure class="duo__small figure">{img("uva", "home.vin.alt", "(max-width: 900px) 50vw, 20vw")}</figure>
        </div>
        <div>
          <h2>{{{{home.story.h}}}}</h2>
          <p class="lead">{{{{home.story.lead}}}}</p>
          <p>{{{{home.story.p}}}}</p>
          <a class="link-more" href="historia.html">{{{{home.story.link}}}}</a>
        </div>
      </div>
    </section>

    <section class="feature-b18">
      <div class="feature-b18__media">{img("botti", "b18.4.h", "100vw")}</div>
      <div class="wrap feature-b18__inner">
        <div class="feature-b18__bottle" data-bottle="brunello-2018"></div>
        <div class="feature-b18__text">
          <p class="kicker gold">{{{{home.b18.k}}}}</p>
          <h2>{{{{home.b18.h}}}}</h2>
          <p class="lead">{{{{home.b18.p}}}}</p>
          <div class="btn-row">
            <a class="btn btn--gold" href="brunello-2018.html">{{{{home.b18.cta}}}}</a>
            <a class="btn btn--outline-light" href="vinos.html#brunello-2018">{{{{cart.sheet}}}}</a>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--alt">
      <div class="wrap">
        <div class="section-head">
          <div><h2>{{{{home.wines.h}}}}</h2><p>{{{{home.wines.p}}}}</p></div>
          <a class="btn btn--ghost" href="tienda.html">{{{{home.wines.cta}}}}</a>
        </div>
        <div class="wine-grid" data-wine-grid="brunello-2018,brunello-2019,rosso-montalcino,rimani-2021" data-buy="false"></div>
      </div>
    </section>

    <section class="section">
      <div class="wrap split split--top">
        <div>
          <h2>{{{{home.visit.h}}}}</h2>
          <p class="lead">{{{{home.visit.lead}}}}</p>
          <p>{{{{home.visit.p}}}}</p>
          <div class="btn-row"><a class="btn" href="hospitalidad.html">{{{{home.ctaVisit}}}}</a><a class="btn btn--ghost" href="contacto.html#mappa">{{{{map.title}}}}</a></div>
        </div>
        {MAP()}
      </div>
    </section>

    <section class="section section--dark club-teaser">
      <div class="wrap split">
        <figure class="figure figure--wide">{img("calici", "home.club.h")}</figure>
        <div>
          <h2>{{{{home.club.h}}}}</h2>
          <p class="lead">{{{{home.club.p}}}}</p>
          <a class="btn btn--light" href="club.html">{{{{home.club.cta}}}}</a>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <div><h2>{{{{home.journal.h}}}}</h2><p>{{{{home.journal.p}}}}</p></div>
          <a class="link-more" href="diario.html">{{{{home.journal.all}}}}</a>
        </div>
        <div class="teaser-grid">
          <a class="teaser" href="diario.html#benvenuto-brunello">{img("montalcino", "", "(max-width: 900px) 100vw, 33vw")}<span class="muted">{{{{cat.events}}}}</span><h3>{{{{post1.t}}}}</h3></a>
          <a class="teaser" href="diario.html#cuatro-cepas">{img("uva2", "", "(max-width: 900px) 100vw, 33vw")}<span class="muted">{{{{cat.wines}}}}</span><h3>{{{{post2.t}}}}</h3></a>
          <a class="teaser" href="diario.html#james-suckling">{img("calici", "", "(max-width: 900px) 100vw, 33vw")}<span class="muted">{{{{cat.press}}}}</span><h3>{{{{post3.t}}}}</h3></a>
        </div>
      </div>
    </section>''', hero=True)

# ================= HISTORIA =================
page("historia.html", "historia",
 page_hero("his.crumb", "his.h1", "his.sub", "santantimo") + f'''
    <section class="section paper">
      <div class="wrap split">
        <div>
          <h2>{{{{his.terr.h}}}}</h2>
          <p class="lead">{{{{his.terr.lead}}}}</p>
          <p>{{{{his.terr.p1}}}}</p>
          <p>{{{{his.terr.p2}}}}</p>
        </div>
        <div class="duo duo--right">
          <figure class="duo__main figure">{img("territorio", "his.terr.alt")}</figure>
          <figure class="duo__small figure">{img("cipressi", "", "(max-width: 900px) 50vw, 20vw")}</figure>
        </div>
      </div>
    </section>

    <section class="section section--alt">
      <div class="wrap">
        <div class="intro">
          <p class="intro__statement">{{{{his.name.h}}}}</p>
          <div class="intro__text">
            <p>{{{{his.name.p1}}}}</p>
            <p>{{{{his.name.p2}}}}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap split split--reverse">
        <figure class="figure">{img("scopone-vigneto", "his.terr.alt")}</figure>
        <div>
          <div class="emblem3d emblem3d--sm" data-emblem aria-label="[[ui.emblem]]" style="margin-bottom:1.5rem"></div>
          <h2>{{{{his.team.h}}}}</h2>
          <p class="lead">{{{{his.team.lead}}}}</p>
          <p>{{{{his.team.p1}}}}</p>
          <p>{{{{his.team.p2}}}}</p>
          <div class="btn-row"><a class="btn" href="brunello-2018.html">{{{{home.b18.cta}}}}</a><a class="btn btn--ghost" href="vinedos.html">{{{{his.team.link}}}}</a></div>
        </div>
      </div>
    </section>''')

# ================= VIÑEDOS =================
PARCELS = [
 ("poggio", "Poggio", "sg", 2.8, 505, "exp.se", "soil.gal", "M150,112 Q260,86 370,100 L360,192 Q250,202 160,186 Z", (258, 150)),
 ("olivare", "L’Olivare", "sg", 2.0, 490, "exp.se", "soil.mix", "M386,100 Q500,92 600,122 L586,206 Q480,201 376,194 Z", (488, 152)),
 ("bosco", "Bosco", "sg", 2.1, 475, "exp.s", "soil.alb", "M160,201 Q250,214 355,207 L345,300 Q250,306 170,291 Z", (258, 256)),
 ("fonte", "Fonte", "sg", 1.5, 465, "exp.se", "soil.gal", "M371,208 Q480,215 582,221 L570,310 Q470,313 362,306 Z", (470, 262)),
 ("merlot", "Merlot", "int", 1.3, 450, "exp.e", "soil.mix", "M600,232 Q660,242 692,266 L672,346 Q630,331 588,323 Z", (640, 290)),
 ("cabernet", "Cabernet", "int", 1.2, 445, "exp.s", "soil.alb", "M181,306 Q260,319 340,317 L330,401 Q255,406 196,393 Z", (262, 360)),
 ("syrah", "Syrah", "int", 1.1, 440, "exp.se", "soil.gal", "M356,319 Q450,323 560,323 L548,411 Q450,416 349,406 Z", (452, 368)),
]
VARIETY = {"sg": "Sangiovese", "int_merlot": "Merlot", "int_cabernet": "Cabernet Sauvignon", "int_syrah": "Syrah"}
pp = []
for pid, name, kind, ha, alt, exp, soil, d, (lx, ly) in PARCELS:
    var = "Sangiovese" if kind == "sg" else VARIETY["int_" + pid]
    pp.append(f'''<g class="parcel parcel--{kind}" tabindex="0" role="button" data-parcel="{pid}" data-name="{name}" data-variety="{var}" data-ha="{ha}" data-alt="{alt}" data-exp="[[{exp}]]" data-soil="[[{soil}]]" aria-label="{name}, {var}, {ha} ha">
            <path d="{d}"/><text x="{lx}" y="{ly}" text-anchor="middle">{name}</text><text class="parcel__ha" x="{lx}" y="{ly + 16}" text-anchor="middle">{ha} ha</text></g>''')
PARCEL_SVG = f'''<svg class="parcels__svg" viewBox="0 0 800 560" role="group" aria-label="[[pm.h]]">
          <defs>
            <pattern id="woods" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="3" class="woods-dot"/><circle cx="11" cy="10" r="2.4" class="woods-dot"/></pattern>
            <pattern id="rows" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)"><path d="M0 4h8" class="rows-line"/></pattern>
          </defs>
          <rect width="800" height="560" fill="url(#woods)" class="woods-bg"/>
          <path class="clearing" d="M130,80 Q400,58 640,100 Q726,200 706,362 Q600,446 340,436 Q176,424 136,330 Q104,200 130,80 Z"/>
          <g class="contours"><path d="M120,140 Q400,90 690,160"/><path d="M110,250 Q400,200 710,270"/><path d="M130,360 Q400,320 700,380"/></g>
          <path class="track" d="M40,548 C92,470 100,420 126,360 C152,300 262,300 362,306 C462,312 562,318 706,352"/>
          {"".join(pp)}
          <g class="cellar"><rect x="88" y="318" width="52" height="30" rx="2"/><path d="M84,320 L114,302 L144,320"/><text x="114" y="372" text-anchor="middle">[[pm.cellar]]</text></g>
          <text class="woods-label" x="70" y="470">[[pm.woods]]</text>
          <g class="compass" transform="translate(730 70)"><circle r="26"/><path d="M0,-22 L6,0 L0,22 L-6,0 Z"/><text y="-30" text-anchor="middle">N</text></g>
          <g class="dir dir--n"><path d="M70,70 L46,42 M46,42 l10,1 M46,42 l1,10"/><text x="80" y="66">[[pm.montalcino]]</text></g>
          <g class="dir dir--se"><path d="M690,470 L736,512 M736,512 l-10,-1 M736,512 l-1,-10"/><text x="682" y="462" text-anchor="end">[[pm.amiata]] (1738 m)</text></g>
        </svg>'''
months = "\n".join(f'''          <li class="year__card">
            {img(n, "", "(max-width: 600px) 80vw, 340px")}
            <div><span class="year__month">{i}. {{{{yr.{i}.m}}}}</span><h3>{{{{yr.{i}.h}}}}</h3><p>{{{{yr.{i}.p}}}}</p></div>
          </li>''' for i, n in enumerate(["potatura", "germoglio", "vigna", "uva2", "vendemmia", "botti2"], 1))
steps = "\n".join(f'          <li><div><h3>{{{{vin.s{i}.h}}}}</h3><p>{{{{vin.s{i}.p}}}}</p></div></li>' for i in range(1, 6))
page("vinedos.html", "vinedos",
 page_hero("vin.crumb", "vin.h1", "vin.sub", "vigna") + f'''
    <section class="section paper">
      <div class="wrap split split--top">
        <div>
          <h2>{{{{vin.par.h}}}}</h2>
          <p class="lead">{{{{vin.par.lead}}}}</p>
          <p>{{{{vin.par.p}}}}</p>
          <dl class="spec">
            <dt>{{{{vin.sp.area}}}}</dt><dd>{{{{vin.sp.area.v}}}}</dd>
            <dt>{{{{vin.sp.alt}}}}</dt><dd>{{{{vin.sp.alt.v}}}}</dd>
            <dt>{{{{vin.sp.slope}}}}</dt><dd>{{{{vin.sp.slope.v}}}}</dd>
            <dt>{{{{vin.sp.soil}}}}</dt><dd>{{{{vin.sp.soil.v}}}}</dd>
            <dt>{{{{vin.sp.var}}}}</dt><dd>{{{{vin.sp.var.v}}}}</dd>
          </dl>
        </div>
        <figure class="figure">{img("suolo", "vin.par.alt")}</figure>
      </div>
    </section>

    <section class="section section--alt" id="parcelle">
      <div class="wrap">
        <div class="section-head"><div><h2>{{{{pm.h}}}}</h2><p>{{{{pm.lead}}}} {{{{pm.total}}}}.</p></div></div>
        <div class="parcels" data-parcels>
          <div class="parcels__map">
        {PARCEL_SVG}
          </div>
          <aside class="parcels__panel" aria-live="polite">
            <div data-parcel-empty><p class="muted">{{{{pm.hint}}}}</p>
              <ul class="legend"><li><i class="sw sw--sg"></i>{{{{pm.legend.sg}}}}</li><li><i class="sw sw--int"></i>{{{{pm.legend.int}}}}</li></ul></div>
            <div data-parcel-info hidden>
              <h3 data-f="name"></h3>
              <dl class="spec">
                <dt>{{{{pm.variety}}}}</dt><dd data-f="variety"></dd>
                <dt>{{{{pm.area}}}}</dt><dd data-f="ha"></dd>
                <dt>{{{{pm.alt}}}}</dt><dd data-f="alt"></dd>
                <dt>{{{{pm.exp}}}}</dt><dd data-f="exp"></dd>
                <dt>{{{{pm.soil}}}}</dt><dd data-f="soil"></dd>
              </dl>
            </div>
            <p class="parcels__note">{{{{pm.note}}}}</p>
          </aside>
        </div>
      </div>
    </section>

    <section class="section year">
      <div class="wrap section-head"><div><h2>{{{{yr.h}}}}</h2><p>{{{{yr.lead}}}}</p></div></div>
      <ol class="year__track" tabindex="0" aria-label="[[yr.h]]">
{months}
      </ol>
    </section>

    <section class="section section--alt">
      <div class="wrap split split--top">
        <div>
          <h2>{{{{vin.met.h}}}}</h2>
          <p class="lead">{{{{vin.met.lead}}}}</p>
          <ol class="steps">
{steps}
          </ol>
        </div>
        <figure class="figure figure--sticky">{img("botti", "vin.s4.h")}</figure>
      </div>
    </section>''', scripts=["parcels.js"])

# ================= VINOS =================
page("vinos.html", "vinos",
 page_hero("vinos.crumb", "vinos.h1", "vinos.sub") + '''
    <section class="section section--tight-top">
      <div class="wrap" data-wine-details></div>
    </section>''')

# ================= BRUNELLO 2018 (historia) =================
chapters = [("scopone-vigneto", 1), ("uva", 2), ("vendemmia", 3), ("botti", 4), ("calici", 5)]
ch_html = "\n".join(f'''      <article class="story__chapter" data-chapter="{i}">
        <div class="story__media">{img(n, f"b18.{i}.h", "100vw")}</div>
        <div class="wrap story__text"><div class="story__card"><span class="story__num">{i}</span><h2>{{{{b18.{i}.h}}}}</h2><p>{{{{b18.{i}.p}}}}</p></div></div>
      </article>''' for n, i in chapters)
page("brunello-2018.html", "brunello", f'''    <section class="story-hero">
      <div class="story-hero__media">{img("autunno", "", "100vw", eager=True)}</div>
      <div class="wrap story-hero__inner">
        <nav class="crumbs" aria-label="[[ui.crumbs]]"><a href="index.html">Scopone</a> / <a href="vinos.html">{{{{vinos.crumb}}}}</a> / <span>{{{{b18.crumb}}}}</span></nav>
        <p class="kicker gold">{{{{b18.kicker}}}}</p>
        <h1>{{{{b18.h1}}}}</h1>
        <ol class="story-timeline" aria-label="[[b18.year]]">
          <li><b>2018</b><span>{{{{b18.t1}}}}</span></li><li><b>2019</b><span>{{{{b18.t2}}}}</span></li><li><b>2021</b><span>{{{{b18.t3}}}}</span></li><li><b>2023</b><span>{{{{b18.t4}}}}</span></li>
        </ol>
        <p class="story-hero__scroll">{{{{b18.scroll}}}}</p>
      </div>
    </section>
    <div class="story">
{ch_html}
    </div>
    <section class="section paper">
      <div class="wrap split">
        <div class="qr-card">
          <div class="qr-card__code" data-qr="brunello-2018" role="img" aria-label="[[b18.qrAlt]]"></div>
          <div class="feature-b18__bottle" data-bottle="brunello-2018"></div>
        </div>
        <div>
          <span class="story__num">6</span>
          <h2>{{{{b18.6.h}}}}</h2>
          <p class="lead">{{{{b18.6.p}}}}</p>
          <div class="btn-row"><button class="btn btn--gold" type="button" data-add="brunello-2018">{{{{b18.buy}}}}</button><a class="btn btn--ghost" href="vinos.html#brunello-2018">{{{{cart.sheet}}}}</a></div>
        </div>
      </div>
    </section>''', hero=True, body_cls="story-page")

# ================= HOSPITALIDAD =================
page("hospitalidad.html", "hospitalidad",
 page_hero("hosp.crumb", "hosp.h1", "hosp.sub", "botti2") + f'''
    <section class="section paper">
      <div class="wrap">
        <div class="section-head"><div><h2>{{{{bk.h}}}}</h2><p>{{{{bk.groupNote}}}}</p></div></div>
        <div class="booking" data-booking>
          <ol class="booking__steps">
            <li class="booking__step">
              <h3><span>1</span>{{{{bk.s1}}}}</h3>
              <div class="exp-grid" role="radiogroup" aria-label="[[bk.s1]]">
                <label class="exp"><input type="radio" name="exp" value="visita" checked>{img("vendemmia", "", "300px")}<span class="exp__body"><b>{{{{hosp.o1.h}}}}</b><small>{{{{bk.o1.d}}}}</small><em data-price="visita"></em></span></label>
                <label class="exp"><input type="radio" name="exp" value="brunello">{img("calici", "", "300px")}<span class="exp__body"><b>{{{{hosp.o2.h}}}}</b><small>{{{{bk.o2.d}}}}</small><em data-price="brunello"></em></span></label>
                <label class="exp"><input type="radio" name="exp" value="gruppi">{img("montalcino", "", "300px")}<span class="exp__body"><b>{{{{hosp.o3.h}}}}</b><small>{{{{bk.o3.d}}}}</small><em data-price="gruppi"></em></span></label>
              </div>
            </li>
            <li class="booking__step">
              <h3><span>2</span>{{{{bk.s2}}}}</h3>
              <div class="cal" data-cal></div>
            </li>
            <li class="booking__step">
              <h3><span>3</span>{{{{bk.s3}}}}</h3>
              <div class="slots" data-slots><p class="muted">{{{{bk.pickDay}}}}</p></div>
            </li>
            <li class="booking__step">
              <h3><span>4</span>{{{{bk.s4}}}}</h3>
              <form class="form" data-booking-form novalidate>
                <div class="form-row">
                  <div class="field"><label for="b-name">{{{{f.name}}}}</label><input id="b-name" name="name" autocomplete="name" required></div>
                  <div class="field"><label for="b-email">{{{{f.email}}}}</label><input id="b-email" name="email" type="email" autocomplete="email" required></div>
                </div>
                <div class="form-row">
                  <div class="field"><label for="b-people">{{{{bk.people}}}}</label><input id="b-people" name="people" type="number" min="1" max="6" value="2" inputmode="numeric" required></div>
                  <div class="field"><label for="b-lang">{{{{bk.lang}}}}</label><select id="b-lang" name="lang"><option>Italiano</option><option>English</option><option>Français</option></select></div>
                </div>
                <div class="booking__total"><span data-summary></span><strong data-total></strong></div>
                <button class="btn" type="submit" data-pay>{{{{bk.pay}}}}</button>
                <p class="muted small">{{{{bk.demo}}}}</p>
                <div data-booking-result aria-live="polite"></div>
              </form>
            </li>
          </ol>
        </div>
      </div>
    </section>
    <section class="section section--alt">
      <div class="wrap split split--top">
        <div><h2>{{{{map.title}}}}</h2><p class="lead">{{{{map.lead}}}}</p><p class="muted">{{{{map.coords}}}}: {LAT:.5f}, {LNG:.5f}</p></div>
        {MAP()}
      </div>
    </section>''', scripts=AUTH + ["booking.js", "map.js"])

# ================= CLUB =================
tiers = [("t1", 190), ("t2", 420), ("t3", 890)]
tier_html = "\n".join(f'''          <article class="tier{" tier--featured" if k == "t2" else ""}">
            {('<p class="tier__flag">{{club.popular}}</p>' if k == "t2" else "")}
            <h3>{{{{club.{k}.n}}}}</h3>
            <p class="tier__price"><span data-eur="{p}"></span> <small>{{{{club.year}}}}</small></p>
            <p class="tier__what">{{{{club.{k}.p}}}}</p>
            <ul data-split="club.{k}.b"></ul>
            <a class="btn{" btn--gold" if k == "t2" else " btn--ghost"}" href="#iscrizione" data-tier="{k}">{{{{club.{k}.n}}}}</a>
          </article>''' for k, p in tiers)
page("club.html", "club",
 page_hero("club.crumb", "club.h1", "club.sub", "tramonto") + f'''
    <section class="section paper">
      <div class="wrap">
        <div class="section-head"><div><h2>{{{{club.how.h}}}}</h2></div></div>
        <ol class="how"><li><span>1</span><p>{{{{club.how.1}}}}</p></li><li><span>2</span><p>{{{{club.how.2}}}}</p></li><li><span>3</span><p>{{{{club.how.3}}}}</p></li></ol>
        <div class="tiers">
{tier_html}
        </div>
        <p class="muted small" style="margin-top:1.5rem">{{{{club.note}}}}</p>
      </div>
    </section>
    <section class="section section--alt" id="iscrizione">
      <div class="wrap split split--top">
        <figure class="figure">{img("cipressi", "")}</figure>
        <form class="form" id="club-form" novalidate>
          <h2>{{{{club.form.h}}}}</h2>
          <div class="field"><label for="cl-tier">{{{{club.form.tier}}}}</label>
            <select id="cl-tier" name="tier"><option value="t1">{{{{club.t1.n}}}}</option><option value="t2" selected>{{{{club.t2.n}}}}</option><option value="t3">{{{{club.t3.n}}}}</option></select></div>
          <div class="form-row">
            <div class="field"><label for="cl-name">{{{{f.name}}}}</label><input id="cl-name" name="name" autocomplete="name" required></div>
            <div class="field"><label for="cl-email">{{{{f.email}}}}</label><input id="cl-email" name="email" type="email" autocomplete="email" required></div>
          </div>
          <label class="check"><input type="checkbox" name="age" required> <span>{{{{co.age}}}}</span></label>
          <div class="notice" data-auth-note hidden></div>
          <button class="btn" type="submit">{{{{club.form.send}}}}</button>
          <div id="club-result" aria-live="polite"></div>
        </form>
      </div>
    </section>''', scripts=AUTH + ["club.js"])

# ================= DIARIO =================
posts = [("benvenuto-brunello", "cat.events", "post1", "montalcino"), ("cuatro-cepas", "cat.wines", "post2", "uva2"), ("james-suckling", "cat.press", "post3", "calici")]
items = "\n".join(f'''        <article class="post split" id="{pid}">
          <figure class="figure figure--wide">{img(im, f"{p}.t")}</figure>
          <div><span class="muted">{{{{{cat}}}}}</span><h2>{{{{{p}.t}}}}</h2><p>{{{{{p}.x}}}}</p><a class="link-more" href="contacto.html">{{{{post.more}}}}</a></div>
        </article>''' for pid, cat, p, im in posts)
page("diario.html", "diario", page_hero("jr.crumb", "jr.h1", "jr.sub") + f'''
    <section class="section section--tight-top">
      <div class="wrap">
{items}
      </div>
    </section>''')

# ================= TIENDA / CHECKOUT / PEDIDO =================
page("tienda.html", "tienda", page_hero("shop.crumb", "shop.h1", "shop.sub") + '''
    <section class="section section--tight-top">
      <div class="wrap">
        <div class="wine-grid" data-wine-grid></div>
        <div class="split split--top" style="margin-top:3.5rem;gap:1rem 2rem">
          <div class="notice"><p>{{shop.ship}}</p></div>
          <div class="notice"><p>{{shop.track}}</p></div>
        </div>
      </div>
    </section>''')

countries = "".join(f'<option value="{c}">{{{{c.{c}}}}}</option>' for c in ["it", "es", "fr", "de", "at", "be", "nl"])
page("checkout.html", "checkout",
 page_hero("co.crumb", "co.h1", "co.sub", emblem=False, crumbs_extra='<a href="tienda.html">{{co.crumbShop}}</a> / ') + f'''
    <section class="section section--tight-top">
      <div class="wrap checkout">
        <form class="form" id="checkout-form" novalidate>
          <h2>{{{{co.shipH}}}}</h2>
          <div class="form-row">
            <div class="field"><label for="c-name">{{{{co.fullname}}}}</label><input id="c-name" name="name" autocomplete="name" required></div>
            <div class="field"><label for="c-phone">{{{{co.phone}}}}</label><input id="c-phone" name="phone" type="tel" autocomplete="tel" required><small>{{{{co.phoneHint}}}}</small></div>
          </div>
          <div class="field"><label for="c-email">{{{{f.email}}}}</label><input id="c-email" name="email" type="email" autocomplete="email" required><small>{{{{co.emailHint}}}}</small></div>
          <div class="field"><label for="c-street">{{{{co.street}}}}</label><input id="c-street" name="street" autocomplete="street-address" required></div>
          <div class="form-row">
            <div class="field"><label for="c-city">{{{{co.city}}}}</label><input id="c-city" name="city" autocomplete="address-level2" required></div>
            <div class="field"><label for="c-zip">{{{{co.zip}}}}</label><input id="c-zip" name="zip" autocomplete="postal-code" inputmode="numeric" required></div>
          </div>
          <div class="field"><label for="c-country">{{{{co.country}}}}</label><select id="c-country" name="country" autocomplete="country">{countries}</select></div>
          <div class="field"><label for="c-notes">{{{{co.notes}}}}</label><textarea id="c-notes" name="notes" rows="3"></textarea></div>
          <label class="check"><input type="checkbox" name="age" required> <span>{{{{co.age}}}}</span></label>
          <div class="notice" data-auth-note hidden></div>
          <div class="notice" data-pay-note hidden><p>{{{{pay.secure}}}}</p></div>
          <div class="notice" data-proto-note><p>{{{{co.proto}}}}</p></div>
          <button class="btn" type="submit">{{{{co.submit}}}}</button>
        </form>
        <aside class="summary" id="summary" aria-label="[[co.summaryLabel]]"></aside>
      </div>
    </section>''', scripts=AUTH + ["orders.js"])

page("pedido.html", "pedido", page_hero("tr.crumb", "tr.h1", "tr.sub", emblem=False) + '''
    <section class="section section--tight-top">
      <div class="wrap split split--top">
        <div class="track-box">
          <form class="form" id="track-form" novalidate>
            <div class="form-row">
              <div class="field"><label for="t-code">{{tr.code}}</label><input id="t-code" name="code" placeholder="SCP-XXXXXX" autocomplete="off" autocapitalize="characters" required></div>
              <div class="field"><label for="t-email">{{tr.email}}</label><input id="t-email" name="email" type="email" autocomplete="email"></div>
            </div>
            <button class="btn" type="submit">{{tr.search}}</button>
          </form>
          <div id="track-result"></div>
        </div>
        <div>
          <div id="my-orders" hidden>
            <h2 style="font-size:var(--s2)">{{tr.mine}}</h2>
            <ul class="my-orders"></ul>
          </div>
          <div class="notice" style="margin-top:2rem"><p>{{tr.demo}}</p></div>
        </div>
      </div>
    </section>''', scripts=AUTH + ["orders.js"])

# ================= CONTACTO =================
page("contacto.html", "contacto", page_hero("ct.crumb", "ct.h1", "ct.sub", "cipressi") + f'''
    <section class="section paper" id="mappa">
      <div class="wrap contact-grid">
        <div>
          <dl class="contact-list">
            <div><dt>{{{{ct.address}}}}</dt><dd>Località Podere Scopone, 180<br>53024 Montalcino (SI), {{{{ct.country}}}}</dd></div>
            <div><dt>{{{{ct.phone}}}}</dt><dd><a href="tel:+390577847144">+39 0577 847144</a></dd></div>
            <div><dt>Email</dt><dd><a href="mailto:info@winescopone.com">info@winescopone.com</a></dd></div>
            <div><dt>{{{{map.coords}}}}</dt><dd class="small-dd"><a href="{GMAPS}" target="_blank" rel="noopener">{LAT:.5f}, {LNG:.5f}</a></dd></div>
          </dl>
          <p class="muted">{{{{map.lead}}}}</p>
        </div>
        {MAP("map-card--big")}
      </div>
    </section>
    <section class="section section--alt">
      <div class="wrap split split--top">
        <form class="form" id="contact-form" novalidate>
          <h2>{{{{ct.write}}}}</h2>
          <div class="form-row">
            <div class="field"><label for="m-name">{{{{f.name}}}}</label><input id="m-name" name="name" autocomplete="name" required></div>
            <div class="field"><label for="m-subject">{{{{ct.subject}}}}</label>
              <select id="m-subject" name="subject"><option>{{{{ct.o1}}}}</option><option>{{{{ct.o2}}}}</option><option>{{{{ct.o3}}}}</option><option>{{{{ct.o4}}}}</option></select></div>
          </div>
          <div class="field"><label for="m-msg">{{{{ct.msg}}}}</label><textarea id="m-msg" name="msg" rows="5" required></textarea></div>
          <button class="btn" type="submit">{{{{ct.send}}}}</button>
        </form>
        <div id="envios">
          <h2>{{{{ct.ship.h}}}}</h2><p class="lead">{{{{ct.ship.lead}}}}</p>
          <p>{{{{ct.ship.p}}}}</p>
          <p class="muted">{{{{ct.ship.age}}}}</p>
        </div>
      </div>
    </section>''', scripts=["map.js", '''<script>
    document.getElementById("contact-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, bad = Array.from(f.querySelectorAll("[required]")).find(function (i) { return !i.value.trim(); });
      if (bad) { bad.focus(); bad.reportValidity(); return; }
      var subject = f.subject.options[f.subject.selectedIndex].text;
      location.href = "mailto:info@winescopone.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(f.msg.value + "\\n\\n" + f.name.value);
    });
  </script>'''])

# ================= COOKIES / PRIVACY =================
rows = [("scopone_cart", "pol.k.cart", "pol.until"), ("scopone_lang", "pol.k.lang", "pol.until"), ("scopone_theme", "pol.k.theme", "pol.until"),
        ("scopone_age_ok", "pol.k.age", "pol.until"), ("scopone_consent", "pol.k.consent", "pol.6m"), ("scopone_orders, scopone_visits, scopone_club", "pol.k.orders", "pol.until"), ("sb-…-auth-token", "pol.k.session", "pol.untilLogout")]
rows_html = "".join(f"<tr><td><code>{n}</code></td><td>{{{{{p}}}}}</td><td>{{{{{d}}}}}</td></tr>" for n, p, d in rows)
page("cookie.html", "cookie", page_hero("pol.crumb", "pol.h1", "pol.sub", emblem=False) + f'''
    <section class="section section--tight-top">
      <div class="wrap prose">
        <div class="notice"><p>{{{{pol.draft}}}}</p></div>
        <h2>{{{{pol.h.store}}}}</h2>
        <p>{{{{pol.store.p}}}}</p>
        <div class="table-wrap"><table class="table"><thead><tr><th>{{{{pol.th.name}}}}</th><th>{{{{pol.th.purpose}}}}</th><th>{{{{pol.th.duration}}}}</th></tr></thead><tbody>{rows_html}</tbody></table></div>
        <h2>{{{{pol.h.account}}}}</h2>
        <p>{{{{pol.account.p}}}}</p>
        <h2>{{{{pol.h.pay}}}}</h2>
        <p>{{{{pol.pay.p}}}}</p>
        <h2>{{{{pol.h.ext}}}}</h2>
        <p>{{{{pol.ext.p}}}}</p>
        <h2>{{{{pol.h.change}}}}</h2>
        <p>{{{{pol.change.p}}}}</p>
        <button class="btn" type="button" data-cookie-prefs>{{{{footer.cookies}}}}</button>
        <h2>{{{{pol.h.contact}}}}</h2>
        <p>{{{{pol.contact.p}}}}</p>
      </div>
    </section>''')

# ================= CRÉDITOS =================
cr_rows = "".join(f'''<li class="credit">{img(k, "", "120px")}<div><b>{H.escape(c["title"])}</b>
            <span>{{{{cr.author}}}}: {H.escape(c["artist"] or "—")}</span><span>{{{{cr.license}}}}: {H.escape(c["license"])}</span>
            <a href="{c["page"]}" target="_blank" rel="noopener">{{{{cr.source}}}}: Wikimedia Commons</a></div></li>''' for k, c in CREDITS.items())
page("creditos.html", "creditos", page_hero("cr.crumb", "cr.h1", "cr.sub", emblem=False) + f'''
    <section class="section section--tight-top">
      <div class="wrap">
        <ul class="credits">{cr_rows}</ul>
        <p class="muted" style="margin-top:2.5rem">{{{{cr.fonts}}}}</p>
      </div>
    </section>''')


# ================= CUENTA =================
page("account.html", "account", page_hero("ac.crumb", "ac.h1", "ac.sub", emblem=False) + """
    <section class="section section--tight-top paper">
      <div class="wrap" data-account>
        <p class="muted" data-view="loading">{{ac.loading}}</p>

        <div class="auth" data-view="auth" hidden>
          <div class="auth__card">
            <div class="auth__tabs" role="tablist">
              <button type="button" role="tab" data-tab="login" aria-selected="true">{{ac.tabLogin}}</button>
              <button type="button" role="tab" data-tab="signup" aria-selected="false">{{ac.tabSignup}}</button>
            </div>
            <button type="button" class="btn btn--google" data-google>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.8-5.4 3.8-3.2 0-5.9-2.7-5.9-6s2.6-6 5.9-6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12Z"/></svg>
              {{ac.google}}</button>
            <p class="auth__or"><span>{{ac.or}}</span></p>

            <form class="form" data-form="login" novalidate>
              <div class="field"><label for="l-email">{{ac.email}}</label><input id="l-email" name="email" type="email" autocomplete="email" required></div>
              <div class="field"><label for="l-pw">{{ac.password}}</label><input id="l-pw" name="password" type="password" autocomplete="current-password" required></div>
              <div class="captcha" data-captcha></div>
              <button class="btn" type="submit">{{ac.login}}</button>
              <div class="auth__links"><button type="button" class="linkbtn" data-go="forgot">{{ac.forgot}}</button><button type="button" class="linkbtn" data-magic>{{ac.magic}}</button></div>
            </form>

            <form class="form" data-form="signup" novalidate hidden>
              <div class="field"><label for="s-name">{{ac.name}}</label><input id="s-name" name="name" autocomplete="name" required maxlength="120"></div>
              <div class="field"><label for="s-email">{{ac.email}}</label><input id="s-email" name="email" type="email" autocomplete="email" required></div>
              <div class="field"><label for="s-pw">{{ac.password}}</label><input id="s-pw" name="password" type="password" autocomplete="new-password" minlength="10" required>
                <div class="pw-meter" aria-hidden="true"><i></i></div><small data-pw-label>{{ac.pwHint}}</small></div>
              <label class="check"><input type="checkbox" name="age" required> <span>{{ac.age}}</span></label>
              <label class="check"><input type="checkbox" name="marketing"> <span>{{ac.marketing}}</span></label>
              <p class="small muted">{{ac.privacyNote}}</p>
              <div class="captcha" data-captcha></div>
              <button class="btn" type="submit">{{ac.signup}}</button>
            </form>

            <form class="form" data-form="forgot" novalidate hidden>
              <h2>{{ac.forgotH}}</h2><p class="muted">{{ac.forgotP}}</p>
              <div class="field"><label for="f-email">{{ac.email}}</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
              <div class="captcha" data-captcha></div>
              <button class="btn" type="submit">{{ac.sendLink}}</button>
              <button type="button" class="linkbtn" data-go="login">{{ac.back}}</button>
            </form>

            <form class="form" data-form="reset" novalidate hidden>
              <h2>{{ac.resetH}}</h2>
              <div class="field"><label for="r-pw">{{ac.newPw}}</label><input id="r-pw" name="password" type="password" autocomplete="new-password" minlength="10" required><small>{{ac.pwHint}}</small></div>
              <div class="field"><label for="r-pw2">{{ac.password2}}</label><input id="r-pw2" name="password2" type="password" autocomplete="new-password" minlength="10" required></div>
              <button class="btn" type="submit">{{ac.savePw}}</button>
            </form>

            <form class="form" data-form="mfa" novalidate hidden>
              <h2>{{ac.mfaH}}</h2><p class="muted">{{ac.mfaP}}</p>
              <div class="field"><label for="m-code">{{ac.code}}</label><input id="m-code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></div>
              <button class="btn" type="submit">{{ac.verify}}</button>
              <button type="button" class="linkbtn" data-logout>{{ac.logout}}</button>
            </form>

            <div class="auth__msg" data-msg aria-live="polite"></div>
            <p class="auth__secure"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>{{ac.secureNote}}</p>
          </div>
          <figure class="auth__media figure">""" + img("cipressi", "", "(max-width: 900px) 100vw, 40vw") + """</figure>
        </div>

        <div class="dash" data-view="dash" hidden>
          <div class="dash__head">
            <h2 data-hello></h2>
            <div class="btn-row"><a class="btn btn--gold btn--sm" href="bodega.html" data-winery-link hidden>{{ac.winery}}</a><button type="button" class="btn btn--ghost btn--sm" data-logout>{{ac.logout}}</button></div>
          </div>
          <div class="notice" data-age-banner hidden><p>{{ac.ageMissing}}</p><button type="button" class="btn btn--sm" data-age-confirm>{{ac.ageConfirm}}</button></div>
          <nav class="dash__nav" aria-label="[[ac.h1]]">
            <a href="#ordini" data-sec="orders">{{ac.s.orders}}</a><a href="#visite" data-sec="visits">{{ac.s.visits}}</a><a href="#club" data-sec="club">{{ac.s.club}}</a><a href="#dati" data-sec="profile">{{ac.s.profile}}</a><a href="#sicurezza" data-sec="security">{{ac.s.security}}</a><a href="#privacy" data-sec="privacy">{{ac.s.privacy}}</a>
          </nav>
          <section class="dash__sec" id="ordini"><h3>{{ac.s.orders}}</h3><div data-list="orders"></div></section>
          <section class="dash__sec" id="visite"><h3>{{ac.s.visits}}</h3><div data-list="visits"></div></section>
          <section class="dash__sec" id="club"><h3>{{ac.s.club}}</h3><div data-list="club"></div></section>
          <section class="dash__sec" id="dati"><h3>{{ac.s.profile}}</h3>
            <form class="form" data-form="profile" novalidate>
              <div class="form-row">
                <div class="field"><label for="p-name">{{ac.name}}</label><input id="p-name" name="full_name" autocomplete="name" maxlength="120"></div>
                <div class="field"><label for="p-phone">{{ac.phone}}</label><input id="p-phone" name="phone" type="tel" autocomplete="tel" maxlength="40"></div>
              </div>
              <div class="field"><label for="p-street">{{ac.street}}</label><input id="p-street" name="street" autocomplete="street-address" maxlength="200"></div>
              <div class="form-row">
                <div class="field"><label for="p-city">{{ac.city}}</label><input id="p-city" name="city" autocomplete="address-level2" maxlength="100"></div>
                <div class="field"><label for="p-zip">{{ac.zip}}</label><input id="p-zip" name="zip" autocomplete="postal-code" maxlength="20"></div>
              </div>
              <div class="form-row">
                <div class="field"><label for="p-country">{{ac.country}}</label><input id="p-country" name="country" autocomplete="country-name" maxlength="60"></div>
                <div class="field"><label for="p-lang">{{ac.lang}}</label><select id="p-lang" name="lang"><option value="it">Italiano</option><option value="es">Español</option><option value="en">English</option></select></div>
              </div>
              <label class="check"><input type="checkbox" name="marketing_opt_in"> <span>{{ac.marketing}}</span></label>
              <button class="btn" type="submit">{{ac.save}}</button>
            </form>
          </section>
          <section class="dash__sec" id="sicurezza"><h3>{{ac.s.security}}</h3>
            <div class="sec-block" data-pw-block>
              <h4>{{ac.changePw}}</h4>
              <form class="form form--inline" data-form="changepw" novalidate>
                <div class="field"><label for="c-pw">{{ac.newPw}}</label><input id="c-pw" name="password" type="password" autocomplete="new-password" minlength="10" required></div>
                <button class="btn btn--ghost" type="submit">{{ac.savePw}}</button>
              </form>
            </div>
            <p class="muted" data-google-note hidden>{{ac.googleAccount}}</p>
            <div class="sec-block">
              <h4>{{ac.mfa}}</h4>
              <p class="muted" data-mfa-status></p>
              <div data-mfa-setup hidden>
                <p>{{ac.mfaScan}}</p>
                <div class="mfa-qr" data-mfa-qr></div>
                <p class="small">{{ac.mfaSecret}} <code data-mfa-secret></code></p>
                <form class="form form--inline" data-form="mfaenroll" novalidate>
                  <div class="field"><label for="e-code">{{ac.code}}</label><input id="e-code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></div>
                  <button class="btn" type="submit">{{ac.verify}}</button>
                </form>
              </div>
              <button type="button" class="btn btn--ghost btn--sm" data-mfa-toggle></button>
            </div>
            <div class="sec-block"><button type="button" class="btn btn--ghost btn--sm" data-logout-all>{{ac.logoutAll}}</button></div>
          </section>
          <section class="dash__sec" id="privacy"><h3>{{ac.s.privacy}}</h3>
            <div class="sec-block"><h4>{{ac.export}}</h4><p class="muted">{{ac.exportP}}</p><button type="button" class="btn btn--ghost btn--sm" data-export>{{ac.export}}</button></div>
            <div class="sec-block sec-block--danger"><h4>{{ac.delete}}</h4><p class="muted">{{ac.deleteP}}</p>
              <form class="form form--inline" data-form="delete" novalidate>
                <div class="field"><label for="d-word" data-delete-label></label><input id="d-word" name="word" autocomplete="off" required></div>
                <button class="btn btn--danger" type="submit">{{ac.delete}}</button>
              </form>
            </div>
          </section>
          <div class="auth__msg" data-dash-msg aria-live="polite"></div>
        </div>
      </div>
    </section>""", scripts=AUTH + ["account.js"])


# ================= PANEL DE LA BODEGA =================
page("bodega.html", "bodega", page_hero("bo.crumb", "bo.h1", "bo.sub", emblem=False) + """
    <section class="section section--tight-top">
      <div class="wrap" data-bodega>
        <p class="muted" data-bview="loading">{{ac.loading}}</p>
        <div class="notice" data-bview="login" hidden><p>{{bo.login}}</p><a class="btn btn--sm" href="account.html">{{ac.login}}</a></div>
        <div class="notice notice--err" data-bview="forbidden" hidden><p>{{bo.forbidden}}</p><p class="small muted">{{bo.noWinery}}</p></div>
        <div data-bview="panel" hidden>
          <div class="notice" data-mfa-warn hidden><p>{{bo.mfa}}</p></div>
          <div class="kpis" data-kpis></div>
          <div class="bo-tabs" role="tablist">
            <button type="button" role="tab" data-btab="orders" aria-selected="true">{{bo.t.orders}}</button>
            <button type="button" role="tab" data-btab="visits" aria-selected="false">{{bo.t.visits}}</button>
            <button type="button" role="tab" data-btab="club" aria-selected="false">{{bo.t.club}}</button>
            <button type="button" role="tab" data-btab="log" aria-selected="false">{{bo.t.log}}</button>
          </div>
          <div class="bo-tools">
            <label class="sr-only" for="bo-q">{{bo.search}}</label><input id="bo-q" type="search" placeholder="[[bo.search]]" data-bq>
            <label class="sr-only" for="bo-f">{{bo.filter}}</label><select id="bo-f" data-bf></select>
            <button type="button" class="btn btn--ghost btn--sm" data-brefresh>{{bo.refresh}}</button>
            <button type="button" class="btn btn--ghost btn--sm" data-bexport>{{bo.export}}</button>
          </div>
          <div data-bpanel="orders"></div>
          <div data-bpanel="visits" hidden></div>
          <div data-bpanel="club" hidden></div>
          <div data-bpanel="log" hidden></div>
        </div>
      </div>
    </section>""", scripts=AUTH + ["bodega.js"])

# ================= RAÍZ: redirección =================
with open(f"{OUT}/index.html", "w", encoding="utf-8") as f:
    f.write('''<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Scopone | Montalcino</title>
  <meta name="robots" content="noindex, nofollow">
  <link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
  <link rel="alternate" hreflang="it" href="''' + BASE + '''it/">
  <link rel="alternate" hreflang="es" href="''' + BASE + '''es/">
  <link rel="alternate" hreflang="en" href="''' + BASE + '''en/">
  <script>
    // Italiano por defecto; si el visitante ya eligió otro idioma, se respeta.
    // ?p=brunello-2018 (código QR de la etiqueta) abre directamente esa página.
    (function () {
      var l = "it"; try { var s = localStorage.getItem("scopone_lang"); if (s === "es" || s === "en") l = s; } catch (e) {}
      var p = new URLSearchParams(location.search).get("p");
      var pages = { "brunello-2018": "brunello-2018.html", "vini": "vinos.html", "club": "club.html" };
      var target = (p && pages[p]) ? pages[p] : (p ? "vinos.html#" + encodeURIComponent(p) : "index.html");
      location.replace(l + "/" + target);
    })();
  </script>
  <style>body{font-family:system-ui,sans-serif;background:#FBFAF8;color:#3A271C;display:grid;place-items:center;min-height:100vh;margin:0}a{color:#6B4730;margin:0 .5rem}</style>
</head>
<body>
  <p><a href="it/">Italiano</a><a href="es/">Español</a><a href="en/">English</a></p>
</body>
</html>
''')

# ================= DICCIONARIO =================
d = {k: dict(zip(LANGS, v)) for k, v in S.items()}
with open(f"{OUT}/js/i18n.js", "w", encoding="utf-8") as f:
    f.write("/* Textos de la web en italiano (principal), español e inglés. Generado: cada clave tiene it / es / en. */\n")
    f.write("window.SCOPONE_I18N = " + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("ok", len(S), "keys")
