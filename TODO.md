# TODO — WL2devnull

Documento de tareas pendientes para el proyecto WL2devnull.  
Escrito en castellano por ser temporal/operativo. Todo el código, comentarios y docs del proyecto van en inglés.

---

## 1. Traducir todo el proyecto al inglés

**Objetivo:** el proyecto debe estar completamente en inglés (código, comentarios, strings UI, docs).  
**Contexto:** actualmente hay strings en castellano en popup.html, options.html y posiblemente en background.js.

**Pasos:**

- Revisar todos los ficheros `.html`, `.js`, `.css` y `.md` del proyecto.
- Traducir al inglés cualquier texto visible (labels, placeholders, mensajes de estado, títulos).
- Traducir comentarios en el código si los hay en castellano.
- Actualizar `CLAUDE.md` para que quede explícito que todo debe estar en inglés.
- No crear archivos de i18n todavía (eso es una tarea separada — ver tarea 9).

---

## 2. Preparar el proyecto para open source

**Objetivo:** hacer el repositorio publicable en GitHub como proyecto open source.

**Pasos:**

- Añadir `LICENSE` en la raíz (usar MIT).
- Añadir `.gitignore` adecuado para Node/Chrome Extension (excluir `node_modules/`, `dist/`, `.env`, ficheros de sistema).
- Revisar que no haya credenciales, API keys ni datos personales hardcodeados en ningún fichero.
- Añadir `CONTRIBUTING.md` con instrucciones básicas para colaboradores (cómo cargar en modo desarrollo, cómo ejecutar tests, cómo hacer PR).
- Añadir `SECURITY.md` indicando cómo reportar vulnerabilidades.

---

## 3. Autenticación mediante sesión de YouTube del usuario (sin OAuth / sin API key)

**Objetivo:** eliminar la dependencia de `chrome.identity` y la YouTube Data API v3. En su lugar, usar la sesión activa del navegador para llamar a los endpoints internos de YouTube directamente.

**Contexto técnico:**

- YouTube expone endpoints internos (Innertube API) que usa su propia web. No requieren OAuth si se hacen desde el mismo navegador con la sesión iniciada.
- El endpoint relevante es `https://www.youtube.com/youtubei/v1/browse` con `playlistId=WL` para listar Watch Later, y `https://www.youtube.com/youtubei/v1/browse/edit_playlist` para eliminar items.
- Estos endpoints requieren cabeceras específicas (`X-Goog-Visitor-Id`, `X-Youtube-Client-Name`, `X-Youtube-Client-Version`, cookie de sesión) que el navegador envía automáticamente si la petición se
  origina desde una content script o service worker con los permisos adecuados.

**Pasos:**

- Investigar los endpoints exactos de Innertube que usa youtube.com para la playlist WL (inspeccionar con DevTools en Network mientras se navega a Watch Later).
- Implementar `fetchWLItemsViaSession()` en `background.js` que use `fetch` con `credentials: 'include'` hacia los endpoints de Innertube.
- Implementar `deleteWLItemViaSession(videoId)` de forma análoga.
- Reemplazar las funciones `getAuthToken`, `fetchAllWLItems` y `deletePlaylistItem` actuales por las nuevas implementaciones.
- Eliminar el scope `https://www.googleapis.com/auth/youtube` del `manifest.json` y el bloque `oauth2` si ya no es necesario.
- Añadir el permiso `https://www.youtube.com/*` en `host_permissions` del manifest si no está ya.
- Asegurarse de que el flujo de login/logout del popup sigue funcionando (o simplificarlo — si no hay OAuth, el "login" puede ser simplemente verificar que hay sesión activa navegando a youtube.com).

---

## 4. Historial de ejecuciones

**Objetivo:** guardar un log persistente de cada limpieza ejecutada para que el usuario pueda consultarlo.

**Estructura de datos:**

```js
// chrome.storage.local key: 'history'
// Array de objetos, máximo 50 entradas (rotar las más antiguas)
{
    timestamp: '2026-05-25T10:30:00Z',  // ISO 8601
            deleted
:
    12,                         // vídeos eliminados
            total
:
    87,                           // total en WL antes de limpiar
            durationMs
:
    4200,                    // tiempo que tardó la limpieza
            error
:
    null                          // string si hubo error, null si ok
}
```

**Pasos:**

