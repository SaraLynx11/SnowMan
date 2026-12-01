# Árbol de deseos

Desde el escenario principal, el botón Árbol de deseos, abajo a la derecha en escritorio y dentro del menú hamburguesa en celular, abre una carta con dieciséis decoraciones para elegir. Toda su superficie, incluido el texto central, recibe el cursor y el clic como un único botón. Cada adorno guarda un deseo de hasta 800 caracteres. Hay 24 posiciones estables en las ramas del árbol; elegir otra decoración o editar el texto conserva la posición. Volver a tocar un adorno abre su carta. También se puede editar o quitar, con confirmación dentro de la página. Los brillitos coleccionables del exterior quedan fuera de las ramas para evitar superposiciones.

Los deseos se guardan exclusivamente en `navidad4-wishes-v1` del navegador. No se envían a Discord ni a ningún servidor. Recargar la página conserva los deseos. La edición publicada no muestra un botón de reinicio. El texto se muestra de forma literal mediante `textContent`, sin interpretar HTML, URLs ni scripts.

La barra inferior deja pasar los clics en su espacio vacío en todos los tamaños de pantalla. Solo los controles visibles de música y ajustes reciben eventos; así el centro del botón de deseos sigue funcionando cuando queda a la misma altura que la barra en pantallas anchas.

La carta usa un fondo de pergamino cálido y un marco de adornos. El código conserva una máscara por adorno y reutiliza sus recortes en el árbol, la selección y el borde. Las regiones de origen se midieron para conservar las bases y los lazos completos. Las pruebas verifican que ninguna de las dieciséis siluetas toque los bordes de su recorte. En archivos locales se carga el atlas desde un recurso de datos mediante `js/wishes/media.js`, generado por `tools/wish-media.mjs`, evitando restricciones de origen al leer píxeles. En la web se utiliza la imagen local normal.

El recurso seleccionado está en `assets/images/wishes/ornaments-v2.png`. Se creó con la herramienta integrada ImageGen siguiendo la imagen de referencia del usuario. El primer resultado fue descartado a favor de la segunda versión; se conserva en el historial de generación original. El archivo original de referencia no se modifica ni se enlaza desde el sitio. Las fuentes públicas no incluyen rutas del equipo.

## Prompts utilizados

Primera generación, referencia: la hoja de decoraciones suministrada. Fondo transparente.

> Create a production-ready transparent PNG sprite atlas for a Christmas wish-tree web application, using the provided image as the visual style/reference for the ornaments. A perfectly regular 4 by 4 grid of sixteen ornaments, one item per equal square cell, on a truly transparent alpha background. Each ornament must be wholly contained in its cell with at least 18% empty transparent padding on ALL four sides, fully isolated, no shadows or fragments from other objects. Preserve the warm hand-painted paper/watercolor Christmas aesthetic, cream sticker outlines and burgundy, forest green and muted gold palette. Row 1 left to right: red striped round hanging bauble; flat golden five pointed hanging star; burgundy ribbon bow; holly leaves and red berries. Row 2: gold bell with burgundy bow; round green wreath with red bow; ivory lit candle on a small brown stand; green striped round hanging bauble. Row 3: decorated green Christmas fir tree; brown spool of burgundy thread; cream snowflake ornament; red-white candy cane with green bow. Row 4: green gift box with red ribbon; red Christmas stocking with cream cuff and holly; faceted golden eight pointed hanging star; cream round hanging bauble decorated with holly. Everything isolated, crisp complete edges, no border or grid lines. No text, no letters, no signature, no watermark. The sixteen regular cell centers must be exactly at 12.5%,37.5%,62.5%,87.5% in both axes. All cells same size. No extra objects.

Segunda generación seleccionada, referencia: primer resultado. Fondo transparente.

> Clean up this exact sixteen-ornament 4x4 sprite atlas for a web app. Preserve the same sixteen designs, same order, same warm Christmas colors. Remove EVERY stray background speck, mottled pixel, yellow/white fleck or ghost outside each ornament. The entire background and generous space between ornaments must be perfectly empty transparent alpha=0. Make all outlines crisp, fully closed, clean cream sticker contours. Any watercolor texture must remain INSIDE the ornament silhouette only, never outside. Perfect equal 4x4 grid, all sixteen complete ornaments must fit fully inside their own cell, centered with generous 15% transparent padding on every side. No object touches or crosses a cell boundary. No ornaments cut off at the bottom or any edge. No additional stars, particles or decorations in gaps. No text or watermark. Transparent production sprite sheet, clean solid edges.

## Otros cambios visuales

La descarga de galletitas conserva su PNG y su cartel de madera personalizado; se elimina únicamente el banner adicional de la página. Los nuevos colores de glasé y su brillo forman parte del lienzo y del PNG.

El premio usa un diálogo exterior transparente con un panel interior que se desplaza. Los bastones son hermanos del panel, quedan fuera de su borde y se reflejan para apuntar hacia los lados exteriores. Son más grandes, quedan al 32% de la altura y tienen una inclinación de 24 grados; el tamaño y la separación se adaptan a celular. El contenido y el formulario de Discord conservan sus identificadores e integración. El festejo es una lluvia de objetos con destellos por toda la pantalla; el fondo del premio tiene un brillo ambiental suave.

Validación: `node tools/check.mjs`. Salida pública: `node tools/build-public.mjs`. No se ha publicado automáticamente.
