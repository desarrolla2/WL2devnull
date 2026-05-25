# TODO — WL2devnull

Documento de tareas pendientes para el proyecto WL2devnull.  
Escrito en castellano por ser temporal/operativo. Todo el código, comentarios y docs del proyecto van en inglés.

---

## 1. Corregir bug: `checkYouTubeSession` devuelve boolean pero popup espera objeto

**Origen:** detectado en la revisión de la tarea 03.

**Problema:** `checkYouTubeSession()` en `background.js` devuelve `res.ok` (boolean puro). El handler del mensaje lo pasa directamente con `sendResponse`. Pero `popup.js` comprueba `res?.active`, que siempre es `undefined`, por lo que el popup siempre muestra el aviso de "sign in" aunque el usuario esté autenticado en YouTube, y el botón "Clean now" siempre aparece deshabilitado.

**Fix:** cambiar el handler para envolver el boolean:
```js
checkYouTubeSession().then((active) => sendResponse({ active }));
```

---

## 2. Implementar script `npm run build` (empaquetado ZIP)

**Origen:** referenciado en tasks 06, 08 y 13 pero nunca implementado.

**Objetivo:** `npm run build` debe producir `dist/wl2devnull-<version>.zip` con los ficheros necesarios para la Chrome Web Store.

**Pasos:**

- Añadir script `build` en `package.json` usando `web-ext` o un script Node/bash que:
  - Lea la versión de `manifest.json`.
  - Copie a `dist/` sólo los ficheros que van a la CWS: `manifest.json`, `background.js`, `popup.*`, `options.*`, `icons/`, `_locales/`.
  - Genere `dist/wl2devnull-<version>.zip`.
- Verificar que `make build` y `docker compose run build` funcionan correctamente.
- Verificar que el ZIP generado no incluye `node_modules/`, `tests/`, `var/`, ni ficheros de desarrollo.

---

## 3. Actualizar URLs placeholder en todo el proyecto

**Objetivo:** reemplazar todos los placeholders de GitHub y Chrome Web Store por las URLs reales antes del lanzamiento público.

**Ficheros afectados:**

- `package.json` → `repository.url`, `bugs.url`, `homepage` (actualmente `https://github.com/<your-org>/wl2devnull`)
- `CONTRIBUTING.md` → dos enlaces con `<your-org>`
- `README.md` → badge de CI y enlace a la CWS (actualmente `yourusername/wl2devnull`)
- `.github/workflows/` → badge URL en README (ya actualizado con el fix anterior)
- `options.html` → footer link (`href="https://github.com/"`)

**Nota:** esta tarea requiere haber creado el repositorio en GitHub y, opcionalmente, la ficha en la Chrome Web Store.

La URL es https://github.com/desarrolla2/WL2devnull

---

## 4. Limpiar entradas obsoletas de `seenDates`

**Origen:** la tarea 03 introdujo `seenDates` en `chrome.storage.local` para suplir la falta de timestamps exactos en Innertube.

**Problema:** cuando un vídeo se elimina de WL (manualmente o por la extensión), su entrada en `seenDates` permanece indefinidamente, creciendo el almacenamiento sin límite.

**Pasos:**

- Al final de `runClean()`, tras eliminar los vídeos, llamar a una función `pruneSeenDates(currentVideoIds)` que reciba el array de `videoId` actualmente en WL y elimine de `seenDates` todas las claves que no estén en ese array.
- Añadir test para `pruneSeenDates` en `tests/background.test.js`.

---

## 5. Añadir lógica de migración para actualizaciones de la extensión

**Objetivo:** cuando `chrome.runtime.onInstalled` se dispara con `reason === 'update'`, aplicar las migraciones de datos necesarias en lugar de ignorar la actualización o sobreescribir el estado.

**Pasos:**