- Añadir la función `appendHistory(record)` en `background.js` que lea el array actual, añada el nuevo registro al principio y recorte a 50 entradas.
- Llamar a `appendHistory` al final de `runClean()`, tanto en caso de éxito como de error.
- Mostrar el historial en `options.html` (una tabla o lista simple: fecha, eliminados, total).
- Añadir un botón "Clear history" en options que borre la clave `history` de `chrome.storage.local`.

---

## 5. Notificaciones nativas del SO

**Objetivo:** informar al usuario con una notificación del sistema tras cada limpieza automática.

**Pasos:**

- Añadir el permiso `notifications` en `manifest.json`.
- Implementar `notifyCleanResult(deleted, total)` en `background.js` usando `chrome.notifications.create()`.
    - Título: `"Watch Later cleaned"`
    - Mensaje: `"X videos removed (Y remaining)"` — o `"Nothing to remove (Y videos)"` si deleted === 0.
    - Tipo: `"basic"`, icono: `icons/icon128.png`.
- Llamar a esta función al final de `runClean()` solo si `deleted > 0` (no molestar al usuario si no se eliminó nada).
- Añadir opción en `options.html` para activar/desactivar las notificaciones (`notificationsEnabled`, default `true`).

---

## 6. Docker para tests y build

**Objetivo:** poder ejecutar los tests y generar el ZIP de distribución sin tener Node instalado localmente, usando Docker.

**Pasos:**

- Crear `Dockerfile` multi-stage:
    - Stage `deps`: imagen `node:20-alpine`, instala dependencias (`npm ci`).
    - Stage `test`: ejecuta `npm run lint` y `npm test`.
    - Stage `build`: ejecuta `npm run build` y copia el ZIP resultante a `/dist/`.
- Crear `docker-compose.yml` con dos servicios: `test` y `build`.
- Añadir en `README.md` sección "Docker" con los comandos:
  ```bash
  docker compose run test
  docker compose run build   # el ZIP queda en ./dist/
  ```
- Verificar que el `.dockerignore` excluye `node_modules/`, `dist/`, `.git/`.

---

## 7. Test suite con Vitest

**Objetivo:** cobertura unitaria de la lógica crítica (filtrado de fechas, parseo de respuestas de API, lógica de rotación de historial).

**Pasos:**

- Configurar Vitest: añadir `vitest.config.js` y dependencias en `package.json` (`vitest`, `@vitest/coverage-v8`).
- Crear stubs para las APIs de Chrome (`chrome.storage`, `chrome.alarms`, `chrome.notifications`) en `tests/setup.js`.
- Escribir tests para:
    - `filterOldVideos(items, maxDays)`: casos borde en fechas (hoy, exactamente maxDays, maxDays+1).
    - `appendHistory(record)`: que rota correctamente a 50 entradas, que añade al principio.
    - `fetchWLItemsViaSession()`: mockear `fetch`, verificar que parsea correctamente la respuesta de Innertube.
    - `deleteWLItemViaSession(videoId)`: mockear `fetch`, verificar que llama al endpoint correcto.
- Configurar script `npm test` y `npm run test:coverage` en `package.json`.
- Target de cobertura: ≥ 80 % en líneas para los módulos testeados.

---

## 8. Pipeline CI/CD con GitHub Actions

**Objetivo:** lint + tests automáticos en cada PR, y generación del ZIP en cada tag de versión.

**Pasos:**

- Crear `.github/workflows/ci.yml`:
    - Trigger: `push` a `main` y `pull_request`.
    - Jobs: `lint` (npm run lint) y `test` (npm test).
    - Node version: 20.x.
- Crear `.github/workflows/release.yml`:
    - Trigger: `push` de tags `v*.*.*`.
    - Job: `npm run build`, adjuntar el ZIP como artefacto de release en GitHub.
    - Opcional: publicar automáticamente en Chrome Web Store via su API de publicación.
- Añadir badge de estado del CI en el `README.md`.

---

## 9. Estadísticas acumuladas en el popup

**Objetivo:** mostrar al usuario un contador total de vídeos eliminados desde la instalación.

**Pasos:**

- Añadir clave `totalDeleted` en `chrome.storage.local` (inicializada a 0 en el primer uso).
- En `runClean()`, tras cada limpieza exitosa, incrementar `totalDeleted` con el número de vídeos eliminados en esa ejecución.
- Mostrar `totalDeleted` en el popup (`popup.html` / `popup.js`) junto al estado actual.
- Formato: `"X videos cleaned since install"`.

