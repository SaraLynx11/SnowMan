# Estado actual

La URL pública ya está configurada en el formulario. Para este dominio, publicar la raíz del proyecto completo usando `vercel.json` y `api/reclamar.js`; ver `../../docs/CONECTAR-VERCEL.md`. No se ha realizado un despliegue desde esta sesión.

# Integración de Discord preparada

No se publicó nada ni se configuraron credenciales. El formulario local está habilitado; el canje real requiere que la función esté publicada y activada en el alojamiento. La página, imágenes, canciones, álbum y minijuegos siguen en un único HTML descargable.

La asignación del rol se ejecuta en esta función de servidor, no en el HTML. Para asignar un rol se necesita el permiso `MANAGE_ROLES`; el rol del bot debe estar por encima del rol que entregará. Referencias oficiales: [asignar un rol](https://docs.discord.com/developers/resources/guild#add-guild-member-role) y [jerarquía de permisos](https://docs.discord.com/developers/topics/permissions#permission-hierarchy).

## Qué se conservó

Los tres archivos suministrados en la carpeta original no se modificaron. `lib/asignar-rol.js` es una copia exacta de la función recibida. `api/reclamar.js` agrega la preparación para peticiones desde un archivo descargado, la activación explícita y la fecha del evento. La página original de ejemplo no reemplaza tu diseño.

## Para conectarlo más adelante

1. Publicar **esta carpeta** como proyecto de funciones de Vercel, o adaptar el mismo manejador al servidor del bot. La ruta pública será `/api/reclamar`. No publicar archivos `.env` ni entregar esta carpeta a los visitantes.
2. Configurar únicamente en el alojamiento las variables `DISCORD_TOKEN`, `GUILD_ID` y `ROLE_ID`. El archivo `.env.example` tiene los nombres y valores vacíos; no contiene ninguna credencial ni ID.
3. Mantener `ALLOWED_ORIGINS=null` si los visitantes abren el HTML descargado. Si se usa además un sitio web, añadir su origen exacto separado por comas. CORS no sustituye a la autenticación.
4. Activar `DISCORD_CLAIMS_ENABLED=true` al tener configurado el rol del evento. El canje anticipado está habilitado temporalmente para pruebas. Para restaurar el bloqueo del **24 de diciembre de 2026 a las 00:00 de Argentina**, cambiar `ALLOW_EARLY_CLAIMS_FOR_TESTING` a `false` en `api/reclamar.js` de esta carpeta y volver a desplegar. No recibe ni confía en fechas o roles enviados desde la página.
5. La dirección ya configurada es `https://navidad2026-tau.vercel.app/api/reclamar`. Para usar otra dirección, poner únicamente la **URL pública HTTPS de la función** en `js/discord/claim.js`, propiedad `endpoint`, y autorizar esa misma URL en `connect-src` dentro de la política de seguridad de `index.html`. Esta versión no necesita reconstrucción. No se colocan allí tokens ni IDs fijos.

Para los visitantes se sigue compartiendo la carpeta pública con `index.html`, `css`, `js` y `assets`. Reclamar el rol requerirá Internet. La URL de la función será visible en el código y en las solicitudes, por lo que no debe contener contraseñas ni claves.

## Comportamiento

- El formulario aparece solo en el premio navideño del regalo principal. Los demás premios se conservan.
- Solo se transmite `{ userId }`, mediante POST JSON; el ID se mantiene como texto para conservar todos sus dígitos.
- El ID ingresado no se guarda en el HTML ni en el almacenamiento del navegador. No se envían el nombre del visitante, su colección ni sus tarjetas.
- No hay modo de éxito simulado. Solo se confirma cuando la función devuelve `{ ok: true }`. Si ya tenía el rol, se informa sin volver a otorgarlo.
- Los errores de conexión, los ID inválidos y las respuestas no confirmadas permiten reintentar. No borran el premio ni el progreso.
- El servidor elige el único rol desde su configuración privada; no acepta un `roleId` del visitante.

El flujo recibido permite introducir un ID, pero eso **no autentica a su titular**. Úsalo para el rol cosmético del evento, sin permisos administrativos ni acceso privado. Si se necesita verificar que quien reclama sea dueño de la cuenta, corresponde agregar el acceso con [OAuth2 de Discord](https://docs.discord.com/developers/topics/oauth2), no confiar únicamente en el número escrito. Esa autenticación no se ha agregado a esta preparación.

## Verificación realizada

Se probaron validación, fechas, CORS, doble envío, rol ya existente, errores, cancelación y expiración. Todas las llamadas a Discord fueron simuladas en pruebas: no se usó un token real ni se asignó ningún rol real.
