# Диагностика сбоев `lampa-loader-biolab-v2-lifecycle.js`

Проверено в изолированном Node VM-стенде (`diagnose_biolab.js`) в 7 сценариях (ранний старт, динамическая установка при `window.appready = true`, частичный `SettingsApi`, дубликат `addComponent`, старый TV WebView без `RAF`/`MutationObserver`/`jQuery`/`performance.now`, `document.head === null`, заблокированный `localStorage`) и статическим разбором исходников.

## Подтверждённые корневые причины

| № | Проблема | Где найдено | Последствие |
| :- | :--- | :--- | :--- |
| 1 | **Двойной вызов `registerLoaderSettings()`** | `biolab-v2` L1627 (`init`) + L1482 (`hookLampa`); в `biolab-v3` та же пара осталась на L1513 + L1366 | Когда `Lampa.SettingsApi` уже загружен (`B1_dynamic_full`), компонент `biolab_loader` и параметр регистрируются **дважды** (`comps=2, params=2`). Если сборка Lampa бросает ошибку на дубликате (`B3_dynamic_dup_comp`), `biolab-v2` падает на верхнем уровне; `v3` лишь глушит исключение через `try/catch`. |
| 2 | **Нет проверки `typeof` у `Lampa.SettingsApi.addComponent` / `addParam`** | `original.js` L865 и `biolab-v2` L1531 (`B2_dynamic_partial_api`) | `TypeError: Lampa.SettingsApi.addComponent is not a function` при частичной инициализации API. |
| 3 | **Отсутствует проверка `canvas` / `getContext('2d')`** | `biolab-v2` L654–656 (`this.canvas.getContext('2d')`, `this.canvas2.getContext('2d')`) | При отсутствии DOM-узла canvas или 2D-контекста синхронный `TypeError` в `render()` полностью обрывает `setupVisibilityHandler()`, `startAutoProgress()`, `waitForLampa()` и `observeWelcome()` (в `v3` исправлено на `L482`/`L484`). |
| 4 | **Непроверенный `document.head.appendChild`** | `original.js` L324/L1026 и `biolab-v2` L340/L451 (`C2_null_head_top`) | `TypeError: Cannot read properties of null` при `document.head === null` (в `injectCriticalCSS()` использован безопасный `document.head || document.documentElement`, а ниже — нет). |
| 5 | **Неочищенные таймеры и избыточная нагрузка** | `biolab-v2` и `biolab-v3` содержат **9 `setInterval`** (против 1 polling-интервала в `original.js`) и 2 отдельных `<canvas>` | В `v3` в сценарии `A_early_boot` после `app:ready` остаются живые `intervals=6, raf=3` (утечка таймеров/кадров при повторных открытиях). |
| 6 | **Несовместимый CSS и внешние зависимости** | `biolab-v2`/`v3`: `inset: 0`, `width: min(620px, 90%)`, `width: min(540px, 90%)`, `width: min(440px, 82%)`, `filter:`, 14 `box-shadow`/`text-shadow`, `fonts.googleapis.com` | На старых Tizen/WebOS/Chromium 47–75 правила `inset:` и `width: min(...)` игнорируются (ломается центрирование/размер), внешние шрифты тормозят или не грузятся офлайн. |
| 7 | **Незащищённые `requestAnimationFrame` и `localStorage`** | `biolab-v2` L255, L549, L556, L1311–1312 | На старых WebView без `RAF` или с заблокированным `localStorage` возможны `ReferenceError` / `SecurityError`. |
| 8 | **Дублирование `fire_loader.js` и путаница имён** | `files/fire_loader.js` = `files/lampa-loader-biolab-v1.js` | Оба файла содержат Biolab v1 (разница только LF/CRLF). |

## Что изменено в новом едином плагине `lampa-splash.js`

- Строго **ES5** (`var`, `function`), без внешних шрифтов и зависимостей, единый `<canvas>` на все темы (вместо 2 canvas и 9 `setInterval`).
- Однократная идемпотентная регистрация настроек (`settingsRegistered` флаг) с полными `typeof`-проверками.
- Защита `document.head || document.documentElement || document.body`, `try/catch` вокруг `localStorage`, fallback `children[0]`/`firstChild`, fallback `setTimeout` при отсутствии `RAF`, отсутствие `MutationObserver`/`jQuery` не ломает работу.
- Полностью legacy-совместимый CSS (`top:0;right:0;bottom:0;left:0;`, `width:90%;max-width:560px;`, без `inset:`, `min()`, `clamp()`, `backdrop-filter`).
- **3 уровня авто-масштабирования (`PerfGuard`)**: `lite` (Tier 0 — чистый CSS без canvas-цикла для старых ТВ), `balanced` (Tier 1 — 30 FPS, 45% частиц, DPR=1, без glow), `ultra` (Tier 2 — 60 FPS, DPR до 2, 100% визуала), с живым замером FPS и авто-понижением при просадках.
- Жёсткий **fail-safe таймаут** и полная очистка всех таймеров, RAF, observer, listener и восстановление `$.fn.fadeOut` (без рекурсии).
- Изолированный режим `LampaSplash.preview()` для предпросмотра тем прямо из настроек Lampa без затрагивания `window.show_app` и `.welcome`.
