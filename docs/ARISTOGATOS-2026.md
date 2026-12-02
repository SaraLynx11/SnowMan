# Los aristogatos y taller en Brave

La ampliación añade diez tarjetas como categoría número doce, sin cambiar las 123 entradas anteriores del catálogo. Sus números son 01–10 y sus identificadores `aristocats-01` a `aristocats-10`. Las imágenes de la carpeta proporcionada se importan completas a WebP sin pérdida, con la orientación correcta, la resolución original y sin EXIF. Sus proporciones se usan directamente en el álbum.

Las diez pertenecen al lote de recompensas de minijuegos. Ganar una partida completa, también desde el salón, entrega una tarjeta todavía no conseguida. Perder o abandonar mantiene el comportamiento anterior. Si una persona tenía las 123 anteriores, las diez victorias siguientes entregan las nuevas, sin repetidas. Quedan 75 descubrimientos de escenario y 58 recompensas por minijuegos: 133 tarjetas en total.

El progreso continúa en `navidad4-cards-v3`, versión 1, con los mismos campos `owned`, `page` y `celebrated`. La categoría se agrega al final para conservar los índices de hoja existentes. Los identificadores, la numeración, las imágenes, las ubicaciones y las categorías anteriores no se reemplazan. Las once hojas completas siguen completas; la nueva comienza en 0/10 y celebra solo al completarse. No se borra el almacenamiento de regalos, deseos, puntos ni galletitas.

El taller usaba clases como `.cookie-stage` y `.cookie-choice`, que coinciden con reglas cosméticas genéricas de [EasyList Cookie](https://secure.fanboy.co.nz/fanboy-cookiemonster.txt). Brave utiliza esta lista para [ocultar avisos de cookies](https://brave.com/privacy-updates/21-blocking-cookie-notices/). Las clases y controles de interfaz se renombran con `bakery-*` y `bakery...`; el contenido, los recursos y el guardado se mantienen. La clave sigue siendo `navidad4-cookies-v1`, y los IDs guardados `cookie-*` conservan su formato. No se requiere desactivar protecciones del navegador.

Las pruebas comparan el catálogo anterior completo y cargan guardados completos y parciales. También agotan las nuevas recompensas y comprueban que solo se festeje la nueva categoría. El visor `node tools/preview-aristocats.mjs` sirve un origen local de revisión con un álbum anterior completo, una galletita guardada y las reglas CSS que ocultaban el taller. No entra a `dist` ni cambia datos del dominio publicado.

No se modifican la lógica de animaciones de los juegos, el calendario, las fechas del principal, la música ni la API de Discord. Las huellas de esos archivos se conservan en `tests/fixtures/aristocats-scope.json` para comprobar el alcance de esta entrega.

Validación: `node tools/check.mjs`. Salida: `node tools/build-public.mjs`. Para conservar los datos de los navegadores, desplegar en el mismo dominio y proyecto del calendario real. No se ha publicado automáticamente.
