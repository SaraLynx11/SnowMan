# Álbum navideño 2026

123 tarjetas en once categorías: 75 se encuentran en brillitos fijos y 48 se entregan por victorias en minijuegos. Las 43 originales conservan su identificador; 32 de las 80 incorporadas pasan a ser descubrimientos de escenario. Las partidas repetidas del salón también sirven para conseguir las 48 restantes. Las derrotas y abandonos no entregan tarjetas. Cada recompensa es nueva hasta agotar ese lote y queda guardada inmediatamente, antes de mostrar su imagen.

En el exterior se reubicaron Grinch 7, Dragon Ball 1, One Piece 1 y Pokémon 1 fuera del árbol principal. Las coordenadas son fijas y dejan libre la zona de sus ramas para los adornos de deseos; las tarjetas ya encontradas siguen guardadas.

La Disney 9 está en el árbol del lado izquierdo de la primera casa (Donald), siempre en el mismo lugar. Ya no forma parte del sorteo de minijuegos. Si alguien ya ganó una de las tarjetas trasladadas a los escenarios, la conserva y el brillito figura como encontrado. Los 32 nuevos puntos están repartidos entre la aldea y las cinco casas: 6, 6, 5, 5, 5 y 5 respectivamente.

| Categoría | Ocultas | Por minijuegos | Total |
| --- | ---: | ---: | ---: |
| Disney | 9 | 0 | 9 |
| El Grinch | 9 | 0 | 9 |
| El Extraño mundo de Jack | 11 | 4 | 15 |
| Winnie Pooh | 4 | 0 | 4 |
| Harry Potter | 6 | 0 | 6 |
| Especiales | 11 | 1 | 12 |
| Avatar | 5 | 8 | 13 |
| Dragon Ball | 5 | 8 | 13 |
| One Piece | 5 | 8 | 13 |
| Pokémon | 5 | 11 | 16 |
| Studio Ghibli | 5 | 8 | 13 |

Las imágenes nuevas están en `assets/images/cards/`, en WebP, con resolución y proporción originales y sin metadatos EXIF. El catálogo guarda únicamente rutas relativas. La numeración de Ghibli conserva los números recibidos: la carpeta no incluía el 11. Los grupos ya existentes agregan las nuevas al final de su numeración.

En un reto del calendario, primero se acepta el regalo y después aparece la tarjeta ganada. En una partida del salón aparece al terminar. El botón Continuar cierra la tarjeta, que ya está guardada.

Completar cualquier categoría produce una lluvia de objetos navideños desde todo el ancho de la pantalla, con brillos y destellos distribuidos y un mensaje con su nombre. El mismo efecto acompaña al regalo principal y al canje confirmado de su rol. Se registra dentro de la misma clave local del álbum (`navidad4-cards-v3`), sin agregar información personal ni solicitudes de red. Reabrir las tarjetas o recargar la página no repite el festejo. La edición publicada no expone controles de reinicio. Las categorías completas antiguas migran sin festejos repetidos; las que se ampliaron requieren conseguir las nuevas tarjetas.

Los destellos usan CSS y se pausan detrás de los diálogos. Las animaciones respetan el ajuste de movimiento de la página y la preferencia de movimiento reducido del dispositivo. Los bastones decorativos no interceptan clics ni toques.

Para reimportar una carpeta con la misma estructura: `python tools/import-album.py RUTA_DE_LA_CARPETA`. No se guardan las rutas originales. El importador conserva los 43 recursos originales y vuelve a generar las 80 incorporadas. Su campo `source` indica el origen de importación; las ubicaciones de `js/cards/core.js` determinan cuáles se encuentran en escenarios y se excluyen de las recompensas de juegos. Si cambia la cantidad de tarjetas por grupo, actualizar también los conteos y sus pruebas.

Validación: `node tools/check.mjs`. Preparación de archivos públicos: `node tools/build-public.mjs`.
