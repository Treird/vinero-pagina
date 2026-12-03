# Scopone · Montalcino — sitio web (versión base)

Prototipo de la web de la bodega Scopone (Montalcino). HTML, CSS y JavaScript sin dependencias ni compilación.

## Páginas
| Archivo | Sección |
|---|---|
| `index.html` | Inicio: hero con emblema 3D, la finca, historia, viñedos, vinos, visitas, diario |
| `historia.html` | Territorio, origen del nombre, historia y equipo |
| `vinedos.html` | Viñedos y parcelas, método de bodega |
| `vinos.html` | Fichas de cada vino con compra |
| `hospitalidad.html` | Visitas y catas, formulario de solicitud |
| `diario.html` | Noticias, eventos y prensa |
| `tienda.html` | Tienda con carrito |
| `checkout.html` | Datos de envío y confirmación del pedido |
| `pedido.html` | Seguimiento del pedido por código |
| `contacto.html` | Contacto, mapa y envíos |

## Estructura
```
css/style.css     estilos; paleta de día y de noche en variables al inicio
js/i18n.js        todos los textos en italiano (principal), español e inglés
js/data.js        catálogo de vinos y precios (con traducciones)
js/theme.js       modo día / noche y sus animaciones (uvas y destello lunar)
js/main.js        idiomas, cabecera, menú móvil, emblema 3D, botellas SVG, carrito, aviso de edad
js/orders.js      checkout y seguimiento de pedidos
assets/img/       fotografías
```

## Idiomas
El italiano es el idioma por defecto. El visitante puede cambiar a español o inglés desde la
cabecera (escritorio), el menú (móvil) o el aviso de edad; la elección se recuerda.
Para editar un texto, busca su clave en `js/i18n.js` y cambia `it`, `es` o `en`.

## Modo día / noche
Botón de luna/sol en la cabecera. A noche: destello lunar que apaga la página. A día: lluvia
lenta de uvas que cambian de color y tiñen la página a su paso. Si el visitante tiene activado
"reducir movimiento", el cambio es instantáneo.

## Pendiente para la versión final
- Confirmar con la bodega referencias, añadas y precios (solo el Brunello 2018 está confirmado).
- Fotografías en alta resolución y logo original en vectorial (SVG).
- Backend para pedidos reales: pago (Stripe/PayPal), emails y panel para que la bodega cambie el estado de los envíos. Ahora los pedidos se guardan en el navegador.
- Quitar `noindex` al publicar en el dominio definitivo.

Diseño y desarrollo: HUEZCORP.
