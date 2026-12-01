# Edición publicada · diciembre de 2026

Hay 24 regalos comunes repartidos entre las cinco casas y un regalo principal junto al árbol exterior. Se elige cualquier regalo común cerrado, con un cupo total de uno por día entre todas las casas. El primer cupo empieza el 1 de diciembre de 2026 a las 00:00 de Argentina. Los días no usados no se acumulan. Perder o abandonar un reto no consume el cupo; permite reintentar. El salón de minijuegos sigue permitiendo partidas de los retos desbloqueados sin dar otro regalo del calendario.

El principal abre desde el 24 de diciembre de 2026 a las 00:00 de Argentina, también después de esa fecha. No consume el cupo común: el 24 se pueden abrir ambos, en cualquiera de los dos órdenes. El servidor del rol verifica esa fecha con su propio reloj. La preferencia de prueba del navegador no puede habilitar la apertura anticipada.

La nueva colección real se guarda en `navidad4-2026-release-v1`. No importa regalos abiertos en las colecciones de prueba anteriores. El álbum, los deseos, las galletitas, el nombre y los récords conservan sus claves existentes. No hay un reinicio ni un interruptor de calendario accesibles en la página. El guardado sigue siendo local al navegador y al origen.

La disponibilidad se actualiza a medianoche argentina y al volver a una pestaña. El límite común se comparte entre pestañas del mismo origen. Los regalos ya abiertos pueden volver a consultarse sin consumir otro cupo.

En escritorio, Árbol de deseos está fijo abajo a la derecha. Hasta 1000 píxeles de ancho, regalos, tarjetas, minijuegos, galletitas y deseos están en un único menú hamburguesa, con los mismos elementos e identificadores. Las opciones cerradas quedan fuera de la navegación por teclado. Escape devuelve el foco al botón del menú. Música conserva su propio icono desplegable abajo a la izquierda.

Los diálogos respetan el alto visible y las áreas seguras. Los tableros se adaptan al espacio disponible; el contenido largo puede desplazarse dentro del cartel y los controles de salir o reintentar quedan accesibles. Las pruebas funcionales cubren los once juegos y los límites exactos de fechas. Para revisar visualmente todos los juegos sin abrir regalos ni cambiar el calendario de la página real: `node tools/preview-games.mjs`, servido solo en `127.0.0.1:8879`. Ese visor de desarrollo no se copia a `dist`.

Validación: `node tools/check.mjs`. Preparación pública: `node tools/build-public.mjs`. Para aplicar la edición online hay que desplegar la carpeta actualizada y la función de `api`; generar `dist` por sí solo no modifica Vercel.