- Implementar `handleUpdate(previousVersion)` en `background.js` que compare `previousVersion` con la versión actual y ejecute migraciones incrementales.
- Primera migración: si el usuario actualiza desde una versión sin `seenDates`, inicializar la clave con `{}` en lugar de dejar que la primera ejecución rompa.
- Añadir tests para el handler de actualización.


---

## 9. Añadir badge de conteo al icono de la extensión

**Objetivo:** mostrar en el badge del icono el número de vídeos en WL, o el número eliminados en la última limpieza, para feedback inmediato sin abrir el popup.

**Pasos:**

- Usar `chrome.action.setBadgeText` y `chrome.action.setBadgeBackgroundColor` en `background.js`.
- Mostrar el conteo de WL items tras cada `fetchWLItemsViaSession()` (e.g., "87" en gris).
- Tras una limpieza, mostrar brevemente el número de eliminados (e.g., "−12" en verde) durante 5 segundos, luego volver al conteo total.
- Limpiar el badge si la extensión está desactivada.
- Añadir opción en `options.html` para activar/desactivar el badge.

---

## 10. Throttling / rate limiting para llamadas a Innertube

**Objetivo:** evitar que listas de WL muy grandes (> 200 vídeos) disparen demasiadas peticiones en poco tiempo y provoquen bloqueos temporales de la cuenta de YouTube o errores 429.

**Pasos:**

- Implementar un delay configurable entre llamadas `deleteWLItemViaSession`: e.g., 300 ms entre cada DELETE.
- Implementar backoff exponencial al recibir errores HTTP 429 o 503: esperar 2^n segundos antes de reintentar (máximo 3 reintentos).
- Exponer `deleteDelayMs` como constante en la parte superior de `background.js` para facilitar ajustes y tests.
- Añadir tests para el comportamiento de backoff (mockeando fetch para devolver 429 en las primeras llamadas).

---

## 11. Preparar ficha de Chrome Web Store

**Objetivo:** tener listos todos los assets y textos necesarios para publicar la extensión en la CWS.

**Pasos:**

- Capturar screenshots del popup y la página de opciones (tamaño requerido: 1280×800 o 640×400).
- Crear promotional tile: 440×280 px (requerido para aparecer en la store).
- Redactar descripción corta (≤ 132 caracteres) y descripción larga (≤ 16 000 caracteres) en inglés y español.
- Revisar que `manifest.json` tiene `version`, `name`, `description` y `icons` correctos.
- Generar el ZIP de producción con `npm run build` y verificar que pasa el validador de la CWS.
- Publicar en modo "unlisted" primero para pruebas antes del lanzamiento público.

---

## 13. Añadir soporte para múltiples cuentas de YouTube

**Objetivo:** permitir al usuario gestionar WL en perfiles de Chrome distintos o con múltiples cuentas de Google asociadas.

**Contexto:** actualmente la extensión usa la sesión activa del perfil de Chrome en uso. Si el usuario tiene varias cuentas, no hay forma de elegir cuál se usa.

**Pasos:**

- Investigar si Innertube permite especificar cuenta en las peticiones (cookie `SAPISID` específica por cuenta).
- Si es viable, añadir selector de cuenta en opciones que liste las cuentas de Google detectadas en el perfil.
- Si no es viable técnicamente con sesión-based auth, documentar la limitación claramente en README y CONTRIBUTING.

---

## 14. Detectar cambios en la API de Innertube automáticamente

**Objetivo:** reducir el mantenimiento manual cuando YouTube actualiza los response shapes de la Innertube API.

**Pasos:**

- Añadir un job de CI (`.github/workflows/api-health.yml`) que se ejecute en schedule semanal y:
  - Haga una petición de prueba a `youtubei/v1/browse` con credenciales de test.
  - Verifique que el response shape esperado sigue siendo válido.
  - Cree automáticamente un issue en GitHub si la respuesta no tiene las claves esperadas.
- Añadir la `clientVersion` de Innertube como constante con comentario indicando cómo actualizarla.
- Documentar en `CONTRIBUTING.md` el proceso para actualizar la integración con Innertube.

