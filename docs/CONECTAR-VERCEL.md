# Conectar el dominio publicado

Dominio confirmado: https://navidad2026-tau.vercel.app/

Al revisar el sitio, la página cargaba pero `/api/reclamar` devolvía 404. Los cambios locales habilitan el campo y preparan la función para publicarla en ese mismo proyecto.

## Actualizar Vercel

1. Subir los cambios de esta carpeta al repositorio conectado con Vercel. La raíz del proyecto debe ser la carpeta que contiene `index.html`, `vercel.json`, `package.json` y `api`.
2. Ejecutar una nueva implementación. `vercel.json` indica el comando `node tools/build-public.mjs` y la salida `dist`. La carpeta `api` queda en la raíz para que Vercel detecte la función.
3. Conservar las credenciales privadas del bot en las variables de entorno del alojamiento. Verificar `DISCORD_CLAIMS_ENABLED=true` y `ALLOWED_ORIGINS=null,https://navidad2026-tau.vercel.app`. No copiar tokens ni IDs al HTML o a JavaScript público.
4. Abrir https://navidad2026-tau.vercel.app/api/reclamar en una pestaña. Una función bien publicada responde **405, Método no permitido**, porque esa apertura hace GET y el canje requiere POST. No debería devolver 404. Esta comprobación no asigna roles.
5. Recargar la página publicada. El campo y el botón del rol navideño estarán habilitados. Solo se envía una solicitud al pulsar Asignar mi rol.

El canje anticipado está desactivado. La función verifica su propio reloj y rechaza solicitudes anteriores al **24 de diciembre de 2026 a las 00:00 de Argentina**, incluso si se modifica la fecha del navegador. Es necesario desplegar también el cambio de `server/discord/api/reclamar.js`, manteniendo las credenciales existentes en Vercel.

Si se usa Live Server para reclamar, agregar su origen exacto a `ALLOWED_ORIGINS`. El servidor local de este proyecto muestra la página; la API del bot se ejecuta en Vercel.

Los archivos privados del bot, las pruebas y las herramientas no se copian a la salida pública. No se publicó ningún cambio desde esta sesión ni se asignó ningún rol real.

Referencia: [funciones Node de Vercel en la carpeta api](https://vercel.com/docs/functions/runtimes/node-js#create-a-nodejs-function-in-api).
