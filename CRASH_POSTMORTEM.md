# Пост-мортем зависания и краша `lampa-splash.js v1.2.1` на реальном устройстве

Аудит проведён с 3 независимыми сторонними субагентами из роя (`local-swarm`):
1. **Agnes AI (`agnes-30-flash`)** — жизненный цикл и зависание загрузки
2. **Cohere (`cohere-command-a-plus`)** — защита от boot-loop, `emergencyCleanup`, `SettingsApi`
3. **KRAFTON (`krafton-raon-1-mini`)** — стабильность Android TV / WebView, OOM и GPU-бюджет

---

## Подтверждённые корневые причины

| № | Критичность | Причина | Последствие на реальном устройстве |
| :- | :--- | :--- | :--- |
| 1 | **КРИТИЧНО** | `blockFadeOut()` перехватывал `$('.welcome').fadeOut(dur, cb)`, **не вызывал `cb`**, а `destroy()` **не удалял `.welcome`** (в отличие от эталонного `lampa-loader-original.js`, где `removeElement(welcomeEl)` есть) | Экран `.welcome` остаётся поверх всего приложения навсегда и/или Lampa ждёт callback завершения `fadeOut` — полное зависание загрузки |
| 2 | **КРИТИЧНО** | В `destroy()` **не вызывались `Lampa.Keypad.enable()` и `Lampa.Screensaver.enable()`** | После закрытия заставки пульт и управление в Lampa могли остаться заблокированными |
| 3 | **ВЫСОКИЙ** | `SettingsApi.addParam.onChange` вызывал `writeStorage()` → `Lampa.Storage.set()` | На части сборок Lampa повторный `Storage.set` внутри `onChange` может вызвать рекурсию / подвисание настроек |
| 4 | **ВЫСОКИЙ** | Отсутствовал **circuit breaker** (защита от циклического краша при автозапуске) | Любой единичный краш плагина превращался в вечный boot-loop на каждом старте до полного сброса данных приложения |
| 5 | **ВЫСОКИЙ** | `detectInitialTier('auto')` отдавал `Tier 2 (ultra, DPR=2, 60 FPS)` большинству Android WebView / TV-боксов, без лимита байт canvas-буфера | На 4K/FullHD ТВ с DPR=2 буфер мог достигать ~33 MB RGBA → OOM/GPU-краш |
| 6 | **СРЕДНИЙ** | `restoreFadeOut()` вызывался до отложенного `finishDom()` (460мс), а также не было `emergencyCleanup()` вокруг `init()` / `createSession()` | Окно гонки при закрытии и риск оставить сломанный DOM при исключении |

*(Примечание по верификации совета Cohere: в Lampa `window.show_app` — это булев флаг `true`, а не функция, и `Lampa.Keypad`/`Screensaver` нужно **включать** через `.enable()`, а не уничтожать.)*

---

## Что исправлено в `lampa-splash.js v1.3.0`

1. **Полное снятие `.welcome` и возврат управления Lampa в `finishDom()`**:
   - Удаляется и `s.welcomeEl`, и `document.querySelector('.welcome')`, а также `#__lampa_splash_root__` и оба `<style>`.
   - Вызываются `Lampa.Keypad.enable()` и `Lampa.Screensaver.enable()` (в `try/catch`).
   - Выставляется `window.show_app = true`.
   - `restoreFadeOut()` выполняется в правильном порядке внутри `finishDom()`.
2. **Контракт `fadeOut`**:
   - Перехватчик `blockFadeOut()` разбирает все сигнатуры (`fadeOut()`, `fadeOut(dur, cb)`, `fadeOut(cb)`, `fadeOut({ complete: cb })`), сохраняет `cb` в `state.pendingFadeOutCbs` и гарантированно вызывает его ровно один раз в `finishDom()` (в `try/catch`).
3. **Unbrickable Crash-Loop Circuit Breaker (`lampa_splash_boot_lock`)**:
   - Перед стартом заставки в `init()` проверяется `localStorage['lampa_splash_boot_lock']`: если метка свежее **45 секунд** (предыдущий запуск упал или был убит во время загрузки), заставка **полностью пропускается**, блокировка снимается, `.welcome` не трогается, а настройки остаются доступными — стирать данные приложения больше никогда не потребуется!
   - `emergencyCleanup()` в `try/catch` вокруг `init()` и `createSession()` откатывает DOM, стили, `$.fn.fadeOut`, включает `Keypad`/`Screensaver` и ставит `window.show_app = true`.
4. **Безопасные `SettingsApi` callbacks**:
   - В `onChange` пишем **только** в `localStorage` (зеркало, без вызова `Lampa.Storage.set()`!), с флагом `settingsGuard` от рекурсии и блокировкой срабатывания `preview` во время инициализации настроек.
5. **Безопасный бюджет устройств (`auto`) и лимит памяти `<canvas>`**:
   - Все `Android` WebView / TV-боксы в режиме `auto` получают **`Tier 1 (balanced, 30 FPS, DPR=1)`**; старые ТВ/Android 4–7/`cores<=2`/`mem<=1.5` — **`Tier 0 (lite)`**; **`Tier 2 (ultra)`** — только для современных десктопов (или ручного выбора `ultra`).
   - В `resizeCanvas()` введён жёсткий лимит площади буфера `<= 1920×1080` и DPR `<= 1.5`.
   - Ускорен stall-guard в `tick()` (переход `2→1` и `1→0` уже после 6 медленных кадров).
   - Таймаут fail-safe ужесточён до `Math.max(minDisplayMs + 5000, 9000)` мс.
6. **Контраст текста**: добавлена лёгкая полупрозрачная подложка под центральным блоком `.ls-center` для читаемости поверх `retro` и `matrix`.
