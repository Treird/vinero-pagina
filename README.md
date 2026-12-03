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
css/style.css     estilos y paleta (variables al inicio)
js/data.js        catálogo de vinos y precios
js/main.js        cabecera, pie, emblema 3D, botellas SVG, carrito, aviso de edad
js/orders.js      checkout y seguimiento de pedidos
assets/img/       fotografías
```

## Pendiente para la versión final
- Confirmar con la bodega referencias, añadas y precios (solo el Brunello 2018 está confirmado).
- Fotografías en alta resolución y logo original en vectorial (SVG).
- Backend para pedidos reales: pago (Stripe/PayPal), emails y panel para que la bodega cambie el estado de los envíos. Ahora los pedidos se guardan en el navegador.
- Versiones en italiano e inglés.
- Quitar `noindex` al publicar en el dominio definitivo.

Diseño y desarrollo: HUEZCORP.
