# Sara_Lynx Navidad 2026

Versión separada del calendario, con todo lo necesario dentro de esta carpeta. El HTML original permanece intacto.

## Abrir la página

Podés abrir `index.html` en el navegador con doble clic. Mantené las carpetas a su lado: ahora las imágenes, las canciones, los estilos y el código se cargan desde archivos locales.

Para editar en Visual Studio Code, abrí esta carpeta o el archivo `Navidad 2026.code-workspace`.

También se incluye un servidor local sin dependencias adicionales. Si tenés Node instalado, desde la terminal de esta carpeta ejecutá:

```sh
node tools/serve.mjs
```

Después abrí `http://127.0.0.1:8080/`. Para detenerlo, presioná `Ctrl+C`. Si el puerto está ocupado:

```sh
node tools/serve.mjs --port 9090
```

No hace falta instalar paquetes ni compilar la página. Si también tenés npm, `npm start` es equivalente. También podés utilizar Live Server de VS Code si ya lo tenés.

## Estructura

```text
index.html                  Página principal
css/styles.css              Todos los estilos, en su orden original
js/assets.js                Catálogo con rutas a los recursos
js/app.js                   Escenarios, regalos y controles
js/core.js                  Premios y calendario real de Argentina
js/audio.js                 Música y volumen
js/games/                   Los once tipos de minijuego
js/cards/                   Álbum y tarjetas ocultas
js/discord/                 Formulario preparado para Discord
js/navigation.js            Menú adaptable a celular
assets/images/              Fondos, regalos, memes y tarjetas
assets/audio/               Las seis canciones
server/discord/             Función del bot, todavía sin configurar
tests/                      Pruebas de las funciones
tools/                      Servidor y verificación del proyecto
docs/importacion.json       Registro de integridad de los recursos
```

## Calendario real de diciembre

No hay botones de modo de prueba ni de reinicio. La colección real usa `navidad4-2026-release-v1`, separada de las colecciones anteriores de prueba, y comienza con regalos cerrados. El álbum, los deseos, las galletitas y los récords existentes conservan sus claves. Las preferencias de prueba guardadas no permiten eludir fechas ni cupos. Cada medianoche argentina actualiza la disponibilidad, también al volver a la pestaña.

En escritorio, Árbol de deseos está fijo abajo a la derecha. En pantallas de hasta 1000 píxeles, las opciones de la derecha se reúnen en un menú hamburguesa, incluido el árbol en el exterior. Cierra al elegir una opción, tocar fuera o pulsar Escape. El sonido conserva su icono desplegable.

## Funcionamiento conservado

- Los mismos cinco interiores, sus animaciones y los efectos del exterior.
- 25 regalos en total: uno común por día desde el 1 de diciembre de 2026 y el principal desde el 24, a las 00:00 de Argentina. El principal no consume el cupo común.
- Once tipos de minijuego, sus niveles, reintentos y los 15 regalos con reto.
- El álbum tiene 133 tarjetas en doce categorías: 75 ocultas en lugares fijos y 58 de minijuegos. Los identificadores y el progreso anterior se conservan. Los brillitos del exterior dejan libre el árbol para los deseos.
- Las seis canciones por escenario y el control de volumen.
- El ingreso con nombre y el botón **Reiniciar página**, que vuelve a comenzar con regalos y álbum vacíos.

El progreso se guarda en el navegador. Una ubicación diferente, otro navegador o un puerto distinto pueden tener una colección independiente de la que estaba en el HTML anterior.

Las animaciones conservan sus fotogramas y duración: los archivos se extrajeron sin recomprimir. Los fondos animados están en formato WebP.

En celulares, el escenario se recorre horizontalmente deslizando el dedo. La música muestra un único icono: al tocarlo se despliegan el volumen y el botón de silencio; al volver a tocarlo o tocar fuera se cierra. Los minijuegos adaptan sus tableros a la altura disponible y mantienen los botones de salida y reintento fuera del tablero. Al girar el dispositivo, la cámara conserva la posición relativa dentro del escenario.

