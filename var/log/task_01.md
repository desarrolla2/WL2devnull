# Task 01 — Translate everything to English

**Date:** 2026-05-25

---

## Files modified

### popup.html

| Spanish string                     | English replacement  |
|------------------------------------|----------------------|
| `Total en WL`                      | `Total in WL`        |
| `Limpiar ahora` (button text)      | `Clean now`          |
| `Configuración` (button text)      | `Settings`           |
| `Desconectar cuenta` (footer link) | `Disconnect account` |

### popup.js

| Spanish string                                              | English replacement                         |
|-------------------------------------------------------------|---------------------------------------------|
| `'Cuenta conectada correctamente.'`                         | `'Account connected successfully.'`         |
| `` `Error al conectar: ${err.message}` ``                   | `` `Connection error: ${err.message}` ``    |
| `'Cuenta desconectada.'`                                    | `'Account disconnected.'`                   |
| `'Limpiando…'` (button loading state)                       | `'Cleaning…'`                               |
| `'Necesitas conectar tu cuenta primero.'`                   | `'You need to connect your account first.'` |
| `'El plugin está desactivado en la configuración.'`         | `'The extension is disabled in settings.'`  |
| `'Sin vídeos que eliminar.'`                                | `'No videos to remove.'`                    |
| `` `${n} vídeo${n===1?'':'s'} eliminado${n===1?'':'s'}.` `` | `` `${n} video${n===1?'':'s'} removed.` ``  |
| `` `Error inesperado: ${err.message}` ``                    | `` `Unexpected error: ${err.message}` ``    |
| `'Limpiar ahora'` (button reset text)                       | `'Clean now'`                               |
| Locale `'es-ES'` in `toLocaleString`                        | `'en-US'`                                   |

### options.html

| Spanish string                              | English replacement                    |
|---------------------------------------------|----------------------------------------|
| `lang="es"` (html attribute)                | `lang="en"`                            |
| `<title>WL2devnull — Configuración</title>` | `<title>WL2devnull — Settings</title>` |
| `Configuración` (subtitle)                  | `Settings`                             |
| `Limpieza automática` (section heading)     | `Automatic cleanup`                    |
| `Activar limpieza automática` (field label) | `Enable automatic cleanup`             |
| `Eliminar vídeos con más de` (field label)  | `Remove videos older than`             |
| `días en WL` (field suffix)                 | `days in WL`                           |
| `Mínimo 1 día, máximo 365 días.` (hint)     | `Minimum 1 day, maximum 365 days.`     |
| `Frecuencia de comprobación` (field label)  | `Check frequency`                      |
| `Cada 6 horas` (option)                     | `Every 6 hours`                        |
| `Cada 12 horas` (option)                    | `Every 12 hours`                       |
| `Una vez al día` (option)                   | `Once a day`                           |
| `Cada 2 días` (option)                      | `Every 2 days`                         |
| `Una vez a la semana` (option)              | `Once a week`                          |
| `Estado` (section heading)                  | `Status`                               |
| `Última ejecución` (stat label)             | `Last run`                             |
| `Eliminados (última vez)` (stat label)      | `Removed (last run)`                   |
| `Próxima ejecución` (stat label)            | `Next run`                             |
| `Guardar cambios` (button text)             | `Save changes`                         |
| `✓ Guardado` (save confirmation)            | `✓ Saved`                              |

### options.js

| Spanish string                            | English replacement |
|-------------------------------------------|---------------------|
| Locale `'es-ES'` in `toLocaleString` (×2) | `'en-US'`           |

### README.md

Entire file was in Spanish. Rewritten in English preserving all content and structure:

- Title and intro paragraph
- Project structure section
- Initial setup section (Google Cloud Console steps, manifest.json snippet, icon generation)
- Developer mode installation steps
- Publishing to Chrome Web Store steps
- How it works section

---

## Files already in English — no changes required

| File              | Notes                                                                                                               |
|-------------------|---------------------------------------------------------------------------------------------------------------------|
| `background.js`   | All code, comments, and strings were already in English                                                             |
| `popup.css`       | CSS only — no visible text                                                                                          |
| `options.css`     | CSS only — no visible text                                                                                          |
| `manifest.json`   | All strings already in English                                                                                      |
| `CONTRIBUTING.md` | Already fully in English                                                                                            |
| `SECURITY.md`     | Already fully in English                                                                                            |
| `LICENSE`         | MIT license text in English                                                                                         |
| `package.json`    | All strings already in English                                                                                      |
| `CLAUDE.md`       | Already in English; confirmed line 144 states: `Language: all code, comments, commit messages, and docs in English` |
