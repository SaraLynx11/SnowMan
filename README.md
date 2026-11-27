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
js/core.js                  Premios, fechas y modo de prueba
js/audio.js                 Música y volumen
js/games/                   Los ocho tipos de minijuego
js/cards/                   Álbum y tarjetas ocultas
js/discord/                 Formulario preparado para Discord
js/reset.js                 Reinicio del visitante
assets/images/              Fondos, regalos, memes y tarjetas
assets/audio/               Las seis canciones
server/discord/             Función del bot, todavía sin configurar
tests/                      Pruebas de las funciones
tools/                      Servidor y verificación del proyecto
docs/importacion.json       Registro de integridad de los recursos
```

## Funcionamiento conservado

- Los mismos cinco interiores, sus animaciones y los efectos del exterior.
- 25 regalos en total, con el principal habilitado en modo de prueba.
- Los ocho tipos de minijuego, sus reintentos y los 15 regalos con reto.
- El álbum con 43 tarjetas y sus ubicaciones fijas.
- Las seis canciones por escenario y el control de volumen.
- El ingreso con nombre y el botón **Reiniciar página**, que vuelve a comenzar con regalos y álbum vacíos.

El progreso se guarda en el navegador. Una ubicación diferente, otro navegador o un puerto distinto pueden tener una colección independiente de la que estaba en el HTML anterior.

Las animaciones conservan sus fotogramas y duración: los archivos se extrajeron sin recomprimir. Los fondos animados están en formato WebP.

En celulares, el escenario se recorre horizontalmente deslizando el dedo. La música muestra un único icono: al tocarlo se despliegan el volumen y el botón de silencio; al volver a tocarlo o tocar fuera se cierra. Los minijuegos adaptan sus tableros a la altura disponible y mantienen los botones de salida y reintento fuera del tablero. Al girar el dispositivo, la cámara conserva la posición relativa dentro del escenario.

El reto de pelota es **Rompehielos navideño**: tres niveles, 49 bloques en total y tres vidas iniciales. Cada nivel aumenta la velocidad, reduce la barra y agrega hielo resistente. Los bloques verdes pueden dar barra ancha, escudo o una vida; los violetas pueden reducir la barra o soltar un copo gigante que ocupa casi la mitad del tablero y quita una vida al tocarla. El regalo se entrega al superar los tres niveles. Perder permite reintentar inmediatamente desde el primero.

## Discord

El formulario ya tiene configurada la URL pública de la API y permite escribir. No hay token ni IDs fijos de Discord en los archivos públicos. La entrega real requiere publicar la función y tener configuradas las variables privadas del bot en Vercel. Ver docs/CONECTAR-VERCEL.md.

La guía está en `server/discord/LEEME.md`. El servidor local incluido entrega solo `index.html`, `css`, `js` y `assets`; no publica la carpeta del bot.

## Compartir y verificar

Compartí **la carpeta completa o un ZIP**. Enviar solo `index.html` dejaría afuera sus recursos. Esta carpeta no necesita las carpetas originales del proyecto para funcionar.

Para ejecutar las comprobaciones de archivos y funciones:

```sh
node tools/check.mjs
```

Se verifican los recursos extraídos, el inventario, las tarjetas, los ocho juegos, la música, el reinicio y la integración desactivada de Discord. Las llamadas al bot en las pruebas son simuladas.

Para publicar la página y la API juntas en Vercel, ver `docs/CONECTAR-VERCEL.md`. La compilación prepara `dist` con los archivos públicos; la función se detecta desde `api/reclamar.js`.