El reto de pelota es **Rompehielos navideño**: tres niveles, 49 bloques en total y dos vidas iniciales. Cada nivel aumenta la velocidad, reduce la barra y agrega hielo resistente. Los bloques verdes pueden dar barra ancha, escudo o una vida; los violetas pueden reducir la barra o soltar un copo gigante que ocupa casi la mitad del tablero y quita una vida al tocarla. El regalo se entrega al superar los tres niveles. Perder permite reintentar inmediatamente desde el primero.

El botón **Minijuegos** abre el salón con los retos descubiertos al tocar los regalos. Permite volver a jugar sin entregar otro premio. Guarda puntos acumulados, partidas y récords personales en este navegador, separados de los puntos de Kick. Los juegos de cartas mezcladas, linterna y duelo de nieve tienen cinco niveles; los demás, tres. Ver `docs/ARCADE-2026.md`.

Al confirmar la API el canje del rol aparece un festejo de bastones, árboles, muñecos, gorros, regalos y copos. Completar una categoría del álbum también dispara este festejo, una sola vez. Los premios tienen dos bastones decorativos a los costados. Los indicios de tarjetas brillan cada cinco segundos y hay destellos ligeros distribuidos por los escenarios.

Cada partida ganada entrega automáticamente una tarjeta nueva del lote de 58, también al repetir un juego desde el salón. Se guarda al ganar: cerrar su pantalla no la pierde. En los retos de regalos se muestra después de aceptar el premio. Perder o abandonar no entrega tarjeta; al agotar el lote no se duplican tarjetas. Hay 75 descubrimientos fijos de escenario, incluida Disney 9 en el árbol izquierdo de la casa de Donald. Las tarjetas ya conseguidas se conservan. Detalles en `docs/ALBUM-2026.md`.

El botón Galletitas abre un taller con el bosque suministrado, nieve y la música Main. Permite elegir entre siete bases, agregar adornos y glasé, escribir un cartel y elegir uno de los cinco muñequitos. Las creaciones y el borrador se guardan en ese navegador, con una galería para editarlas y una opción de descarga PNG. Detalles en `docs/GALLETITAS-2026.md`.

En la aldea, Árbol de deseos permite elegir uno de dieciséis adornos y escribir una carta. Se pueden guardar hasta 24 deseos, volver a leerlos desde sus adornos, editarlos y quitarlos. Se conservan en este navegador. La carta tiene papel de pergamino cálido y bordes navideños. El taller suma glasé azul, rosa y violeta con reflejos; la descarga no muestra un cartel extra. Los dos bastones del premio quedan por fuera del panel, mirando hacia afuera. Detalles en `docs/DESEOS-2026.md`.

## Discord

El formulario ya tiene configurada la URL pública de la API y permite escribir. No hay token ni IDs fijos de Discord en los archivos públicos. La entrega real requiere publicar la función y tener configuradas las variables privadas del bot en Vercel. Ver docs/CONECTAR-VERCEL.md.

La guía está en `server/discord/LEEME.md`. El servidor local incluido entrega solo `index.html`, `css`, `js` y `assets`; no publica la carpeta del bot.

## Compartir y verificar

Compartí **la carpeta completa o un ZIP**. Enviar solo `index.html` dejaría afuera sus recursos. Esta carpeta no necesita las carpetas originales del proyecto para funcionar.

Para ejecutar las comprobaciones de archivos y funciones:

```sh
node tools/check.mjs
```

Se verifican los recursos extraídos, el inventario, las tarjetas, los once juegos, los premios por victoria, las categorías completas, la música, el reinicio y la integración de Discord. Las llamadas al bot en las pruebas son simuladas.

Para publicar la página y la API juntas en Vercel, ver `docs/CONECTAR-VERCEL.md`. La compilación prepara `dist` con los archivos públicos; la función se detecta desde `api/reclamar.js`.

## Los aristogatos y compatibilidad del taller

Se agregan diez tarjetas de Los aristogatos como duodécima categoría, disponibles únicamente al ganar minijuegos. No se cambian los identificadores, recursos ni ubicaciones de las 123 tarjetas anteriores; las once hojas completas conservan su estado. El guardado usa las mismas claves y versiones. El taller usa nombres de interfaz `bakery-*` para evitar los filtros de avisos de cookies de Brave, conservando sus creaciones guardadas y sus recursos. Ver `docs/ARISTOGATOS-2026.md`.
