# Salón de minijuegos

Once juegos distribuidos entre los quince regalos con reto. Descubrir un reto desbloquea su juego en el salón, aunque todavía falte ganarlo. Una victoria en el salón suma puntos y una tarjeta nueva sin entregar otro regalo del calendario. Cada partida completa ganada puede entregar una de las 48 tarjetas reservadas a minijuegos, sin duplicados; ganar un nivel intermedio no entrega tarjeta. Otras 75 tarjetas están en brillitos fijos, incluidas las 43 ubicaciones originales. Ver `ALBUM-2026.md`.

| Juego | Niveles | Progresión |
| --- | --- | --- |
| Atrapá los paquetes | 3 | 14, 20 y 26 objetivos desde el borde superior; hasta diez escapes por nivel |
| Memoria navideña | 3 | 6, 8 y 10 pares |
| Encendé las luces | 3 | 16, 24 y 32 aciertos; apagarse no penaliza, una luz incorrecta resta un segundo |
| Seguí la secuencia | 3 | 4, 5 y 6 rondas; secuencias más largas |
| Ordená los paquetes | 3 | 12, 16 y 20 números mezclados |
| El adorno diferente | 3 | 10, 14 y 18 búsquedas en tableros crecientes |
| Rompehielos navideño | 3 | 49 bloques, dos vidas iniciales, barra más chica y pelota más rápida |
| Defendé la Navidad | 3 | Oleadas de 12, 20 y 24 enemigos; disparo automático, el jugador solo mueve la nave |
| Cartas bajo la nieve | 5 | Árbol, muñeco y gorro; más cartas y mezclas rápidas |
| El regalo en la oscuridad | 5 | 35 a 99 objetos y una linterna cada vez más chica |
| Duelo de nieve | 5 | 5 a 9 devoluciones por nivel; tocar directamente el copo del lado del jugador, sin círculo |

Los puntos se liquidan al terminar una partida, también si termina en derrota: hasta 600 por objetivos logrados, 400 por victoria y hasta 400 de bonificación por tiempo. Abandonar la partida no acredita puntos. Los récords son personales y locales; no hay clasificación en línea ni conexión con el saldo de Kick. El estado usa una única clave de almacenamiento propia, incluida en el reinicio del visitante.

Los regalos empiezan escalonados desde arriba y el contador de escapados se muestra durante el reto. En las luces, la derrota ocurre únicamente al agotarse el tiempo; hay 180 ms de tolerancia al cambio de luz para no castigar un toque en el instante de la transición. El duelo recibe el toque al apoyar el dedo, conserva la posición del copo al devolverlo y mantiene un margen táctil invisible; tocar temprano o fuera del copo no quita vidas. La vida se pierde si cae sin devolverlo.

Las colecciones anteriores conservan sus regalos y tarjetas. Los retos presentes en regalos ya abiertos se incorporan al salón, incluyendo la correspondencia anterior de ocho juegos.

La animación grande del rol se dispara únicamente tras recibir una confirmación JSON válida de la API. No se probó con un bot real ni se envió un ID real. La pequeña celebración al abrir el regalo se mantiene aparte. La animación respeta el ajuste de movimiento; los efectos no interceptan toques.

## Imágenes

Se generó una única hoja de sprites transparente con la herramienta integrada **image_gen**, tomando los dibujos suministrados como referencia. No hay dependencias de Internet para los gráficos. Archivo final: `assets/images/arcade/christmas-atlas.png`. Se utiliza por recortes al dibujar y por posiciones CSS, sin generar copias por cada objeto.

Prompt utilizado:

> Use case: compositing / background-extraction. Asset type: a SINGLE production pixel-art sprite atlas for a Christmas browser arcade. Use the five attached artworks plus the two described simple objects as edit targets; preserve each subject, silhouette, colors and chunky pixel-art character closely. Remove plain white or black backgrounds and use real transparent alpha. Create one wide atlas in an exact 4-column by 2-row equal-cell grid, with transparent padding. Top row: rectangular cyan crystalline ice brick; turquoise and violet six-arm snowflake; Santa hat; decorated Christmas tree. Bottom row: cute snowman; red and white candy cane with bow; red gift with green ribbon; empty transparent cell. Center each object in its cell. Crisp blocky pixel edges, no labels, writing, scenery, white panels or checkerboard. Preserve transparent holes around the cane and inside the snowflake.

## Comprobaciones

`node tools/check.mjs` verifica inventario, desbloqueos, puntos, récords, los once juegos, niveles completos, derrotas con puntuación parcial, pausa al ocultar la pestaña, limpieza de animaciones, canje simulado y reinicio. Las pruebas de Discord usan respuestas simuladas.

También se revisaron el menú y los juegos en pantallas verticales pequeñas y en horizontal. La publicación se realiza subiendo la carpeta completa, incluyendo los archivos nuevos, y desplegando nuevamente en Vercel.