---

## 10. Revisar CSP y cumplimiento MV3 para la Chrome Web Store

**Objetivo:** asegurar que la extensión pasa la revisión automática y manual de la CWS sin problemas de política.

**Pasos:**

- Revisar `content_security_policy` en `manifest.json`: no debe permitir `unsafe-eval` ni fuentes externas de scripts.
- Verificar que no hay llamadas a `eval()`, `Function()`, ni inyección de scripts remotos en ningún fichero.
- Añadir `web_accessible_resources` solo si hay assets que necesiten ser accesibles desde páginas de YouTube (actualmente no debería ser necesario).
- Revisar los permisos declarados en el manifest: solicitar solo los estrictamente necesarios (la CWS rechaza permisos no justificados).
- Leer las políticas de la Chrome Web Store y verificar que la extensión las cumple, especialmente en lo relativo a datos de usuario y permisos amplios.

---

## 11. Generar `.gitignore`

**Objetivo:** crear un `.gitignore` adecuado para el proyecto que evite subir artefactos generados, dependencias y logs, pero que preserve la estructura de directorios necesaria en el repositorio.

**Pasos:**

- Crear `.gitignore` en la raíz con al menos las siguientes exclusiones:
    - `node_modules/`
    - `dist/`
    - `*.zip`
    - `.env`
    - `*.log`
    - `var/log/*`
    - Ficheros de sistema: `.DS_Store`, `Thumbs.db`
    - Ficheros de IDEs: `.idea/`, `.vscode/` (salvo `.vscode/extensions.json` si se quiere compartir)
- Añadir un fichero `var/log/.gitkeep` vacío para que la carpeta `var/log/` quede registrada en el repositorio aunque su contenido esté ignorado.
- Verificar con `git status` tras el commit inicial que ningún artefacto no deseado aparece como untracked.

---

## 12. README

**Objetivo:** documentación clara para usuarios finales y para desarrolladores que quieran contribuir.

**Secciones mínimas:**

- Descripción breve del proyecto y qué problema resuelve.
- Screenshot o GIF del popup en funcionamiento.
- Instalación desde la Chrome Web Store (enlace cuando esté publicada).
- Instalación en modo desarrollador (cargar extensión sin empaquetar).
- Configuración (qué ajustes hay disponibles y qué hacen).
- Cómo contribuir (remitir a `CONTRIBUTING.md`).
- Licencia.
- Badge de CI.

---

## 13. Makefile

**Objetivo:** crear un `Makefile` en la raíz del proyecto con los targets más habituales, para que cualquier colaborador pueda ejecutar tareas comunes sin memorizar los comandos exactos de npm o Docker.

**Targets mínimos:**

- `make install` — instala dependencias (`npm ci`)
- `make lint` — ejecuta el linter (`npm run lint`)
- `make test` — ejecuta los tests (`npm test`)
- `make coverage` — ejecuta tests con cobertura (`npm run test:coverage`)
- `make build` — genera el ZIP de distribución (`npm run build`)
- `make docker-test` — ejecuta tests en Docker (`docker compose run test`)
- `make docker-build` — genera el ZIP mediante Docker (`docker compose run build`)
- `make clean` — elimina `dist/`, `node_modules/` y artefactos generados

**Notas:**

- Añadir `.PHONY` para todos los targets que no generen ficheros.
- Incluir un target `help` por defecto (sin argumentos) que liste los targets disponibles con una descripción breve.
- El Makefile debe funcionar tanto en Linux como en macOS (evitar bash-isms no portables).

---

## 14. Localización i18n (inglés + español)

**Objetivo:** que la extensión esté disponible en inglés y español en la Chrome Web Store.

**Pasos:**

- Crear `_locales/en/messages.json` con todas las strings de la UI.
- Crear `_locales/es/messages.json` con las traducciones al español.
- Reemplazar todos los strings hardcodeados en `.html` y `.js` por llamadas a `chrome.i18n.getMessage('key')`.
- Añadir `"default_locale": "en"` en `manifest.json`.
- Strings mínimas a cubrir: nombre y descripción de la extensión, todos los labels del popup y options, mensajes de estado, texto de notificaciones.
