# Scopone · Montalcino — sitio web (prototipo)

Prototipo de la web de la bodega Scopone (Montalcino). HTML, CSS y JavaScript sin dependencias
de compilación: se publica tal cual en GitHub Pages.

Ver en línea: https://treird.github.io/vinero-pagina/

## Idiomas y URLs
Cada idioma tiene sus propias páginas, para que Google las indexe por separado:

```
/it/   italiano (principal)      /es/   español      /en/   English
```

La raíz (`index.html`) redirige a `/it/`, o al idioma que el visitante eligió antes.
`?p=brunello-2018` en la raíz abre esa página directamente (lo usa el QR de la contraetiqueta).

## Páginas (en cada idioma)
| Archivo | Sección |
|---|---|
| `index.html` | Portada: fotos que se funden, emblema 3D, tres horizontes, Brunello destacado, mapa, club, diario |
| `historia.html` | Territorio, origen del nombre, historia y equipo |
| `vinedos.html` | Viñedos, mapa interactivo de parcelas, el año en la viña, método |
| `vinos.html` | Fichas con botella giratoria (contraetiqueta con QR), perfil de cata y maridajes |
| `brunello-2018.html` | Historia de la primera añada, contada con scroll |
| `hospitalidad.html` | Reserva de visitas con calendario, horas y pago (simulado) |
| `club.html` | Club "Amici di Scopone" con niveles e inscripción |
| `diario.html` | Noticias, eventos y prensa |
| `tienda.html`, `checkout.html`, `pedido.html` | Tienda, compra y seguimiento de pedidos |
| `contacto.html` | Contacto, mapa real con enlace a Google Maps, envíos |
| `account.html` | Cuentas: acceso con Google o email, pedidos, visitas, club, datos, 2FA, exportar y borrar |
| `bodega.html` | Panel de la bodega (solo rol *winery*): pedidos, pagos, visitas, socios, CSV, registro de actividad |
| `cookie.html` | Política de cookies y privacidad (borrador) |
| `creditos.html` | Autores y licencias de las fotos |

## Estructura
```
css/style.css       base, temas día/noche, móvil
css/features.css    funciones nuevas (Bodoni, papel y oro, transiciones, mapa, reservas, club, cookies…)
js/i18n.js          todos los textos en it / es / en
js/data.js          vinos, precios, maridajes, experiencias y coordenadas
js/qr.js            códigos QR de cada vino (generados)
js/theme.js         día/noche: lluvia de uvas, destello lunar, automático según la hora de Montalcino
js/main.js          cabecera, menú, carrito, botella giratoria, botella al carrito, transiciones
js/consent.js       aviso de cookies por categorías (pautas del Garante)
js/weather.js       hora y tiempo en Montalcino (Open-Meteo, solo con consentimiento)
js/map.js           mapa OpenStreetMap con Leaflet (solo con consentimiento)
js/booking.js       calendario de reservas
js/parcels.js       mapa de parcelas
js/club.js          inscripción al club
js/config.js        URL y clave publicable de Supabase
js/auth.js          cliente de Supabase compartido
js/account.js       página de cuenta
js/bodega.js        panel de la bodega
supabase/schema.sql tablas, reglas RLS, funciones y triggers de la base de datos
supabase/functions/ Edge Functions de pago: create-checkout y stripe-webhook (Stripe)
supabase/templates/ correos de acceso con diseño Scopone en it / es / en
docs/               diagrama de la base de datos
assets/fonts/       Bodoni Moda, Hanken Grotesk, Great Vibes (OFL), alojadas en la web
assets/img/         fotos de Wikimedia Commons con licencia libre (ver creditos.html)
assets/vendor/      Leaflet 1.9.4
sw.js, manifest     app instalable y funcionamiento sin conexión
```

## Cuentas, pagos y base de datos
- [CONFIGURAR-CUENTAS.md](CONFIGURAR-CUENTAS.md): pasos en Supabase, Google Cloud, Cloudflare Turnstile y Stripe, y qué protege cada capa.
- [GUIA-BASE-DE-DATOS.md](GUIA-BASE-DE-DATOS.md): qué guarda cada tabla, diagrama, dónde verlo en el panel de Supabase y consultas útiles.

## Pendiente para la versión final
- Sustituir las fotos de archivo por fotos de la finca (y quitar los créditos que ya no se usen).
- Confirmar con la bodega precios, añada del Rosso, uvas del Rimani, perfiles de cata, plano real de parcelas,
  precios de visitas y niveles del club.
- Backend real: pagos (Stripe/PayPal), emails, panel para la bodega (pedidos, reservas, socios).
- Venta de vino a otros países de la UE: impuestos especiales (accise) del destino y verificación de edad en la entrega.
- Revisión legal de la política de cookies y privacidad.
- Quitar `noindex` al publicar en el dominio definitivo.

Diseño y desarrollo: HUEZCORP.

## Editar textos
Los textos de las páginas están en `tools/strings.py` y `tools/strings2.py` (clave: italiano, español, inglés).
Después de editarlos, ejecuta `python3 tools/build.py` para regenerar las tres versiones y `js/i18n.js`.
