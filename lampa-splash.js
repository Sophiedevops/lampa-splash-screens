/*!
 * Lampa Unified Multi-Theme Adaptive Splash Plugin v1.5.1
 * Pure ES5 | Zero external deps | Legacy Smart TV safe (Tizen/WebOS/Android TV/Chromium 47+)
 * Themes: matrix | fire | biolab | cosmos | ocean | retro | aquarium | random
 * Languages (auto-detected from Lampa): ru | ua | be | bg | en
 * Adaptive Tiers: 0=lite (CSS only) | 1=balanced (30 FPS, 1 canvas) | 2=ultra (60 FPS, full FX)
 * Unbrickable: boot-lock circuit breaker + full .welcome/Keypad/fadeOut cleanup + emergencyCleanup
 */
(function () {
  'use strict';

  if (typeof window === 'undefined' || window.__lampaSplashPlugin) {
    return;
  }
  window.__lampaSplashPlugin = true;

  var VERSION = '1.5.1';
  var BOOT_LOCK_KEY = 'lampa_splash_boot_lock';
  var BOOT_LOCK_TTL_MS = 45000;
  var STORAGE_PREFIX = 'lampa_splash_';
  var STYLE_CRIT_ID = '__lampa_splash_crit__';
  var STYLE_MAIN_ID = '__lampa_splash_css__';
  var ROOT_ID = '__lampa_splash_root__';
  var PREVIEW_ID = '__lampa_splash_preview__';

  var THEME_KEYS = ['matrix', 'fire', 'biolab', 'cosmos', 'ocean', 'retro', 'aquarium'];

  var THEMES = {
    matrix: {
      id: 'matrix',
      bg: '#05080a',
      bgGrad: 'radial-gradient(ellipse at center, #081c12 0%, #040709 70%, #020304 100%)',
      accent: '#00ff88',
      accent2: '#00c2ff',
      text: '#c8ffe6',
      muted: 'rgba(120, 230, 180, 0.58)',
      font: '"Courier New", Courier, monospace'
    },
    fire: {
      id: 'fire',
      bg: '#0c0503',
      bgGrad: 'radial-gradient(ellipse at center, #2b0f05 0%, #100604 65%, #050202 100%)',
      accent: '#ffaa2b',
      accent2: '#ff4d1a',
      text: '#ffe8c2',
      muted: 'rgba(255, 190, 120, 0.6)',
      font: 'Georgia, "Times New Roman", serif'
    },
    biolab: {
      id: 'biolab',
      bg: '#040a07',
      bgGrad: 'radial-gradient(ellipse at center, #082418 0%, #040b08 65%, #020503 100%)',
      accent: '#18f29e',
      accent2: '#38d9ff',
      text: '#d4ffea',
      muted: 'rgba(110, 225, 180, 0.6)',
      font: '"Courier New", Courier, monospace'
    },
    cosmos: {
      id: 'cosmos',
      bg: '#03040d',
      bgGrad: 'radial-gradient(ellipse at center, #0f1b42 0%, #050716 68%, #020308 100%)',
      accent: '#5ce1ff',
      accent2: '#9b7dff',
      text: '#e6f4ff',
      muted: 'rgba(160, 200, 255, 0.62)',
      font: '"Segoe UI", Roboto, Arial, sans-serif'
    },
    ocean: {
      id: 'ocean',
      bg: '#020b12',
      bgGrad: 'radial-gradient(ellipse at top, #08334d 0%, #031522 55%, #01070d 100%)',
      accent: '#2ef2e2',
      accent2: '#2d9cff',
      text: '#d8fbff',
      muted: 'rgba(130, 220, 235, 0.6)',
      font: '"Segoe UI", Roboto, Arial, sans-serif'
    },
    retro: {
      id: 'retro',
      bg: '#0b0314',
      bgGrad: 'radial-gradient(ellipse at center, #260a3a 0%, #0d0418 68%, #05010a 100%)',
      accent: '#ff3dc7',
      accent2: '#00f0ff',
      text: '#ffe6fa',
      muted: 'rgba(255, 160, 230, 0.62)',
      font: '"Courier New", Courier, monospace'
    },
    aquarium: {
      id: 'aquarium',
      bg: '#161b1d',
      bgGrad: 'radial-gradient(ellipse at center, #1e272b 0%, #161b1d 68%, #101416 100%)',
      accent: '#3ee8d8',
      accent2: '#ff9640',
      text: '#eef7f8',
      muted: 'rgba(170, 215, 220, 0.68)',
      font: '"Courier New", Courier, monospace'
    }
  };

  var STEP_MAP = {
    0: 0, // Storage
    1: 0, // Cache
    2: 1, // Mirrors
    3: 2, // Plugins
    4: 3, // Proxy
    5: 4  // Account
  };

  var DEFAULT_THEME = 'biolab';
  var DEFAULT_DURATION = '3';
  var DEFAULT_QUALITY = 'auto';
  var DEFAULT_DEBUG = 'off';

  // ---------------- I18N (ru | ua | bg | en) ----------------

  var I18N = {
    ru: {
      hint: 'Нажмите Enter / Esc или кликните, чтобы закрыть превью',
      depth: 'ГЛУБИНА',
      settings: {
        component: 'Экран загрузки',
        themeName: 'Тема загрузки',
        themeDesc: 'Визуальный стиль экрана загрузки',
        themeRandom: 'Случайная тема',
        themes: {
          biolab: 'Биолаборатория',
          fire: 'Алхимическая печь',
          matrix: 'Терминал / Matrix',
          cosmos: 'Космос / Warp',
          ocean: 'Океан / Глубина',
          retro: 'Ретро-аркада / CRT',
          aquarium: 'Подводный мир (ASCII)'
        },
        durName: 'Длительность (сек)',
        durDesc: 'Минимальное время показа при запуске',
        durOff: 'Выключен',
        sec: 'сек',
        qualName: 'Качество эффектов',
        qualDesc: 'Автоматически понижается при просадках FPS',
        quals: {
          auto: 'Авто (под устройство)',
          lite: 'Лёгкий (старые ТВ)',
          balanced: 'Баланс (30 FPS)',
          ultra: 'Максимум (60 FPS)'
        },
        dbgName: 'Отладка (HUD)',
        dbgDesc: 'Показывать FPS, уровень качества и шаг загрузки',
        dbgOff: 'Выкл',
        dbgOn: 'Вкл (FPS / Tier)',
        prevName: 'Предпросмотр темы',
        prevDesc: 'Показать выбранную тему на 4 секунды без перезапуска'
      },
      themes: {
        matrix: {
          subtitle: 'ЗАПУСК НЕЙРОТЕРМИНАЛА',
          steps: ['инициализация хранилища...', 'подключение к зеркалам...', 'загрузка плагинов...', 'проверка прокси...', 'синхронизация аккаунта...', 'доступ разрешён_']
        },
        fire: {
          subtitle: 'АЛХИМИЧЕСКАЯ ПЕЧЬ',
          steps: ['розжиг горна...', 'настройка сигилов...', 'дистилляция плагинов...', 'закалка потоков...', 'связывание эфира...', 'трансмутация завершена']
        },
        biolab: {
          subtitle: 'ИНИЦИАЛИЗАЦИЯ БИОЯДРА',
          steps: ['секвенирование генома...', 'калибровка сенсоров...', 'выращивание модулей...', 'проверка мембраны...', 'стабилизация биосигнала...', 'образец готов']
        },
        cosmos: {
          subtitle: 'ОРБИТАЛЬНЫЙ ВАРП-ПРИВОД',
          steps: ['захват координат...', 'зарядка варп-ядра...', 'загрузка звёздных карт...', 'открытие ретранслятора...', 'синхронизация профиля...', 'прыжок начат']
        },
        ocean: {
          subtitle: 'ГЛУБОКОВОДНАЯ ТЕЛЕМЕТРИЯ',
          steps: ['выравнивание балласта...', 'сканирование сонаром...', 'развёртывание зондов...', 'контроль давления...', 'всплытие медиатеки...', 'глубина зафиксирована']
        },
        retro: {
          subtitle: 'ВСТАВЬТЕ МОНЕТУ ДЛЯ ЗАПУСКА',
          steps: ['загрузка банков ROM...', 'синхронизация луча ЭЛТ...', 'чтение картриджей...', 'проверка монетоприёмника...', 'игрок 1 готов...', 'нажмите start']
        },
        aquarium: {
          subtitle: 'ПОДВОДНЫЙ МИР',
          steps: ['наполнение аквариума...', 'запуск косяков рыбок...', 'настройка течений...', 'подсветка кораллов и замка...', 'выпуск пузырьков...', 'добро пожаловать на риф']
        }
      }
    },
    ua: {
      hint: 'Натисніть Enter / Esc або клікніть, щоб закрити перегляд',
      depth: 'ГЛИБИНА',
      settings: {
        component: 'Екран завантаження',
        themeName: 'Тема завантаження',
        themeDesc: 'Візуальний стиль екрана завантаження',
        themeRandom: 'Випадкова тема',
        themes: {
          biolab: 'Біолабораторія',
          fire: 'Алхімічна піч',
          matrix: 'Термінал / Matrix',
          cosmos: 'Космос / Warp',
          ocean: 'Океан / Глибина',
          retro: 'Ретро-аркада / CRT',
          aquarium: 'Підводний світ (ASCII)'
        },
        durName: 'Тривалість (сек)',
        durDesc: 'Мінімальний час показу під час запуску',
        durOff: 'Вимкнено',
        sec: 'сек',
        qualName: 'Якість ефектів',
        qualDesc: 'Автоматично знижується при просіданні FPS',
        quals: {
          auto: 'Авто (під пристрій)',
          lite: 'Легкий (старі ТБ)',
          balanced: 'Баланс (30 FPS)',
          ultra: 'Максимум (60 FPS)'
        },
        dbgName: 'Відлагодження (HUD)',
        dbgDesc: 'Показувати FPS, рівень якості та крок завантаження',
        dbgOff: 'Вимк',
        dbgOn: 'Увімк (FPS / Tier)',
        prevName: 'Попередній перегляд теми',
        prevDesc: 'Показати вибрану тему на 4 секунди без перезапуску'
      },
      themes: {
        matrix: {
          subtitle: 'ЗАПУСК НЕЙРОТЕРМІНАЛА',
          steps: ['ініціалізація сховища...', 'підключення до дзеркал...', 'завантаження плагінів...', 'перевірка проксі...', 'синхронізація акаунта...', 'доступ дозволено_']
        },
        fire: {
          subtitle: 'АЛХІМІЧНА ПІЧ',
          steps: ['розпал горна...', 'налаштування сигілів...', 'дистиляція плагінів...', 'загартування потоків...', 'зв\'язування ефіру...', 'трансмутація завершена']
        },
        biolab: {
          subtitle: 'ІНІЦІАЛІЗАЦІЯ БІОЯДРА',
          steps: ['секвенування геному...', 'калібрування сенсорів...', 'вирощування модулів...', 'перевірка мембрани...', 'стабілізація біосигналу...', 'зразок готовий']
        },
        cosmos: {
          subtitle: 'ОРБІТАЛЬНИЙ ВАРП-ПРИВІД',
          steps: ['захоплення координат...', 'зарядка варп-ядра...', 'завантаження зоряних карт...', 'відкриття ретранслятора...', 'синхронізація профілю...', 'стрибок розпочато']
        },
        ocean: {
          subtitle: 'ГЛИБОКОВОДНА ТЕЛЕМЕТРІЯ',
          steps: ['вирівнювання баласту...', 'сканування сонаром...', 'розгортання зондів...', 'контроль тиску...', 'спливання медіатеки...', 'глибину зафіксовано']
        },
        retro: {
          subtitle: 'ВСТАВТЕ МОНЕТУ ДЛЯ ЗАПУСКУ',
          steps: ['завантаження банків ROM...', 'синхронізація променя ЕПТ...', 'читання картриджів...', 'перевірка монетоприймача...', 'гравець 1 готовий...', 'натисніть start']
        },
        aquarium: {
          subtitle: 'ПІДВОДНИЙ СВІТ',
          steps: ['наповнення акваріума...', 'запуск зграйок рибок...', 'налаштування течій...', 'підсвічування замку...', 'випуск бульбашок...', 'ласкаво просимо на риф']
        }
      }
    },
    be: {
      hint: 'Націсніце Enter / Esc або клікніце, каб закрыць прагляд',
      depth: 'ГЛЫБІНЯ',
      settings: {
        component: 'Экран загрузкі',
        themeName: 'Тэма загрузкі',
        themeDesc: 'Візуальны стыль экрана загрузкі',
        themeRandom: 'Выпадковая тэма',
        themes: {
          biolab: 'Біялабараторыя',
          fire: 'Алхімічная печ',
          matrix: 'Тэрмінал / Matrix',
          cosmos: 'Космас / Warp',
          ocean: 'Акеан / Глыбіня',
          retro: 'Рэтра-аркада / CRT',
          aquarium: 'Падводны свет (ASCII)'
        },
        durName: 'Працягласць (сек)',
        durDesc: 'Мінімальны час паказу пры запуску',
        durOff: 'Выключаны',
        sec: 'сек',
        qualName: 'Якасць эфектаў',
        qualDesc: 'Аўтаматычна зніжаецца пры прасадках FPS',
        quals: {
          auto: 'Аўта (пад прыладу)',
          lite: 'Лёгкі (старыя ТБ)',
          balanced: 'Баланс (30 FPS)',
          ultra: 'Максімум (60 FPS)'
        },
        dbgName: 'Адладка (HUD)',
        dbgDesc: 'Паказваць FPS, узровень якасці і крок загрузкі',
        dbgOff: 'Выкл',
        dbgOn: 'Укл (FPS / Tier)',
        prevName: 'Прагляд тэмы',
        prevDesc: 'Паказаць выбраную тэму на 4 секунды без перазапуску'
      },
      themes: {
        matrix: {
          subtitle: 'ЗАПУСК НЕЙРАТЭРМІНАЛА',
          steps: ['ініцыялізацыя сховішча...', 'падключэнне да люстэркаў...', 'загрузка плагінаў...', 'праверка проксі...', 'сінхранізацыя акаўнта...', 'доступ дазволены_']
        },
        fire: {
          subtitle: 'АЛХІМІЧНАЯ ПЕЧ',
          steps: ['распал горна...', 'наладка сігілаў...', 'дыстыляцыя плагінаў...', 'загартоўка патокаў...', 'звязванне эфіру...', 'трансмутацыя завершана']
        },
        biolab: {
          subtitle: 'ІНІЦЫЯЛІЗАЦЫЯ БІЯЯДРА',
          steps: ['секвенаванне геному...', 'каліброўка сэнсараў...', 'вырошчванне модуляў...', 'праверка мембраны...', 'стабілізацыя біясігналу...', 'узор гатовы']
        },
        cosmos: {
          subtitle: 'АРБІТАЛЬНЫ ВАРП-ПРЫВАД',
          steps: ['захоп каардынат...', 'зарадка варп-ядра...', 'загрузка зорных карт...', 'адкрыццё рэтранслятара...', 'сінхранізацыя профілю...', 'скачок пачаты']
        },
        ocean: {
          subtitle: 'ГЛЫБАКАВОДНАЯ ТЭЛЕМЕТРЫЯ',
          steps: ['выраўноўванне баласту...', 'сканаванне санарам...', 'разгортванне зондаў...', 'кантроль ціску...', 'усплыванне медыятэкі...', 'глыбіня зафіксавана']
        },
        retro: {
          subtitle: 'УСТАЎЦЕ МАНЕТУ ДЛЯ ЗАПУСКУ',
          steps: ['загрузка банкаў ROM...', 'сінхранізацыя прамяня ЭПТ...', 'чытанне картрыджаў...', 'праверка манетапрымальніка...', 'гулец 1 гатовы...', 'націсніце start']
        },
        aquarium: {
          subtitle: 'ПАДВОДНЫ СВЕТ',
          steps: ['напаўненне акварыума...', 'запуск чародак рыбак...', 'наладка плыняў...', 'падсветка замка...', 'выпуск бурбалак...', 'сардэчна запрашаем на рыф']
        }
      }
    },
    bg: {
      hint: 'Натиснете Enter / Esc или кликнете, за да затворите прегледа',
      depth: 'ДЪЛБОЧИНА',
      settings: {
        component: 'Екран за зареждане',
        themeName: 'Тема на зареждане',
        themeDesc: 'Визуален стил на екрана за зареждане',
        themeRandom: 'Случайна тема',
        themes: {
          biolab: 'Биолаборатория',
          fire: 'Алхимична пещ',
          matrix: 'Терминал / Matrix',
          cosmos: 'Космос / Warp',
          ocean: 'Океан / Дълбочина',
          retro: 'Ретро-аркада / CRT',
          aquarium: 'Подводен свят (ASCII)'
        },
        durName: 'Продължителност (сек)',
        durDesc: 'Минимално време за показване при старт',
        durOff: 'Изключен',
        sec: 'сек',
        qualName: 'Качество на ефектите',
        qualDesc: 'Автоматично се понижава при спад на FPS',
        quals: {
          auto: 'Авто (за устройството)',
          lite: 'Лек (стари ТВ)',
          balanced: 'Баланс (30 FPS)',
          ultra: 'Максимум (60 FPS)'
        },
        dbgName: 'Отстраняване (HUD)',
        dbgDesc: 'Показвай FPS, ниво на качество и стъпка',
        dbgOff: 'Изкл',
        dbgOn: 'Вкл (FPS / Tier)',
        prevName: 'Преглед на темата',
        prevDesc: 'Покажи избраната тема за 4 секунди без рестарт'
      },
      themes: {
        matrix: {
          subtitle: 'СТАРТ НА НЕВРОТЕРМИНАЛ',
          steps: ['инициализация на памет...', 'връзка към огледала...', 'зареждане на плъгини...', 'проверка на прокси...', 'синхронизация на профил...', 'достъпът е разрешен_']
        },
        fire: {
          subtitle: 'АЛХИМИЧНА ПЕЩ',
          steps: ['разпалване на пещта...', 'подравняване на сигили...', 'дестилация на плъгини...', 'закаляване на потоци...', 'свързване на етера...', 'трансмутацията е готова']
        },
        biolab: {
          subtitle: 'ИНИЦИАЛИЗАЦИЯ НА БИОЯДРО',
          steps: ['секвениране на генома...', 'калибриране на сензори...', 'култивиране на модули...', 'проверка на мембрана...', 'стабилизация на сигнал...', 'образецът е готов']
        },
        cosmos: {
          subtitle: 'ОРБИТАЛЕН ВАРП-ДВИГАТЕЛ',
          steps: ['заключване на координати...', 'зареждане на варп-ядро...', 'зареждане на карти...', 'отваряне на ретранслатор...', 'синхронизация на профил...', 'скокът започва']
        },
        ocean: {
          subtitle: 'ДЪЛБОКОВОДНА ТЕЛЕМЕТРИЯ',
          steps: ['изравняване на баласта...', 'сканиране със сонар...', 'разгръщане на сонди...', 'контрол на налягането...', 'изплуване на медиатека...', 'дълбочината е заключена']
        },
        retro: {
          subtitle: 'ПУСНЕТЕ МОНЕТА ЗА СТАРТ',
          steps: ['зареждане на ROM банки...', 'синхронизация на CRT лъч...', 'четене на касети...', 'проверка на монетник...', 'играч 1 е готов...', 'натиснете start']
        },
        aquarium: {
          subtitle: 'ПОДВОДЕН СВЯТ',
          steps: ['пълнене на аквариума...', 'пускане на рибките...', 'настройка на теченията...', 'осветяване на замъка...', 'пускане на мехурчета...', 'добре дошли на рифа']
        }
      }
    },
    en: {
      hint: 'Press Enter / Esc or click to close preview',
      depth: 'DEPTH',
      settings: {
        component: 'Loading Screen',
        themeName: 'Loading theme',
        themeDesc: 'Visual style of the boot splash screen',
        themeRandom: 'Random theme',
        themes: {
          biolab: 'Biolab',
          fire: 'Alchemical Furnace',
          matrix: 'Terminal / Matrix',
          cosmos: 'Cosmos / Warp',
          ocean: 'Ocean / Abyss',
          retro: 'Retro Arcade / CRT',
          aquarium: 'Underwater World (ASCII)'
        },
        durName: 'Duration (sec)',
        durDesc: 'Minimum display time during boot',
        durOff: 'Disabled',
        sec: 'sec',
        qualName: 'Effects quality',
        qualDesc: 'Automatically lowers when FPS drops',
        quals: {
          auto: 'Auto (detect device)',
          lite: 'Lite (old Smart TV)',
          balanced: 'Balanced (30 FPS)',
          ultra: 'Ultra (60 FPS)'
        },
        dbgName: 'Debug HUD',
        dbgDesc: 'Show FPS, quality tier and boot step',
        dbgOff: 'Off',
        dbgOn: 'On (FPS / Tier)',
        prevName: 'Preview theme',
        prevDesc: 'Show selected theme for 4 seconds without restart'
      },
      themes: {
        matrix: {
          subtitle: 'NEURAL BOOT SEQUENCE',
          steps: ['init storage & cache...', 'connecting mirrors...', 'loading plugins...', 'verifying proxy...', 'syncing account...', 'access granted_']
        },
        fire: {
          subtitle: 'IGNIS PRIMA MATERIA',
          steps: ['kindling the furnace...', 'aligning sigils...', 'distilling plugins...', 'tempering streams...', 'binding spirit...', 'transmutation complete']
        },
        biolab: {
          subtitle: 'BIO-CORE INITIALIZATION',
          steps: ['sequencing genome...', 'calibrating sensors...', 'culturing modules...', 'checking membrane...', 'stabilizing biosignal...', 'specimen ready']
        },
        cosmos: {
          subtitle: 'ORBITAL JUMP DRIVE',
          steps: ['locking coordinates...', 'charging warp core...', 'loading star charts...', 'opening relay link...', 'aligning crew profile...', 'jump initiated']
        },
        ocean: {
          subtitle: 'ABYSSAL DIVE TELEMETRY',
          steps: ['equalizing ballast...', 'scanning sonar...', 'deploying probes...', 'checking pressure...', 'surfacing media...', 'depth lock achieved']
        },
        retro: {
          subtitle: 'INSERT COIN TO STREAM',
          steps: ['booting rom banks...', 'syncing crt beam...', 'loading cartridges...', 'checking coin slot...', 'player 1 ready...', 'press start']
        },
        aquarium: {
          subtitle: 'UNDERWATER WORLD',
          steps: ['filling aquarium...', 'releasing fish schools...', 'tuning ocean currents...', 'lighting sunken castle...', 'spawning bubbles...', 'welcome to the reef']
        }
      }
    }
  };

  function normalizeLangCode(raw) {
    if (!raw && raw !== 0) return '';
    var s = String(raw).replace(/^\s*["']|["']\s*$/g, '').replace(/^\s+|\s+$/g, '').toLowerCase();
    if (!s) return '';
    var code = s.slice(0, 2);
    if (code === 'uk') return 'ua';
    if (code === 'by') return 'be';
    return code;
  }

  function detectLanguage() {
    var raw = '';
    try {
      if (typeof window.Lampa !== 'undefined' && window.Lampa && window.Lampa.Storage && typeof window.Lampa.Storage.get === 'function') {
        raw = window.Lampa.Storage.get('language', '');
      }
    } catch (e) {}
    if (!raw) {
      try {
        if (typeof window.localStorage !== 'undefined' && window.localStorage && typeof window.localStorage.getItem === 'function') {
          raw = window.localStorage.getItem('language') || '';
        }
      } catch (e) {}
    }
    if (!raw) {
      try {
        if (typeof window.navigator !== 'undefined' && window.navigator) {
          raw = window.navigator.language || window.navigator.userLanguage || '';
        }
      } catch (e) {}
    }
    var code = normalizeLangCode(raw);
    if (!code) return 'ru';
    if (I18N[code]) return code;
    return 'en';
  }

  function getPack(lang) {
    return I18N[lang] || I18N.en;
  }

  function localizeTheme(baseTheme, lang) {
    var pack = getPack(lang);
    var tpack = pack.themes[baseTheme.id];
    return {
      id: baseTheme.id,
      label: pack.settings.themes[baseTheme.id] || baseTheme.label,
      subtitle: tpack ? tpack.subtitle : baseTheme.subtitle,
      bg: baseTheme.bg,
      bgGrad: baseTheme.bgGrad,
      accent: baseTheme.accent,
      accent2: baseTheme.accent2,
      text: baseTheme.text,
      muted: baseTheme.muted,
      font: baseTheme.font,
      steps: tpack ? tpack.steps : baseTheme.steps
    };
  }

  // ---------------- SAFE HELPERS (ES5) ----------------

  function now() {
    if (typeof window.performance !== 'undefined' && window.performance && typeof window.performance.now === 'function') {
      try { return window.performance.now(); } catch (e) {}
    }
    return new Date().getTime();
  }

  function hasJQuery() {
    return typeof window.$ !== 'undefined' && window.$ && window.$.fn;
  }

  function getHeadNode() {
    if (typeof document === 'undefined') return null;
    return document.head || document.getElementsByTagName('head')[0] || document.documentElement || document.body || null;
  }

  function getFirstChildEl(wrapper) {
    if (!wrapper) return null;
    if (wrapper.firstElementChild) return wrapper.firstElementChild;
    var list = wrapper.children;
    if (list && list.length > 0) return list[0];
    var node = wrapper.firstChild;
    while (node) {
      if (node.nodeType === 1) return node;
      node = node.nextSibling;
    }
    return null;
  }

  function removeEl(el) {
    if (el && el.parentNode) {
      try { el.parentNode.removeChild(el); } catch (e) {}
    }
  }

  function removeById(id) {
    if (typeof document === 'undefined' || !document.getElementById) return;
    try { removeEl(document.getElementById(id)); } catch (e) {}
  }

  function readStorage(key, fallback) {
    var full = STORAGE_PREFIX + key;
    try {
      if (typeof window.Lampa !== 'undefined' && window.Lampa && window.Lampa.Storage && typeof window.Lampa.Storage.get === 'function') {
        var lv = window.Lampa.Storage.get(full, '');
        if (lv !== '' && lv !== null && typeof lv !== 'undefined') return String(lv);
      }
    } catch (e) {}
    try {
      if (typeof window.localStorage !== 'undefined' && window.localStorage && typeof window.localStorage.getItem === 'function') {
        var v = window.localStorage.getItem(full);
        if (v !== null && typeof v !== 'undefined' && v !== '') return String(v);
      }
    } catch (e) {}
    return fallback;
  }

  function writeStorage(key, value) {
    var full = STORAGE_PREFIX + key;
    var str = String(value);
    try {
      if (typeof window.Lampa !== 'undefined' && window.Lampa && window.Lampa.Storage && typeof window.Lampa.Storage.set === 'function') {
        window.Lampa.Storage.set(full, str);
      }
    } catch (e) {}
    try {
      if (typeof window.localStorage !== 'undefined' && window.localStorage && typeof window.localStorage.setItem === 'function') {
        window.localStorage.setItem(full, str);
      }
    } catch (e) {}
  }

  function hasDebugQuery() {
    try {
      return typeof window.location !== 'undefined' && window.location && String(window.location.search || '').indexOf('splash_debug=1') !== -1;
    } catch (e) {
      return false;
    }
  }

  function clampNum(v, lo, hi) {
    if (v < lo) return lo;
    if (v > hi) return hi;
    return v;
  }

  function resolveTheme(choice) {
    if (choice === 'random') {
      var idx = Math.floor(Math.random() * THEME_KEYS.length);
      return THEMES[THEME_KEYS[idx]] || THEMES[DEFAULT_THEME];
    }
    return THEMES[choice] || THEMES[DEFAULT_THEME];
  }

  function getMinDisplayMs() {
    var raw = readStorage('duration', DEFAULT_DURATION);
    var sec = parseFloat(raw);
    if (isNaN(sec) || sec < 0) sec = parseFloat(DEFAULT_DURATION);
    if (sec === 0) return 0;
    return Math.round(clampNum(sec, 0.5, 15) * 1000);
  }

  function isDebugEnabled() {
    return hasDebugQuery() || readStorage('debug', DEFAULT_DEBUG) === 'on';
  }

  function hasCanvas2D() {
    if (typeof document === 'undefined' || !document.createElement) return false;
    try {
      var c = document.createElement('canvas');
      return !!(c && typeof c.getContext === 'function' && c.getContext('2d'));
    } catch (e) {
      return false;
    }
  }

  function hasNativeRAF() {
    return typeof window.requestAnimationFrame === 'function' && typeof window.cancelAnimationFrame === 'function';
  }

  function scheduleFrame(fn) {
    if (typeof window.requestAnimationFrame === 'function') {
      return { native: true, id: window.requestAnimationFrame(fn) };
    }
    return {
      native: false,
      id: window.setTimeout(function () { fn(now()); }, 33)
    };
  }

  function cancelFrame(handle) {
    if (!handle) return;
    try {
      if (handle.native && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(handle.id);
      } else {
        window.clearTimeout(handle.id);
      }
    } catch (e) {}
  }

  function addEv(target, ev, fn) {
    if (target && typeof target.addEventListener === 'function') {
      try { target.addEventListener(ev, fn, false); } catch (e) {}
    }
  }

  function removeEv(target, ev, fn) {
    if (target && typeof target.removeEventListener === 'function') {
      try { target.removeEventListener(ev, fn, false); } catch (e) {}
    }
  }

  function safeLog(msg) {
    if (isDebugEnabled() && typeof window.console !== 'undefined' && window.console && typeof window.console.log === 'function') {
      try { window.console.log('[LampaSplash] ' + msg); } catch (e) {}
    }
  }

  // ---------------- ADAPTIVE PERF GUARD (3 TIERS) ----------------

  function detectInitialTier(qualitySetting) {
    if (qualitySetting === 'lite') return 0;
    if (qualitySetting === 'balanced') return 1;
    if (qualitySetting === 'ultra') {
      return hasCanvas2D() ? 2 : 0;
    }

    if (!hasCanvas2D()) return 0;
    var ua = '';
    var cores = 0;
    var mem = 0;
    try {
      if (typeof window.navigator !== 'undefined' && window.navigator) {
        ua = String(window.navigator.userAgent || '');
        cores = Number(window.navigator.hardwareConcurrency || 0);
        mem = Number(window.navigator.deviceMemory || 0);
      }
    } catch (e) {}

    // Very old / low-power Smart TVs, old Android (<8) or missing native RAF -> Tier 0 (lite CSS)
    var oldTvRe = /NetCast|SMART-TV|Maple|Tizen\s*[1-3]\.|Web0S.*Chrome\/([1-5][0-9]|6[0-7])|Android\s*[1-7]\.|AFTM|AFTB|BRAVIA.*201[3-6]/i;
    if (oldTvRe.test(ua) || !hasNativeRAF()) {
      return 0;
    }
    // Any Smart TV, Android WebView / TV box, iOS/mobile, or modest CPU/RAM -> Tier 1 (balanced 30 FPS, DPR=1)
    var midRe = /Tizen|Web0S|WebOS|BRAVIA|SmartTV|Android|SHIELD|MiTV|AFT|CrKey|iPhone|iPad|Mobile|; wv\)/i;
    if (midRe.test(ua) || (cores > 0 && cores <= 2) || (mem > 0 && mem <= 1.5)) {
      return 1;
    }
    // Modern desktop -> Tier 2 (ultra 60 FPS)
    return 2;
  }

  function tierName(t) {
    if (t === 0) return 'lite';
    if (t === 1) return 'balanced';
    return 'ultra';
  }

  function tierScale(t) {
    if (t === 0) return 0;
    if (t === 1) return 0.45;
    return 1;
  }

  // ---------------- PLUGIN STATE ----------------

  var state = {
    bootDone: false,
    lampaHooked: false,
    settingsRegistered: false,
    registeringSettings: false,
    settingsGuard: false,
    pollingId: null,
    originalFadeOut: null,
    pendingFadeOutCbs: [],
    originalLpStep: null,
    originalLpDestroy: null,
    activeSession: null,
    previewSession: null
  };

  function getBootLockAge() {
    try {
      if (typeof window.localStorage !== 'undefined' && window.localStorage && typeof window.localStorage.getItem === 'function') {
        var raw = window.localStorage.getItem(BOOT_LOCK_KEY);
        if (!raw) return -1;
        var ts = parseInt(raw, 10);
        if (isNaN(ts) || ts <= 0) return -1;
        return new Date().getTime() - ts;
      }
    } catch (e) {}
    return -1;
  }

  function setBootLock() {
    try {
      if (typeof window.localStorage !== 'undefined' && window.localStorage && typeof window.localStorage.setItem === 'function') {
        window.localStorage.setItem(BOOT_LOCK_KEY, String(new Date().getTime()));
      }
    } catch (e) {}
  }

  function clearBootLock() {
    try {
      if (typeof window.localStorage !== 'undefined' && window.localStorage && typeof window.localStorage.removeItem === 'function') {
        window.localStorage.removeItem(BOOT_LOCK_KEY);
      }
    } catch (e) {}
  }

  function mirrorLocalStorage(key, value) {
    try {
      if (typeof window.localStorage !== 'undefined' && window.localStorage && typeof window.localStorage.setItem === 'function') {
        window.localStorage.setItem(STORAGE_PREFIX + key, String(value));
      }
    } catch (e) {}
  }

  function flushFadeOutCallbacks() {
    var cbs = state.pendingFadeOutCbs.slice();
    state.pendingFadeOutCbs = [];
    for (var i = 0; i < cbs.length; i++) {
      try { cbs[i](); } catch (e) {}
    }
  }

  function enableLampaControls() {
    if (typeof window.Lampa === 'undefined' || !window.Lampa) return;
    try {
      if (window.Lampa.Keypad && typeof window.Lampa.Keypad.enable === 'function') {
        window.Lampa.Keypad.enable();
      }
    } catch (e) {}
    try {
      if (window.Lampa.Screensaver && typeof window.Lampa.Screensaver.enable === 'function') {
        window.Lampa.Screensaver.enable();
      }
    } catch (e) {}
  }

  function removeWelcomeElement(knownWelcome) {
    if (knownWelcome) removeEl(knownWelcome);
    if (typeof document !== 'undefined' && typeof document.querySelector === 'function') {
      try {
        var wEl = document.querySelector('.welcome');
        if (wEl) removeEl(wEl);
      } catch (e) {}
    }
  }

  function emergencyCleanup(reason) {
    safeLog('Emergency cleanup: ' + reason);
    try {
      if (state.activeSession && state.activeSession.rafHandle) {
        cancelFrame(state.activeSession.rafHandle);
      }
      if (state.pollingId) {
        window.clearInterval(state.pollingId);
        state.pollingId = null;
      }
      restoreFadeOut();
      removeById(ROOT_ID);
      removeById(STYLE_MAIN_ID);
      removeById(STYLE_CRIT_ID);
      removeWelcomeElement(state.activeSession ? state.activeSession.welcomeEl : null);
      state.activeSession = null;
      state.bootDone = true;
      clearBootLock();
      window.show_app = true;
      enableLampaControls();
      flushFadeOutCallbacks();
    } catch (e) {}
  }

  // ---------------- CSS (100% LEGACY-SAFE) ----------------

  function injectCriticalCSS(theme) {
    if (document.getElementById && document.getElementById(STYLE_CRIT_ID)) return;
    var head = getHeadNode();
    if (!head || !document.createElement) return;
    var st = document.createElement('style');
    st.id = STYLE_CRIT_ID;
    st.type = 'text/css';
    var css = '.welcome{background:' + theme.bg + '!important;background-image:none!important;}';
    try {
      st.appendChild(document.createTextNode(css));
      head.appendChild(st);
    } catch (e) {
      try { st.textContent = css; head.appendChild(st); } catch (e2) {}
    }
  }

  function buildMainCSS(theme, isPreview) {
    var pos = isPreview ? 'fixed' : 'absolute';
    var z = isPreview ? '999999' : '9999';
    return [
      '#' + (isPreview ? PREVIEW_ID : ROOT_ID) + '{',
      'position:' + pos + ';top:0;right:0;bottom:0;left:0;z-index:' + z + ';',
      'overflow:hidden;background:' + theme.bg + ';background-image:' + theme.bgGrad + ';',
      'color:' + theme.text + ';font-family:' + theme.font + ';',
      'opacity:0;-webkit-transition:opacity .35s ease;transition:opacity .35s ease;',
      'user-select:none;-webkit-user-select:none;text-align:center;',
      '}',
      '.ls-vis{opacity:1!important;}',
      '.ls-out{opacity:0!important;-webkit-transition:opacity .45s ease;transition:opacity .45s ease;}',
      '.ls-cv{position:absolute;top:0;left:0;width:100%;height:100%;display:block;}',
      '.ls-scan{position:absolute;top:0;right:0;bottom:0;left:0;pointer-events:none;',
      'background-image:repeating-linear-gradient(0deg,rgba(0,0,0,0.22) 0px,rgba(0,0,0,0.22) 1px,transparent 1px,transparent 3px);opacity:0.5;}',
      '.ls-ring{position:absolute;top:50%;left:50%;width:180px;height:180px;margin:-110px 0 0 -90px;',
      'border:2px solid ' + theme.accent + ';border-radius:50%;-webkit-border-radius:50%;opacity:0.28;',
      'border-top-color:transparent;border-right-color:' + theme.accent2 + ';',
      '-webkit-animation:lsSpin 4s linear infinite;animation:lsSpin 4s linear infinite;}',
      '.ls-center{position:absolute;top:50%;left:5%;width:90%;margin-top:-88px;pointer-events:none;text-align:center;}',
      '.ls-panel{display:inline-block;width:92%;max-width:520px;padding:18px 16px;background:rgba(10,16,20,0.62);border-radius:10px;-webkit-border-radius:10px;}',
      '.ls-logo{font-size:44px;font-weight:bold;letter-spacing:10px;color:' + theme.text + ';margin:0 0 8px 0;',
      'text-shadow:0 0 18px ' + theme.accent + ';}',
      '.ls-sub{font-size:12px;letter-spacing:4px;color:' + theme.muted + ';margin:0 0 26px 0;text-transform:uppercase;}',
      '.ls-bar-wrap{width:90%;max-width:460px;height:6px;margin:0 auto 14px auto;background:rgba(255,255,255,0.12);',
      'border:1px solid rgba(255,255,255,0.18);overflow:hidden;border-radius:3px;-webkit-border-radius:3px;}',
      '.ls-bar-fill{width:0%;height:100%;background:' + theme.accent + ';',
      '-webkit-transition:width .25s ease;transition:width .25s ease;box-shadow:0 0 10px ' + theme.accent + ';}',
      '.ls-step{font-size:13px;letter-spacing:2px;color:' + theme.accent + ';min-height:18px;margin:0;}',
      '.ls-pct{font-size:11px;letter-spacing:2px;color:' + theme.muted + ';margin:8px 0 0 0;}',
      '.ls-hint{position:absolute;bottom:24px;left:5%;width:90%;font-size:11px;letter-spacing:2px;color:' + theme.muted + ';}',
      '.ls-dbg{position:absolute;top:12px;left:12px;padding:4px 8px;font-size:11px;line-height:1.4;',
      'font-family:"Courier New",monospace;background:rgba(0,0,0,0.7);color:#0f0;',
      'border:1px solid rgba(0,255,136,0.45);text-align:left;z-index:5;pointer-events:none;}',
      '.ls-lite .ls-logo{text-shadow:none;}',
      '.ls-lite .ls-bar-fill{box-shadow:none;}',
      '@-webkit-keyframes lsSpin{from{-webkit-transform:rotate(0deg);}to{-webkit-transform:rotate(360deg);}}',
      '@keyframes lsSpin{from{transform:rotate(0deg);}to{transform:rotate(360deg);}}'
    ].join('');
  }

  // ---------------- THEME CANVAS RENDERERS (SHARED CANVAS) ----------------

  function initThemeData(themeId, w, h, tier) {
    var scale = tierScale(tier);
    var d = { id: themeId, w: w, h: h, items: [], extra: [], extra2: [], time: 0, cols: 0, grad: null };
    var i, n;

    if (themeId === 'matrix') {
      var colW = tier === 2 ? 18 : 26;
      d.cols = Math.max(12, Math.floor(w / colW));
      d.colW = colW;
      d.charsA = '01LAMPAX9Z#*/+=:<>';
      d.charsB = '01アイウエオカキクケコ∑∆λ';
      for (i = 0; i < d.cols; i++) {
        d.items.push({
          y: Math.random() * h,
          s: 1.5 + Math.random() * 3.8,
          depth: (i % 3 === 0) ? 0.55 : ((i % 3 === 1) ? 0.85 : 1.15),
          seed: Math.floor(Math.random() * 100)
        });
      }
      // Pre-allocated circuit / ambient noise pulses
      n = tier === 2 ? 22 : 8;
      for (i = 0; i < n; i++) {
        d.extra.push({ x: Math.random() * w, y: Math.random() * h, ph: Math.random() * 6.283, r: 1.5 + Math.random() * 2.5 });
      }
      d.hexTick = '0x00A4F1';
    } else if (themeId === 'fire') {
      // Multi-size embers & sparks pool
      n = Math.max(24, Math.round(120 * scale));
      for (i = 0; i < n; i++) {
        d.items.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1 + Math.random() * 3.2,
          vy: 0.7 + Math.random() * 2.5,
          vx: (Math.random() - 0.5) * 1.1,
          life: Math.random(),
          kind: i % 4
        });
      }
      // Orbiting rune nodes along inner ring
      for (i = 0; i < 12; i++) {
        d.extra.push({ ang: (i / 12) * 6.283, ph: Math.random() * 6.283 });
      }
      // Flame wave tips at base
      for (i = 0; i < 18; i++) {
        d.extra2.push({ frac: i / 17, ph: Math.random() * 6.283, amp: 0.6 + Math.random() * 0.8 });
      }
    } else if (themeId === 'biolab') {
      // Bio-spores pool
      n = Math.max(18, Math.round(58 * scale));
      for (i = 0; i < n; i++) {
        d.items.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.2 + Math.random() * 2.8,
          vx: (Math.random() - 0.5) * 0.55,
          vy: -0.2 - Math.random() * 0.5,
          ph: Math.random() * 6.283
        });
      }
      // Translucent organelle cells with nucleus
      n = tier === 2 ? 7 : 3;
      for (i = 0; i < n; i++) {
        d.extra.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 18 + Math.random() * 28,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.2,
          ph: Math.random() * 6.283
        });
      }
    } else if (themeId === 'cosmos') {
      // 3D warp starfield pool
      n = Math.max(40, Math.round(170 * scale));
      for (i = 0; i < n; i++) {
        d.items.push({
          x: (Math.random() - 0.5) * 2,
          y: (Math.random() - 0.5) * 2,
          z: 0.08 + Math.random() * 0.92,
          pz: 1,
          c: i % 3
        });
      }
      // Soft nebula cloud blobs
      d.extra.push({ fx: 0.26, fy: 0.34, fr: 0.36, col: 'rgba(110,60,220,0.09)' });
      d.extra.push({ fx: 0.74, fy: 0.62, fr: 0.34, col: 'rgba(30,175,255,0.08)' });
      d.extra.push({ fx: 0.52, fy: 0.44, fr: 0.26, col: 'rgba(255,70,170,0.05)' });
      // Meteors / comets pool
      for (i = 0; i < (tier === 2 ? 4 : 2); i++) {
        d.extra2.push({
          x: Math.random() * w,
          y: Math.random() * h * 0.6,
          vx: 4 + Math.random() * 5,
          vy: 1.8 + Math.random() * 2.5,
          len: 50 + Math.random() * 65,
          wait: Math.random() * 4
        });
      }
    } else if (themeId === 'ocean') {
      // Multi-size rising bubbles pool
      n = Math.max(20, Math.round(85 * scale));
      for (i = 0; i < n; i++) {
        d.items.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.5 + Math.random() * 5.2,
          vy: 0.4 + Math.random() * 1.6,
          ph: Math.random() * 6.283
        });
      }
      // Bioluminescent jellyfish / plankton silhouettes
      n = tier === 2 ? 4 : 1;
      for (i = 0; i < n; i++) {
        d.extra.push({
          x: w * (0.14 + Math.random() * 0.72),
          y: h * (0.2 + Math.random() * 0.65),
          r: 10 + Math.random() * 10,
          vy: 0.14 + Math.random() * 0.18,
          ph: Math.random() * 6.283
        });
      }
      // Sonar contact blips
      for (i = 0; i < 6; i++) {
        var sang = Math.random() * 6.283;
        var sdist = 0.28 + Math.random() * 0.65;
        d.extra2.push({ ang: sang, dist: sdist });
      }
    } else if (themeId === 'retro') {
      // 3-layer parallax starfield
      n = Math.max(20, Math.round(78 * scale));
      for (i = 0; i < n; i++) {
        d.items.push({
          x: Math.random() * w,
          y: Math.random() * (h * 0.50),
          s: 1 + (i % 3) * 0.7,
          layer: (i % 3) + 1,
          ph: Math.random() * 6.283
        });
      }
      // Pre-computed jagged synthwave mountain skyline
      var segs = 22;
      for (i = 0; i <= segs; i++) {
        var frac = i / segs;
        var valley = Math.abs(frac - 0.5) * 2;
        var pk = (0.04 + valley * 0.12) * (0.6 + Math.sin(i * 1.9) * 0.4 + Math.cos(i * 0.7) * 0.25);
        d.extra.push({ fx: frac, fh: Math.max(0.015, pk) });
      }
      // Shooting laser streaks
      for (i = 0; i < 3; i++) {
        d.extra2.push({ y: h * (0.1 + Math.random() * 0.3), x: -120, spd: 8 + Math.random() * 6, wait: Math.random() * 5 });
      }
    } else if (themeId === 'aquarium') {
      // Authentic asciiquarium species (from cmatsuoka/asciiquarium, Kirk Baucom & Joan Stark)
      // plus classic maritime fish. Color mask: b=body, f=fin, t=tail, a=stripe/scales, e=eye (#fff)
      d.species = [
        // 0: minnow_tetra (asciiquarium add_old_fish #4)
        {
          r:  ['  __ ', '><_\'>', '   \' '],
          rm: ['  ff ', 'tbbea', '   f '],
          l:  [' __  ', '<\'_><', ' \'   '],
          lm: [' ff  ', 'aebbt', ' f   ']
        },
        // 1: reef_clownfish (asciiquarium add_old_fish #7)
        {
          r:  ['  ,\\ ', '>=(\'>', '  \'/ '],
          rm: ['  af ', 'ttaea', '  af '],
          l:  [' /,  ', '<\')=<', ' \\\'  '],
          lm: [' fa  ', 'aeatt', ' fa  ']
        },
        // 2: round_puffer (asciiquarium add_old_fish #2)
        {
          r:  ['    \\ ', '\\ /--\\', '>= (o>', '/ \\__/', '    / '],
          rm: ['    f ', 't bbbb', 'tt aea', 't bbbb', '    f '],
          l:  [' /    ', '/--\\ /', '<o) =<', '\\__/ \\', ' \\    '],
          lm: [' f    ', 'bbbb t', 'aea tt', 'bbbb t', ' f    ']
        },
        // 3: medium_striped (asciiquarium add_new_fish #4)
        {
          r:  ['       ,--,_    ', '__    _\\.---\'-. ', '\\ \'.-"     // o\\', '/_.\'-._    \\\\  /', '       \'"--(/\'\" '],
          rm: ['       fffff    ', 'tt    bfbbbbfbb ', 't tbbb     aa eb', 'tttbbbb    aa  b', '       bbbbfbbb '],
          l:  ['    _,--,       ', ' .-\'---./_    __', '/o \\\\     "-.\' /', '\\  //    _.-\'._\\', ' "\'\\)--"\'       '],
          lm: ['    fffff       ', ' bbfbbbbfb    tt', 'be aa     bbbt t', 'b  aa    bbbbttt', ' bbbfbbbb       ']
        },
        // 4: large_detailed (asciiquarium add_old_fish #3)
        {
          r:  ['       \\:.     ', '\\;,   ,;\\\\\\\\,, ', '  \\\\\\\\;;::::::o', '  ///;;:::::::<', ' /;\' \'\'/////\'\' '],
          rm: ['       fff     ', 'ttt   bbffffbb ', '  tttbbaaaaaaae', '  tttbbaaaaaaab', ' ttt bbfffffbb '],
          l:  ['     .:/       ', ' ,,////;,   ,;/', 'o::::::;;////  ', '<::::::;;\\\\\\\\  ', ' \'\'\\\\\\\\\\\'\' \';\\ '],
          lm: ['     fff       ', ' bbffffbb   ttt', 'eaaaaaaabbttt  ', 'baaaaaaabbttt  ', ' bbfffffbb ttt ']
        },
        // 5: sleek_angelfish (asciiquarium add_old_fish #6)
        {
          r:  ['   \\  ', '  / \\ ', '>=_(\'>', '  \\_/ ', '   /  '],
          rm: ['   f  ', '  b b ', 'ttbaea', '  bbb ', '   f  '],
          l:  ['  /   ', ' / \\  ', '<\')_=<', ' \\_/  ', '  \\   '],
          lm: ['  f   ', ' b b  ', 'aeabtt', ' bbb  ', '  f   ']
        },
        // 6: barracuda (fast elongated needlefish)
        {
          r:  ['         /\\       ', '>)==--==--==--o>- ', '         \\/       '],
          rm: ['         ff       ', 'ttbbaabbaabbbebta ', '         ff       '],
          l:  ['       /\\         ', ' -<o--==--==--==(<', '       \\/         '],
          lm: ['       ff         ', ' atbebbbaabbaabbtt', '       ff         ']
        },
        // 7: small_shark (compact dorsal-fin shark)
        {
          r:  ['        |\\       ', '\\   ____| \\___   ', '>)==          o\\ ', '/   ---/  /---\'  ', '       \\_/       '],
          rm: ['        ff       ', 't   bbbbf fbbb   ', 'ttbb          eb ', 't   bbbf  fbbba  ', '       fff       '],
          l:  ['       /|        ', '   ___/ |____   /', ' /o          ==(<', '  \'---\\  \\---   \\', '       \\_/       '],
          lm: ['       ff        ', '   bbbf fbbbb   t', ' be          bbtt', '  abbbf  fbbb   t', '       fff       ']
        }
      ];
      // 8 vivid multi-color palettes (like asciiquarium terminal colors)
      d.palettes = [
        { b: '#ff6b4a', f: '#ffd166', t: '#ff9f1c', a: '#ff4757' }, // coral / gold
        { b: '#38bdf8', f: '#818cf8', t: '#22d3ee', a: '#60a5fa' }, // sky / indigo
        { b: '#4ade80', f: '#facc15', t: '#2dd4bf', a: '#22c55e' }, // lime / teal
        { b: '#f472b6', f: '#c084fc', t: '#fb7185', a: '#e879f9' }, // pink / violet
        { b: '#facc15', f: '#fb923c', t: '#fde047', a: '#f59e0b' }, // yellow / orange
        { b: '#2dd4bf', f: '#67e8f9', t: '#34d399', a: '#5eead4' }, // aqua / mint
        { b: '#fb7185', f: '#fda4af', t: '#f97316', a: '#ef4444' }, // crimson / rose
        { b: '#a78bfa', f: '#38bdf8', t: '#f472b6', a: '#818cf8' }  // violet / cyan
      ];
      // Waterline ships: sailing ship (exact asciiquarium) + steamer tugboat with smokestack
      d.ships = [
        {
          kind: 'sail',
          r: [
            '     |    |    |         ',
            '    )_)  )_)  )_)        ',
            '   )___))___))___)\\      ',
            '  )____)____)_____)\\\\\\   ',
            '_____|____|____|____\\\\\\\\_',
            '\\                   /    '
          ],
          l: [
            '         |    |    |     ',
            '        (_(  (_(  (_(    ',
            '      /(___((___((___(   ',
            '   ///(_____(____(____(  ',
            '_////____|____|____|_____',
            '    \\                   /'
          ]
        },
        {
          kind: 'steam',
          r: [
            '       __                ',
            '      |  |    _          ',
            '   ___|__|___|_|___      ',
            '  |  o   o   [__]  \\     ',
            '__|_________________)___ ',
            '\\______________________/ '
          ],
          l: [
            '                __       ',
            '          _    |  |      ',
            '      ___|_|___|__|___   ',
            '     /  [__]   o   o  |  ',
            ' ___(_________________|__',
            ' \\______________________/'
          ]
        }
      ];
      // Deep-zone ASCII submarine (periscope, conning tower, glowing portholes, propeller)
      d.subR = [
        '         __|__            ',
        '        |     |           ',
        '   _____|_____|________   ',
        ' >-O   o  o  o  o   O  \\  ',
        '   \\___________________/  '
      ];
      d.subL = [
        '            __|__         ',
        '           |     |        ',
        '   ________|_____|_____   ',
        '  /  O   o  o  o  o   O-< ',
        '  \\___________________/   '
      ];
      // Sunken castle (bottom-right)
      d.castle = [
        '  [_][_][_]/\\    [_][_][_]  ',
        '  |=._.-._/  \\._.=._.-._=|  ',
        '  |  [_]  |  |    [_]    |  ',
        '  |  =    |__|     =     |  ',
        '  |  [_]  /  \\   [_]_    |  ',
        '  |  _.-=|    |=-.   |   |  ',
        '  |_|_|__|____|__|___|___|  '
      ];
      // Stratified vertical lanes + organic non-parallel swimming parameters
      var fishCount = tier === 2 ? 22 : 11;
      var laneSpan = (h * 0.54) / Math.max(1, fishCount);
      for (i = 0; i < fishCount; i++) {
        var dir = (i % 2 === 0) ? 1 : -1;
        var sp = i % d.species.length;
        var pal = (i * 3) % d.palettes.length;
        var isShark = sp === 7;
        d.items.push({
          x: (i / fishCount) * (w + 180) - 90 + (Math.random() - 0.5) * 90,
          y: h * 0.19 + i * laneSpan + (Math.random() - 0.5) * 28,
          dir: dir,
          spd: (isShark ? 44 : (22 + Math.random() * 44)) * (sp === 0 || sp === 6 ? 1.25 : 0.92),
          vy: (Math.random() - 0.5) * 18,
          cadence: 0.6 + Math.random() * 1.4,
          sp: sp,
          pal: isShark ? 1 : pal,
          bobPh: Math.random() * 6.283,
          bobFreq: 0.9 + Math.random() * 1.3,
          bobAmp: 2 + Math.random() * 5,
          steerCD: 1.5 + Math.random() * 4
        });
      }
      // Surface ships (sailing ship + steamer tug)
      var shipCount = tier === 2 ? 2 : 1;
      for (i = 0; i < shipCount; i++) {
        d.extra.push({
          kind: i % 2,
          x: i === 0 ? w * 0.16 : w * 0.68,
          dir: i === 0 ? 1 : -1,
          spd: i === 0 ? 19 : 25,
          ph: Math.random() * 6.283
        });
      }
      // Deep-zone submarine cruising left & right above seabed
      d.sub = {
        x: w * 0.25,
        y: h * 0.77,
        dir: 1,
        spd: 28,
        ph: 0.5
      };
      // Rising ASCII bubbles + ship smoke puffs + swaying seaweed stalks
      var bubCount = tier === 2 ? 24 : 10;
      for (i = 0; i < bubCount; i++) {
        d.extra2.push({
          kind: 'b',
          x: Math.random() * w,
          y: h * (0.20 + Math.random() * 0.74),
          vy: 18 + Math.random() * 32,
          ph: Math.random() * 6.283,
          ch: i % 3 === 0 ? 'O' : (i % 3 === 1 ? 'o' : '.')
        });
      }
      // Pre-allocated smoke puff pool for steamer tugboat
      for (i = 0; i < 6; i++) {
        d.extra2.push({
          kind: 's',
          age: i * 0.45,
          life: 2.7,
          ox: (Math.random() - 0.5) * 6
        });
      }
      var weedCount = tier === 2 ? 14 : 7;
      for (i = 0; i < weedCount; i++) {
        var wxFrac = 0.03 + (i / weedCount) * 0.72;
        var inHintZone = (wxFrac > 0.30 && wxFrac < 0.70);
        d.extra2.push({
          kind: 'w',
          x: w * wxFrac + (Math.random() - 0.5) * 20,
          segs: inHintZone ? (2 + Math.floor(Math.random() * 2)) : (4 + Math.floor(Math.random() * 5)),
          ph: Math.random() * 6.283
        });
      }
      // Seabed fauna sprites (crabs, lobsters, rapanas) — strictly ES5, zero arrow tokens
      d.crabFrames = [
        {
          art: ['(\\  ___  /)', '  (o\\_/o)  ', ' / /   \\ \\ '],
          mask: ['cc  bbb  cc', '  bebbbeb  ', ' l l   l l ']
        },
        {
          art: [' (| ___ |) ', '  (o\\_/o)  ', '  / / \\ \\  '],
          mask: [' cc bbb cc ', '  bebbbeb  ', '  l l l l  ']
        }
      ];
      d.lobsterR = [
        {
          art: ['\\     __ __ __   __/', '>=((((((=====o)==[=<', '/      / / / /   ""\\'],
          mask: ['t     aa aa aa   fff', 'ttbbbbbbbbbbbebccccc', 't      l l l l   fff']
        },
        {
          art: ['|     __ __ __   __-', '>=((((((=====o)==[==', '|      \\ \\ \\ \\   ""-'],
          mask: ['t     aa aa aa   fff', 'ttbbbbbbbbbbbebccccc', 't      l l l l   fff']
        }
      ];
      d.lobsterL = [
        {
          art: ['\\__   __ __ __     /', '>=]==(o=====))))))=<', '/""   \\ \\ \\ \\      \\'],
          mask: ['fff   aa aa aa     t', 'cccccbebbbbbbbbbbbtt', 'fff   l l l l      t']
        },
        {
          art: ['-__   __ __ __     |', '==]==(o=====))))))=<', '-""   / / / /      |'],
          mask: ['fff   aa aa aa     t', 'cccccbebbbbbbbbbbbtt', 'fff   l l l l      t']
        }
      ];
      d.rapanaR = [
        {
          art: [' _(@)_ \' ', '(______)o'],
          mask: [' ssass f ', 'ssssssssf']
        },
        {
          art: [' _(@)_ " ', '(_(__)_)o'],
          mask: [' ssass f ', 'ssassassf']
        }
      ];
      d.rapanaL = [
        {
          art: [' \' _(@)_ ', 'o(______)'],
          mask: [' f ssass ', 'fssssssss']
        },
        {
          art: [' " _(@)_ ', 'o(_(__)_)'],
          mask: [' f ssass ', 'fssassass']
        }
      ];
      // Pre-allocated seabed fauna pool (bounded strictly left of sunken castle)
      d.seabed = [];
      var maxFaunaX = Math.max(200, w - 28 * 7.2 - 190);
      var crabCount = tier === 2 ? 3 : 1;
      var lobsterCount = tier === 2 ? 2 : 1;
      var rapanaCount = tier === 2 ? 5 : 2;
      for (i = 0; i < crabCount; i++) {
        d.seabed.push({
          kind: 'crab',
          x: 36 + ((i + 0.5) / crabCount) * (maxFaunaX - 36),
          dir: i % 2 === 0 ? 1 : -1,
          spd: 14 + Math.random() * 10,
          yOff: (i % 2) * 3,
          ph: Math.random() * 6.283,
          pauseCD: 2 + Math.random() * 4,
          pauseT: 0
        });
      }
      for (i = 0; i < lobsterCount; i++) {
        d.seabed.push({
          kind: 'lobster',
          x: 40 + ((i + 0.4) / lobsterCount) * (maxFaunaX - 80),
          dir: i % 2 === 0 ? 1 : -1,
          spd: 18 + Math.random() * 9,
          yOff: 5 + (i % 2) * 4,
          ph: Math.random() * 6.283,
          pauseCD: 3 + Math.random() * 4,
          pauseT: 0
        });
      }
      for (i = 0; i < rapanaCount; i++) {
        d.seabed.push({
          kind: 'rapana',
          x: 26 + ((i + 0.35) / rapanaCount) * (maxFaunaX - 26),
          dir: i % 2 === 0 ? 1 : -1,
          spd: 4 + Math.random() * 3.5,
          yOff: (i % 3) * 2,
          ph: Math.random() * 6.283,
          pauseCD: 4 + Math.random() * 6,
          pauseT: 0
        });
      }
    }
    return d;
  }

  function drawCornerBrackets(ctx, w, h, len, pad, color, lw) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1.5;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(pad, pad + len); ctx.lineTo(pad, pad); ctx.lineTo(pad + len, pad);
    // Top-right
    ctx.moveTo(w - pad - len, pad); ctx.lineTo(w - pad, pad); ctx.lineTo(w - pad, pad + len);
    // Bottom-left
    ctx.moveTo(pad, h - pad - len); ctx.lineTo(pad, h - pad); ctx.lineTo(pad + len, h - pad);
    // Bottom-right
    ctx.moveTo(w - pad - len, h - pad); ctx.lineTo(w - pad, h - pad); ctx.lineTo(w - pad, h - pad - len);
    ctx.stroke();
  }

  function renderThemeFrame(ctx, d, theme, w, h, progress, tier, dt, langPack) {
    d.time += dt;
    var t = d.time * 0.001;
    var p = clampNum(progress / 100, 0, 1);
    var ultra = tier === 2;
    var cx = w * 0.5;
    var cy = h * 0.5;
    var minDim = Math.min(w, h);
    var i, j, it, x, y, a, rad;

    // ===================== MATRIX =====================
    if (d.id === 'matrix') {
      ctx.fillStyle = 'rgba(4, 7, 9, 0.16)';
      ctx.fillRect(0, 0, w, h);

      // Subtle perspective cyber floor lines
      ctx.strokeStyle = 'rgba(0, 255, 136, 0.08)';
      ctx.lineWidth = 1;
      for (i = 1; i <= (ultra ? 5 : 3); i++) {
        y = h - i * (h * 0.045);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Multi-depth parallax rain + bright leading glyph
      ctx.font = (ultra ? 14 : 13) + 'px "Courier New", monospace';
      var charset = p > 0.55 ? d.charsB : d.charsA;
      var boost = 1 + p * 0.9;
      for (i = 0; i < d.items.length; i++) {
        it = d.items[i];
        x = i * d.colW;
        var ch = charset.charAt(Math.floor(Math.random() * charset.length));
        ctx.fillStyle = ultra && it.depth > 1 ? '#e2fff2' : (it.depth < 0.7 ? 'rgba(0,255,136,0.42)' : theme.accent);
        ctx.fillText(ch, x, it.y);
        if (ultra && it.y > 18) {
          ctx.fillStyle = 'rgba(0,255,136,0.38)';
          ctx.fillText(charset.charAt((it.seed + Math.floor(t * 9)) % charset.length), x, it.y - 16);
        }
        it.y += it.s * it.depth * boost * (dt * 0.065);
        if (it.y > h + 40 && Math.random() > 0.93) it.y = -20;
      }

      // Circuit / noise pulses
      if (ultra) {
        for (i = 0; i < d.extra.length; i++) {
          it = d.extra[i];
          a = 0.1 + 0.35 * (0.5 + 0.5 * Math.sin(t * 4 + it.ph));
          ctx.fillStyle = 'rgba(0, 194, 255,' + a.toFixed(2) + ')';
          ctx.fillRect(it.x, it.y, it.r, it.r);
        }
        // Moving horizontal scan beam
        var scanY = ((t * 90) % h);
        ctx.fillStyle = 'rgba(0, 255, 136, 0.08)';
        ctx.fillRect(0, scanY, w, 14);
        // Occasional glitch slice
        if (Math.random() < 0.045) {
          ctx.fillStyle = Math.random() < 0.5 ? 'rgba(0,255,136,0.11)' : 'rgba(0,194,255,0.09)';
          ctx.fillRect(0, Math.random() * h, w, 2 + Math.random() * 4);
        }
      }

      // Corner HUD brackets + hex address ticker
      drawCornerBrackets(ctx, w, h, 30, 22, 'rgba(0,255,136,0.48)', 1.5);
      ctx.font = '11px "Courier New", monospace';
      ctx.fillStyle = 'rgba(0,255,136,0.55)';
      ctx.fillText('MEM:0x' + Math.floor(4096 + p * 61440 + Math.sin(t * 5) * 120).toString(16).toUpperCase(), 32, h - 30);
      ctx.fillText('SYS:' + (ultra ? 'U-60' : 'B-30'), w - 92, h - 30);
      return;
    }

    ctx.clearRect(0, 0, w, h);

    // ===================== FIRE / ALCHEMY =====================
    if (d.id === 'fire') {
      // Layer 1: Progress-reactive molten forge core (pseudo-glow via layered circles)
      var coreR = minDim * (0.14 + p * 0.14 + Math.sin(t * 3.1) * 0.015);
      ctx.fillStyle = 'rgba(255, 75, 20, ' + (0.06 + p * 0.07).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(cx, cy, coreR * 1.9, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(255, 140, 35, ' + (0.08 + p * 0.08).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(cx, cy, coreR * 1.25, 0, 6.283); ctx.fill();
      if (ultra) {
        ctx.fillStyle = 'rgba(255, 225, 120, ' + (0.07 + p * 0.07).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(cx, cy, coreR * 0.72, 0, 6.283); ctx.fill();
      }

      // Layer 2: Flame wave tongues rising along bottom (ultra)
      if (ultra) {
        ctx.fillStyle = 'rgba(255, 80, 18, 0.16)';
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (i = 0; i < d.extra2.length; i++) {
          it = d.extra2[i];
          var fh = (26 + p * 54) * it.amp + Math.sin(t * 5.2 + it.ph) * 18;
          ctx.lineTo(it.frac * w, h - fh);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      }

      // Layer 3: 3 nested counter-rotating alchemical rings with degree ticks
      rad = minDim * 0.31;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = 'rgba(255,170,43,0.34)';
      ctx.lineWidth = ultra ? 2 : 1.5;
      ctx.beginPath(); ctx.arc(0, 0, rad, 0, 6.283); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,95,30,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(0, 0, rad * 1.12, 0, 6.283); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.78, 0, 6.283); ctx.stroke();

      // Tick marks on outer ring
      ctx.rotate(t * 0.18);
      ctx.strokeStyle = 'rgba(255,200,100,0.32)';
      var ticks = ultra ? 24 : 12;
      ctx.beginPath();
      for (i = 0; i < ticks; i++) {
        a = (i / ticks) * 6.283;
        var tLen = (i % 3 === 0) ? 14 : 7;
        ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        ctx.lineTo(Math.cos(a) * (rad + tLen), Math.sin(a) * (rad + tLen));
      }
      ctx.stroke();

      // Layer 4: Dual counter-rotating triangles (hexagram) + glowing vertex nodes
      ctx.rotate(t * 0.22);
      ctx.strokeStyle = 'rgba(255,130,30,0.38)';
      ctx.lineWidth = ultra ? 1.8 : 1.2;
      ctx.beginPath();
      for (i = 0; i < 3; i++) {
        a = i * 2.0944;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad * 0.92, Math.sin(a) * rad * 0.92);
        else ctx.lineTo(Math.cos(a) * rad * 0.92, Math.sin(a) * rad * 0.92);
      }
      ctx.closePath();
      ctx.stroke();

      if (ultra) {
        ctx.rotate(-t * 0.56);
        ctx.strokeStyle = 'rgba(255,210,110,0.35)';
        ctx.beginPath();
        for (i = 0; i < 3; i++) {
          a = i * 2.0944 + 1.0472;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad * 0.84, Math.sin(a) * rad * 0.84);
          else ctx.lineTo(Math.cos(a) * rad * 0.84, Math.sin(a) * rad * 0.84);
        }
        ctx.closePath();
        ctx.stroke();

        // Orbiting rune nodes
        for (i = 0; i < d.extra.length; i++) {
          it = d.extra[i];
          var na = it.ang + t * 0.4;
          var nx = Math.cos(na) * rad * 0.78;
          var ny = Math.sin(na) * rad * 0.78;
          a = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(t * 4 + it.ph));
          ctx.fillStyle = 'rgba(255,220,120,' + a.toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(nx, ny, 2.8, 0, 6.283); ctx.fill();
        }
      }

      // Layer 5: Progress arc on alchemy ring
      ctx.rotate(0);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,215,90,0.68)';
      ctx.lineWidth = ultra ? 3 : 2;
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 1.12, -1.5708, -1.5708 + 6.283 * p);
      ctx.stroke();

      // Layer 6: Rising multi-size embers with pseudo-glow halo
      for (i = 0; i < d.items.length; i++) {
        it = d.items[i];
        it.y -= it.vy * (0.8 + p * 0.6) * (dt * 0.06);
        it.x += it.vx + Math.sin(t * 2.2 + i) * 0.45;
        it.life += 0.0042;
        if (it.y < -12 || it.life > 1) {
          it.x = Math.random() * w;
          it.y = h + 10;
          it.life = 0;
        }
        a = (1 - it.life) * 0.9;
        if (ultra && it.kind === 0) {
          ctx.fillStyle = 'rgba(255,120,25,' + (a * 0.25).toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(it.x, it.y, it.r * 2.6, 0, 6.283); ctx.fill();
        }
        ctx.fillStyle = it.kind === 0 ? 'rgba(255,235,150,' + a.toFixed(2) + ')' : 'rgba(255,95,25,' + a.toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, 6.283); ctx.fill();
      }
      return;
    }

    // ===================== BIOLAB =====================
    if (d.id === 'biolab') {
      // Layer 1: Subtle microscope grid
      if (ultra) {
        ctx.strokeStyle = 'rgba(24,242,158,0.06)';
        ctx.lineWidth = 1;
        var gStep = 64;
        ctx.beginPath();
        for (x = 0; x < w; x += gStep) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
        for (y = 0; y < h; y += gStep) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
        ctx.stroke();
      }

      // Layer 2: Floating translucent organelle cells with nuclei
      for (i = 0; i < d.extra.length; i++) {
        it = d.extra[i];
        it.x += it.vx; it.y += it.vy;
        if (it.x < -it.r) it.x = w + it.r;
        if (it.x > w + it.r) it.x = -it.r;
        if (it.y < -it.r) it.y = h + it.r;
        if (it.y > h + it.r) it.y = -it.r;
        var cr = it.r * (0.94 + Math.sin(t * 1.6 + it.ph) * 0.06);
        ctx.strokeStyle = 'rgba(56,217,255,0.20)';
        ctx.lineWidth = 1.5;
        ctx.fillStyle = 'rgba(24,242,158,0.045)';
        ctx.beginPath(); ctx.arc(it.x, it.y, cr, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(56,217,255,0.22)';
        ctx.beginPath(); ctx.arc(it.x + cr * 0.12, it.y - cr * 0.08, cr * 0.28, 0, 6.283); ctx.fill();
      }

      // Layer 3: Concentric microscope reticle + rotating scanner wedge
      rad = minDim * 0.34;
      ctx.strokeStyle = 'rgba(24,242,158,0.20)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 6.283); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, rad * 0.72, 0, 6.283); ctx.stroke();
      // Crosshair
      ctx.beginPath();
      ctx.moveTo(cx - rad - 18, cy); ctx.lineTo(cx - rad * 0.72, cy);
      ctx.moveTo(cx + rad * 0.72, cy); ctx.lineTo(cx + rad + 18, cy);
      ctx.moveTo(cx, cy - rad - 18); ctx.lineTo(cx, cy - rad * 0.72);
      ctx.moveTo(cx, cy + rad * 0.72); ctx.lineTo(cx, cy + rad + 18);
      ctx.stroke();
      if (ultra) {
        var sweep = t * 0.9;
        ctx.fillStyle = 'rgba(24,242,158,0.08)';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, rad, sweep, sweep + 0.42);
        ctx.closePath();
        ctx.fill();
      }

      // Layer 4: 3D-projected DNA double helix with pseudo-glow nodes
      var amp = Math.min(w * 0.18, 150);
      var count = ultra ? 30 : 18;
      var span = Math.min(h * 0.76, 500);
      var topY = (h - span) * 0.5;
      for (i = 0; i < count; i++) {
        var norm = i / (count - 1);
        var py = topY + norm * span;
        var ang = norm * 7.6 + t * (1.7 + p * 0.9);
        var x1 = cx + Math.sin(ang) * amp;
        var x2 = cx - Math.sin(ang) * amp;
        var z1 = Math.cos(ang);
        ctx.strokeStyle = 'rgba(24,242,158,0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x1, py); ctx.lineTo(x2, py); ctx.stroke();

        var r1 = ultra ? 3.8 + z1 * 1.4 : 2.8;
        var r2 = ultra ? 3.8 - z1 * 1.4 : 2.8;
        if (ultra && z1 > 0.2) {
          ctx.fillStyle = 'rgba(24,242,158,0.18)';
          ctx.beginPath(); ctx.arc(x1, py, r1 * 2.2, 0, 6.283); ctx.fill();
        }
        ctx.fillStyle = 'rgba(24,242,158,' + (0.45 + 0.5 * ((z1 + 1) * 0.5)).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(x1, py, r1, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(56,217,255,' + (0.45 + 0.5 * ((-z1 + 1) * 0.5)).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(x2, py, r2, 0, 6.283); ctx.fill();
      }

      // Layer 5: Bio-spores
      for (i = 0; i < d.items.length; i++) {
        it = d.items[i];
        it.x += it.vx; it.y += it.vy;
        if (it.y < -10) { it.y = h + 10; it.x = Math.random() * w; }
        if (it.x < -10) it.x = w + 10;
        if (it.x > w + 10) it.x = -10;
        a = 0.28 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2 + it.ph));
        ctx.fillStyle = i % 4 === 0 ? 'rgba(56,217,255,' + a.toFixed(2) + ')' : 'rgba(24,242,158,' + a.toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, 6.283); ctx.fill();
      }

      // Layer 6: Live ECG heartbeat waveform & horizontal scanner bar
      if (ultra) {
        var ecgY = h * 0.84;
        ctx.strokeStyle = 'rgba(24,242,158,0.52)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (x = w * 0.12; x <= w * 0.88; x += 6) {
          var u = ((x - w * 0.12) / 140 - t * 1.4) % 1;
          if (u < 0) u += 1;
          var dy = 0;
          if (u > 0.42 && u < 0.46) dy = -10;
          else if (u >= 0.46 && u < 0.50) dy = 18;
          else if (u >= 0.50 && u < 0.55) dy = -26;
          else if (u >= 0.55 && u < 0.60) dy = 12;
          else dy = Math.sin(x * 0.05 + t * 2) * 1.5;
          if (x === w * 0.12) ctx.moveTo(x, ecgY + dy);
          else ctx.lineTo(x, ecgY + dy);
        }
        ctx.stroke();

        var syLine = h * (0.08 + p * 0.84);
        ctx.fillStyle = 'rgba(24,242,158,0.16)';
        ctx.fillRect(0, syLine, w, 2);
      }
      drawCornerBrackets(ctx, w, h, 26, 20, 'rgba(24,242,158,0.35)', 1.2);
      return;
    }

    // ===================== COSMOS / WARP =====================
    if (d.id === 'cosmos') {
      // Layer 1: Soft nebula clouds (pseudo-glow radial blobs)
      if (ultra) {
        for (i = 0; i < d.extra.length; i++) {
          it = d.extra[i];
          var nx = w * (it.fx + Math.sin(t * 0.12 + i) * 0.02);
          var ny = h * (it.fy + Math.cos(t * 0.1 + i) * 0.02);
          ctx.fillStyle = it.col;
          ctx.beginPath();
          ctx.arc(nx, ny, minDim * it.fr, 0, 6.283);
          ctx.fill();
        }
      }

      // Layer 2: 3D warp starfield with progress acceleration
      var warp = 0.007 + p * 0.026;
      for (i = 0; i < d.items.length; i++) {
        it = d.items[i];
        it.pz = it.z;
        it.z -= warp * (dt / 16.6);
        if (it.z <= 0.04) {
          it.x = (Math.random() - 0.5) * 2;
          it.y = (Math.random() - 0.5) * 2;
          it.z = 1; it.pz = 1;
        }
        var sx = cx + (it.x / it.z) * cx;
        var sy = cy + (it.y / it.z) * cy;
        var px = cx + (it.x / it.pz) * cx;
        var py2 = cy + (it.y / it.pz) * cy;
        a = clampNum(1 - it.z, 0.14, 1);
        ctx.strokeStyle = it.c === 0
          ? 'rgba(155,125,255,' + a.toFixed(2) + ')'
          : (it.c === 1 ? 'rgba(92,225,255,' + a.toFixed(2) + ')' : 'rgba(255,255,255,' + (a * 0.85).toFixed(2) + ')');
        ctx.lineWidth = ultra ? 1 + a * 2 : 1.2;
        ctx.beginPath(); ctx.moveTo(px, py2); ctx.lineTo(sx, sy); ctx.stroke();
      }

      // Layer 3: Gravitational core glow + ringed planet accretion halo
      rad = minDim * (0.16 + p * 0.06);
      ctx.fillStyle = 'rgba(92,225,255,0.06)';
      ctx.beginPath(); ctx.arc(cx, cy, rad * 1.9, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(155,125,255,0.09)';
      ctx.beginPath(); ctx.arc(cx, cy, rad * 1.25, 0, 6.283); ctx.fill();

      // Tilted orbital ellipse
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.26);
      ctx.strokeStyle = 'rgba(92,225,255,0.28)';
      ctx.lineWidth = ultra ? 2 : 1.2;
      ctx.beginPath();
      for (i = 0; i <= 48; i++) {
        a = (i / 48) * 6.283;
        x = Math.cos(a) * rad * 1.95;
        y = Math.sin(a) * rad * 0.48;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      // Orbiting satellite beacon
      var satA = t * 1.1;
      ctx.fillStyle = '#e6f4ff';
      ctx.beginPath(); ctx.arc(Math.cos(satA) * rad * 1.95, Math.sin(satA) * rad * 0.48, ultra ? 4 : 3, 0, 6.283); ctx.fill();
      ctx.restore();

      // Layer 4: Dual warp-charge progress arcs
      var oRad = minDim * 0.31;
      ctx.strokeStyle = 'rgba(92,225,255,0.20)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, oRad, 0, 6.283); ctx.stroke();
      ctx.strokeStyle = 'rgba(92,225,255,0.72)';
      ctx.lineWidth = ultra ? 3 : 2;
      ctx.beginPath(); ctx.arc(cx, cy, oRad, -1.5708, -1.5708 + 6.283 * (0.04 + 0.96 * p)); ctx.stroke();
      if (ultra) {
        ctx.strokeStyle = 'rgba(155,125,255,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, oRad + 12, 1.5708, 1.5708 - 6.283 * p, true); ctx.stroke();
      }

      // Layer 5: Meteors / comets
      for (i = 0; i < d.extra2.length; i++) {
        it = d.extra2[i];
        it.wait -= dt * 0.001;
        if (it.wait <= 0) {
          it.x += it.vx * (dt / 16.6);
          it.y += it.vy * (dt / 16.6);
          ctx.strokeStyle = 'rgba(200,245,255,0.75)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(it.x, it.y);
          ctx.lineTo(it.x - it.len, it.y - it.len * (it.vy / it.vx));
          ctx.stroke();
          if (it.x > w + 140 || it.y > h + 100) {
            it.x = -60;
            it.y = Math.random() * h * 0.55;
            it.wait = 1.5 + Math.random() * 4;
          }
        }
      }

      // Layer 6: High-progress jump flash burst
      if (ultra && p > 0.88) {
        var ba = ((p - 0.88) / 0.12) * 0.4;
        ctx.strokeStyle = 'rgba(200,245,255,' + ba.toFixed(2) + ')';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (i = 0; i < 12; i++) {
          a = (i / 12) * 6.283 + t * 0.4;
          ctx.moveTo(cx + Math.cos(a) * oRad * 0.5, cy + Math.sin(a) * oRad * 0.5);
          ctx.lineTo(cx + Math.cos(a) * minDim * 0.65, cy + Math.sin(a) * minDim * 0.65);
        }
        ctx.stroke();
      }
      drawCornerBrackets(ctx, w, h, 24, 22, 'rgba(92,225,255,0.32)', 1.2);
      return;
    }

    // ===================== OCEAN / DEPTH =====================
    if (d.id === 'ocean') {
      // Layer 1: Depth darkening fog
      ctx.fillStyle = 'rgba(1, 8, 16, ' + (p * 0.35).toFixed(2) + ')';
      ctx.fillRect(0, 0, w, h);

      // Layer 2: Volumetric caustic light shafts
      var rays = ultra ? 6 : 3;
      for (i = 0; i < rays; i++) {
        var rx = w * (0.12 + (i / rays) * 0.78) + Math.sin(t * 0.5 + i * 1.7) * 48;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(46,242,226,0.045)' : 'rgba(45,156,255,0.035)';
        ctx.beginPath();
        ctx.moveTo(rx - 28, 0);
        ctx.lineTo(rx + 46, 0);
        ctx.lineTo(rx + 170, h);
        ctx.lineTo(rx - 100, h);
        ctx.closePath();
        ctx.fill();
      }

      // Layer 3: Sonar radar ring + sweeping beam + fading blips
      var sRad = minDim * 0.31;
      ctx.strokeStyle = 'rgba(46,242,226,0.20)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, sRad, 0, 6.283); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, sRad * 0.65, 0, 6.283); ctx.stroke();
      var beam = (t * 1.25) % 6.283;
      ctx.fillStyle = 'rgba(46,242,226,0.09)';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, sRad, beam - 0.38, beam); ctx.closePath(); ctx.fill();
      for (i = 0; i < d.extra2.length; i++) {
        it = d.extra2[i];
        var diff = Math.abs(Math.sin((beam - it.ang) * 0.5));
        if (diff < 0.35) {
          var ba2 = (1 - diff / 0.35) * 0.8;
          ctx.fillStyle = 'rgba(46,242,226,' + ba2.toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(cx + Math.cos(it.ang) * sRad * it.dist, cy + Math.sin(it.ang) * sRad * it.dist, ultra ? 4 : 3, 0, 6.283);
          ctx.fill();
        }
      }

      // Layer 4: Bioluminescent jellyfish silhouettes with trailing tendrils (ultra)
      if (ultra) {
        for (i = 0; i < d.extra.length; i++) {
          it = d.extra[i];
          it.y -= it.vy;
          var jx = it.x + Math.sin(t * 0.9 + it.ph) * 20;
          if (it.y < -60) { it.y = h + 50; it.x = w * (0.12 + Math.random() * 0.76); }
          var jr = it.r * (0.9 + 0.14 * Math.sin(t * 3.1 + it.ph));
          ctx.fillStyle = 'rgba(46,242,226,0.12)';
          ctx.strokeStyle = 'rgba(46,242,226,0.34)';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(jx, it.y, jr, 3.1416, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(45,156,255,0.28)';
          for (j = -1; j <= 1; j++) {
            ctx.beginPath();
            ctx.moveTo(jx + j * jr * 0.45, it.y);
            ctx.lineTo(jx + j * jr * 0.55 + Math.sin(t * 3 + j + it.ph) * 8, it.y + jr * 2.2);
            ctx.stroke();
          }
        }
      }

      // Layer 5: Multi-size bubbles with specular highlight crescent
      for (i = 0; i < d.items.length; i++) {
        it = d.items[i];
        it.y -= it.vy * (dt * 0.055);
        var bx = it.x + Math.sin(t * 1.4 + it.ph) * 14;
        if (it.y < -12) { it.y = h + 12; it.x = Math.random() * w; }
        ctx.strokeStyle = 'rgba(46,242,226,0.48)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(bx, it.y, it.r, 0, 6.283); ctx.stroke();
        if (ultra && it.r > 2.8) {
          ctx.fillStyle = 'rgba(210,255,255,0.65)';
          ctx.beginPath(); ctx.arc(bx - it.r * 0.32, it.y - it.r * 0.32, it.r * 0.22, 0, 6.283); ctx.fill();
        }
      }

      // Layer 6: Left & right depth-scale ruler ticks (0m -> 3000m)
      ctx.strokeStyle = 'rgba(46,242,226,0.32)';
      ctx.lineWidth = 1;
      for (i = 0; i <= 10; i++) {
        y = h * (0.14 + i * 0.072);
        var rLen = (i % 5 === 0) ? 18 : 9;
        ctx.beginPath();
        ctx.moveTo(20, y); ctx.lineTo(20 + rLen, y);
        ctx.moveTo(w - 20, y); ctx.lineTo(w - 20 - rLen, y);
        ctx.stroke();
      }
      ctx.font = '11px "Courier New", monospace';
      ctx.fillStyle = 'rgba(46,242,226,0.65)';
      ctx.fillText((langPack && langPack.depth ? langPack.depth : 'DEPTH') + ' ' + Math.round(p * 3000) + 'm', 20, h - 22);
      return;
    }

    // ===================== RETRO ARCADE / CRT =====================
    if (d.id === 'retro') {
      var horizon = h * 0.54;

      // Layer 1: 3-layer parallax starfield
      for (i = 0; i < d.items.length; i++) {
        it = d.items[i];
        it.x -= it.layer * (0.12 + p * 0.25) * (dt / 16.6);
        if (it.x < 0) it.x = w;
        a = 0.3 + 0.6 * (0.5 + 0.5 * Math.sin(t * 2.8 + it.ph));
        ctx.fillStyle = it.layer === 1 ? 'rgba(255,61,199,' + a.toFixed(2) + ')' : 'rgba(0,240,255,' + a.toFixed(2) + ')';
        ctx.fillRect(it.x, it.y, it.s, it.s);
      }

      // Layer 2: Shooting laser streaks (ultra)
      if (ultra) {
        for (i = 0; i < d.extra2.length; i++) {
          it = d.extra2[i];
          it.wait -= dt * 0.001;
          if (it.wait <= 0) {
            it.x += it.spd * (dt / 16.6);
            ctx.strokeStyle = i % 2 === 0 ? 'rgba(0,240,255,0.65)' : 'rgba(255,61,199,0.65)';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(it.x, it.y); ctx.lineTo(it.x - 95, it.y); ctx.stroke();
            if (it.x > w + 120) { it.x = -120; it.y = h * (0.08 + Math.random() * 0.32); it.wait = 1.6 + Math.random() * 4; }
          }
        }
      }

      // Layer 3: Segmented synthwave sun with glowing halo & animated cutout slices
      var sunR = minDim * (0.15 + Math.sin(t * 1.4) * 0.006);
      var sunY = horizon - sunR * 0.28;
      ctx.fillStyle = 'rgba(255,61,199,0.12)';
      ctx.beginPath(); ctx.arc(cx, sunY, sunR * 1.45, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(255,105,180,0.34)';
      ctx.beginPath(); ctx.arc(cx, sunY, sunR, 0, 6.283); ctx.fill();
      ctx.fillStyle = theme.bg;
      for (i = 0; i < 6; i++) {
        var slY = sunY + (i * (sunR * 0.145)) + ((t * 10) % (sunR * 0.145));
        if (slY < sunY + sunR && slY > sunY - sunR * 0.1) {
          ctx.fillRect(cx - sunR - 2, slY, sunR * 2 + 4, 2 + i * 1.3);
        }
      }

      // Layer 4: Neon mountain horizon skyline (ultra)
      if (ultra && d.extra.length > 0) {
        ctx.fillStyle = 'rgba(13,4,24,0.92)';
        ctx.strokeStyle = 'rgba(0,240,255,0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, horizon);
        for (i = 0; i < d.extra.length; i++) {
          ctx.lineTo(d.extra[i].fx * w, horizon - d.extra[i].fh * h);
        }
        ctx.lineTo(w, horizon);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Layer 5: Scrolling 3D perspective synthwave grid (+ chromatic echo on ultra)
      var hLines = ultra ? 13 : 8;
      var scroll = (t * (0.75 + p * 0.9)) % 1;
      ctx.strokeStyle = 'rgba(255,61,199,0.42)';
      ctx.lineWidth = 1.2;
      for (i = 0; i < hLines; i++) {
        var gf = (i + scroll) / hLines;
        var gy = horizon + gf * gf * (h - horizon);
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(0,240,255,0.30)';
      var vLines = ultra ? 14 : 9;
      for (i = -vLines; i <= vLines; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 18, horizon);
        ctx.lineTo(cx + i * (w * 0.115), h);
        ctx.stroke();
      }
      if (ultra) {
        ctx.strokeStyle = 'rgba(255,61,199,0.16)';
        ctx.beginPath(); ctx.moveTo(0, horizon); ctx.lineTo(w, horizon); ctx.stroke();
        // VHS tracking beam
        var vhsY = ((t * 110) % h);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(0, vhsY, w, 18);
      }

      // Layer 6: Arcade CRT bezel brackets
      drawCornerBrackets(ctx, w, h, 34, 18, 'rgba(255,61,199,0.52)', 2);
      return;
    }

    // ===================== AQUARIUM / UNDERWATER ASCII WORLD =====================
    if (d.id === 'aquarium') {
      var fontSize = ultra ? 12 : 11;
      var cw = ultra ? 7.2 : 6.8;
      var lh = ultra ? 12.5 : 11.5;
      ctx.font = fontSize + 'px "Courier New", Courier, monospace';
      ctx.textBaseline = 'top';
      var dtSec = dt * 0.001;
      var waterY = Math.round(h * 0.125);

      // Layer 1: Animated top cyan waterline (~) & scrolling wave ripples (^^^)
      var colsTop = Math.ceil(w / cw) + 2;
      var waveShift = Math.floor(t * 5) % 8;
      var waveStr = '';
      var rip1 = '';
      var rip2 = '';
      for (i = 0; i < colsTop; i++) {
        waveStr += '~';
        var m1 = (i + waveShift) % 8;
        rip1 += (m1 < 3 ? '^' : ' ');
        var m2 = (i + 8 - waveShift) % 10;
        rip2 += (m2 < 4 ? '^' : ' ');
      }
      ctx.fillStyle = '#3ee8d8';
      ctx.fillText(waveStr, 0, waterY);
      ctx.fillStyle = 'rgba(62, 232, 216, 0.55)';
      ctx.fillText(rip1, 0, waterY + lh);
      if (ultra) {
        ctx.fillStyle = 'rgba(62, 232, 216, 0.30)';
        ctx.fillText(rip2, 0, waterY + lh * 2);
      }

      // Layer 2: Unmistakable sailing ship & steamer tugboat on top waterline (+ animated smoke)
      for (i = 0; i < d.extra.length; i++) {
        var sh = d.extra[i];
        sh.x += sh.dir * sh.spd * (1 + p * 0.35) * dtSec;
        if (sh.dir > 0 && sh.x > w + 210) sh.x = -200;
        if (sh.dir < 0 && sh.x < -210) sh.x = w + 190;
        var sSpec = d.ships[sh.kind];
        var sArt = sh.dir > 0 ? sSpec.r : sSpec.l;
        var sy = waterY - sArt.length * lh + lh * 1.15 + Math.sin(t * 1.9 + sh.ph) * 2.5;
        for (j = 0; j < sArt.length; j++) {
          if (sSpec.kind === 'sail') {
            ctx.fillStyle = j === 0 ? '#f87171' : (j <= 3 ? '#f1f5f9' : '#d97706');
          } else {
            ctx.fillStyle = j <= 1 ? '#ef4444' : (j <= 3 ? '#e2e8f0' : '#f59e0b');
          }
          ctx.fillText(sArt[j], sh.x, sy + j * lh);
        }
        // Steamer smoke puffs rising from smokestack
        if (sSpec.kind === 'steam') {
          var stackX = sh.x + (sh.dir > 0 ? 7.5 : 15.5) * cw;
          for (j = 0; j < d.extra2.length; j++) {
            var sm = d.extra2[j];
            if (sm.kind !== 's') continue;
            sm.age += dtSec;
            if (sm.age > sm.life) sm.age = 0;
            var fracS = sm.age / sm.life;
            var smY = sy - lh * (0.4 + fracS * 2.4);
            var smX = stackX - sh.dir * fracS * 26 + Math.sin(t * 3 + j) * 3 + sm.ox;
            var smA = (1 - fracS) * 0.72;
            ctx.fillStyle = 'rgba(203,213,225,' + smA.toFixed(2) + ')';
            ctx.fillText(fracS < 0.35 ? 'o' : (fracS < 0.7 ? 'O' : '~'), smX, smY);
          }
        }
      }

      // Layer 3: Swaying green ASCII seaweed stalks along bottom
      for (i = 0; i < d.extra2.length; i++) {
        it = d.extra2[i];
        if (it.kind === 'w') {
          ctx.fillStyle = '#4ade80';
          for (j = 0; j < it.segs; j++) {
            var sw = Math.sin(t * 2.1 + it.ph + j * 0.6) > 0 ? ')' : '(';
            var wx = it.x + Math.sin(t * 1.6 + it.ph + j * 0.4) * 3;
            ctx.fillText(sw, wx, h - 18 - j * lh);
          }
        }
      }

      // Layer 4: Sunken ASCII castle in bottom-right with fluttering red flag
      var casW = 28 * cw;
      var casH = d.castle.length * lh;
      var casX = w - casW - 18;
      var casY = h - casH - 10;
      if (casX > 120) {
        var flagY = casY - lh * 2;
        var flagGlyph = Math.sin(t * 5) > 0 ? '|~~' : '|>>';
        ctx.fillStyle = '#d1d5db';
        ctx.fillText('|', casX + 12 * cw, casY - lh);
        ctx.fillStyle = '#ef4444';
        ctx.fillText(flagGlyph, casX + 12 * cw, flagY);
        for (j = 0; j < d.castle.length; j++) {
          ctx.fillStyle = j === 0 ? '#f59e0b' : (j === 1 ? '#fb923c' : '#94a3b8');
          ctx.fillText(d.castle[j], casX, casY + j * lh);
        }
      }

      // Layer 4b: Seabed fauna (crabs, lobsters, rapanas) left of sunken castle
      var sandLine = '';
      var sandCols = Math.ceil(w / cw);
      for (i = 0; i < sandCols; i++) {
        sandLine += (i % 11 === 0 ? '_' : (i % 7 === 0 ? '.' : ' '));
      }
      ctx.fillStyle = 'rgba(217, 179, 108, 0.28)';
      ctx.fillText(sandLine, 0, h - 13);

      if (d.seabed && d.seabed.length) {
        var faunaMinX = 16;
        var faunaMaxX = Math.max(180, w - casW - 48);
        for (i = 0; i < d.seabed.length; i++) {
          var fb = d.seabed[i];
          var spW = fb.kind === 'lobster' ? 20 * cw : (fb.kind === 'crab' ? 11 * cw : 9 * cw);
          var fRight = Math.max(faunaMinX + 40, faunaMaxX - spW);

          // Organic walk / pause cycle
          if (fb.pauseT > 0) {
            fb.pauseT -= dtSec;
          } else {
            fb.x += fb.dir * fb.spd * (1 + p * 0.2) * dtSec;
            fb.pauseCD -= dtSec;
            if (fb.pauseCD <= 0) {
              fb.pauseT = fb.kind === 'rapana' ? (0.8 + Math.random() * 1.4) : (0.5 + Math.random() * 1.1);
              fb.pauseCD = (fb.kind === 'rapana' ? 4 : 2.5) + Math.random() * 4;
            }
          }
          if (fb.x < faunaMinX) { fb.x = faunaMinX; fb.dir = 1; }
          else if (fb.x > fRight) { fb.x = fRight; fb.dir = -1; }

          var frameIdx;
          var fSprite;
          if (fb.kind === 'crab') {
            frameIdx = fb.pauseT > 0
              ? (Math.floor(t * 7 + fb.ph) % 2)
              : (Math.floor(t * 4.5 + fb.ph) % 2);
            fSprite = d.crabFrames[frameIdx];
          } else if (fb.kind === 'lobster') {
            frameIdx = Math.floor(t * 3.8 + fb.ph) % 2;
            fSprite = fb.dir > 0 ? d.lobsterR[frameIdx] : d.lobsterL[frameIdx];
          } else {
            frameIdx = Math.floor(t * 1.8 + fb.ph) % 2;
            fSprite = fb.dir > 0 ? d.rapanaR[frameIdx] : d.rapanaL[frameIdx];
          }

          var fRows = fSprite.art.length;
          var fBaseY = h - 14 - fRows * lh - fb.yOff + (fb.kind === 'crab' && fb.pauseT <= 0 ? Math.sin(t * 9 + fb.ph) * 0.9 : 0);
          for (j = 0; j < fRows; j++) {
            var fStr = fSprite.art[j];
            var fMsk = fSprite.mask[j];
            var fRowY = fBaseY + j * lh;
            for (var fc = 0; fc < fStr.length; fc++) {
              var fch = fStr.charAt(fc);
              if (fch === ' ') continue;
              var fmk = fMsk ? fMsk.charAt(fc) : 'b';
              if (fmk === 'e') ctx.fillStyle = '#ffffff';
              else if (fb.kind === 'crab') {
                ctx.fillStyle = fmk === 'c' ? '#fb7185' : (fmk === 'l' ? '#f97316' : '#ef4444');
              } else if (fb.kind === 'lobster') {
                ctx.fillStyle = fmk === 'c' ? '#fb7185' : (fmk === 't' ? '#ea580c' : (fmk === 'f' || fmk === 'l' ? '#f97316' : (fmk === 'a' ? '#ef4444' : '#dc2626')));
              } else {
                ctx.fillStyle = fmk === 'a' ? '#fde68a' : (fmk === 'f' ? '#fef3c7' : (fch === '(' || fch === ')' ? '#d97706' : '#fbbf24'));
              }
              ctx.fillText(fch, fb.x + fc * cw, fRowY);
            }
          }
        }
      }

      // Layer 5: Deep-zone cruising ASCII submarine (periscope, portholes, spinning propeller)
      if (d.sub) {
        var sb = d.sub;
        sb.x += sb.dir * sb.spd * (1 + p * 0.3) * dtSec;
        if (sb.dir > 0 && sb.x > w + 220) { sb.dir = -1; sb.y = h * (0.71 + Math.random() * 0.08); }
        if (sb.dir < 0 && sb.x < -220) { sb.dir = 1; sb.y = h * (0.71 + Math.random() * 0.08); }
        var subArt = sb.dir > 0 ? d.subR : d.subL;
        var sby = sb.y + Math.sin(t * 1.1 + sb.ph) * 5;
        for (j = 0; j < subArt.length; j++) {
          var sRow = subArt[j];
          for (var sc = 0; sc < sRow.length; sc++) {
            var sch = sRow.charAt(sc);
            if (sch === ' ') continue;
            if (sch === 'o' || sch === 'O') ctx.fillStyle = '#fef08a';
            else if (j <= 1) ctx.fillStyle = '#94a3b8';
            else ctx.fillStyle = '#eab308';
            ctx.fillText(sch, sb.x + sc * cw, sby + j * lh);
          }
        }
        // Animated propeller wake bubbles
        var propX = sb.x + (sb.dir > 0 ? -1.2 : 25.5) * cw;
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(Math.floor(t * 12) % 2 === 0 ? '*' : 'x', propX, sby + 3 * lh);
        ctx.fillStyle = 'rgba(180,240,255,0.65)';
        ctx.fillText('o  .  O', propX - sb.dir * (3 * cw + (Math.floor(t * 10) % 10)), sby + 3 * lh);
      }

      // Layer 6: Organic non-parallel school of authentic asciiquarium fish
      var yMin = waterY + lh * 3.5;
      var yMax = h * 0.67;
      var speedMul = 1 + p * 0.45;
      for (i = 0; i < d.items.length; i++) {
        var fi = d.items[i];
        fi.steerCD -= dtSec;
        if (fi.steerCD <= 0) {
          fi.vy += (Math.random() - 0.5) * 20;
          fi.vy = clampNum(fi.vy, -24, 24);
          fi.steerCD = 2 + Math.random() * 4;
        }
        for (j = i + 1; j < d.items.length; j++) {
          var fj = d.items[j];
          if (fi.dir === fj.dir) {
            var dxp = Math.abs(fi.x - fj.x);
            var dyp = fi.y - fj.y;
            if (dxp < 145 && Math.abs(dyp) < 54) {
              var nudge = (dyp >= 0 ? 1 : -1) * 22 * dtSec;
              fi.vy = clampNum(fi.vy + nudge, -28, 28);
              fj.vy = clampNum(fj.vy - nudge, -28, 28);
            }
          }
        }
      }

      for (i = 0; i < d.items.length; i++) {
        it = d.items[i];
        var cadence = 0.76 + 0.34 * Math.sin(t * it.cadence + it.bobPh);
        it.x += it.dir * it.spd * cadence * speedMul * dtSec;
        it.y += it.vy * dtSec;
        if (it.y < yMin) { it.y = yMin; it.vy = Math.abs(it.vy) * 0.7 + 4; }
        else if (it.y > yMax) { it.y = yMax; it.vy = -Math.abs(it.vy) * 0.7 - 4; }

        if (it.dir > 0 && it.x > w + 160) {
          it.x = -150;
          it.y = yMin + Math.random() * (yMax - yMin);
          it.vy = (Math.random() - 0.5) * 22;
        } else if (it.dir < 0 && it.x < -160) {
          it.x = w + 140;
          it.y = yMin + Math.random() * (yMax - yMin);
          it.vy = (Math.random() - 0.5) * 22;
        }
        var spec = d.species[it.sp];
        var pal = d.palettes[it.pal];
        var art = it.dir > 0 ? spec.r : spec.l;
        var mask = it.dir > 0 ? spec.rm : spec.lm;
        var fy = it.y + Math.sin(t * it.bobFreq + it.bobPh) * it.bobAmp;
        for (j = 0; j < art.length; j++) {
          var rowStr = art[j];
          var rowMask = mask[j];
          var ry = fy + j * lh;
          for (var cIdx = 0; cIdx < rowStr.length; cIdx++) {
            var ch = rowStr.charAt(cIdx);
            if (ch === ' ') continue;
            var mk = rowMask ? rowMask.charAt(cIdx) : 'b';
            if (mk === 'e') ctx.fillStyle = '#ffffff';
            else if (mk === 'f') ctx.fillStyle = pal.f;
            else if (mk === 't') ctx.fillStyle = pal.t;
            else if (mk === 'a') ctx.fillStyle = pal.a;
            else ctx.fillStyle = pal.b;
            ctx.fillText(ch, it.x + cIdx * cw, ry);
          }
        }
      }

      // Layer 7: Rising ASCII bubbles
      for (i = 0; i < d.extra2.length; i++) {
        it = d.extra2[i];
        if (it.kind === 'b') {
          it.y -= it.vy * dtSec;
          if (it.y < waterY + lh * 2) {
            it.y = h - 20;
            it.x = Math.random() * w;
          }
          var bx = it.x + Math.sin(t * 2.4 + it.ph) * 5;
          ctx.fillStyle = it.ch === 'O' ? '#67e8f9' : 'rgba(180, 240, 250, 0.72)';
          ctx.fillText(it.ch, bx, it.y);
        }
      }
      ctx.textBaseline = 'alphabetic';
    }
  }

  // ---------------- SESSION RUNNER (BOOT & PREVIEW) ----------------

  function createSession(options) {
    var isPreview = !!options.isPreview;
    var holdMode = isPreview && options.durationMs === 0;
    var lang = detectLanguage();
    var langPack = getPack(lang);
    var theme = localizeTheme(options.theme, lang);
    var quality = options.quality || readStorage('quality', DEFAULT_QUALITY);
    var tier = detectInitialTier(quality);
    var minDisplayMs = isPreview ? (holdMode ? 0 : (options.durationMs || 4000)) : getMinDisplayMs();
    var showDebug = isDebugEnabled();
    var rootId = isPreview ? PREVIEW_ID : ROOT_ID;
    var styleId = isPreview ? '__lampa_splash_pcss__' : STYLE_MAIN_ID;

    var s = {
      isPreview: isPreview,
      theme: theme,
      tier: tier,
      quality: quality,
      destroyed: false,
      paused: false,
      startTime: now(),
      progress: 0,
      targetProgress: 0,
      stepIndex: 0,
      root: null,
      welcomeEl: null,
      styleEl: null,
      canvas: null,
      ctx: null,
      themeData: null,
      rafHandle: null,
      autoTimer: null,
      finishTimer: null,
      failSafeTimer: null,
      resizeTimer: null,
      observer: null,
      barEl: null,
      stepEl: null,
      pctEl: null,
      dbgEl: null,
      fpsSamples: [],
      lastFrameTs: 0,
      lastDrawTs: 0,
      fpsDisplay: 0,
      onResize: null,
      onVisibility: null,
      onKeyDown: null,
      onClick: null
    };

    function updateHud() {
      if (s.destroyed) return;
      var pct = Math.round(clampNum(s.progress, 0, 100));
      if (s.barEl) s.barEl.style.width = pct + '%';
      if (s.pctEl) s.pctEl.textContent = pct + '%';
      if (s.stepEl) {
        var msg = theme.steps[s.stepIndex] || theme.steps[theme.steps.length - 1];
        s.stepEl.textContent = msg;
      }
      if (s.dbgEl) {
        s.dbgEl.textContent = 'theme:' + theme.id + ' | lang:' + lang + ' | tier:' + s.tier + '(' + tierName(s.tier) + ') | fps:' + s.fpsDisplay + ' | step:' + s.stepIndex;
      }
    }

    function applyTierClass() {
      if (!s.root) return;
      var cls = s.root.className || '';
      if (s.tier === 0 && cls.indexOf('ls-lite') === -1) {
        s.root.className = cls + ' ls-lite';
      }
    }

    function teardownCanvas() {
      if (s.rafHandle) {
        cancelFrame(s.rafHandle);
        s.rafHandle = null;
      }
      if (s.canvas) {
        s.canvas.style.display = 'none';
      }
      s.ctx = null;
      s.themeData = null;
    }

    function resizeCanvas() {
      if (s.destroyed || !s.canvas || !s.ctx || s.tier === 0) return;
      var w = window.innerWidth || 1280;
      var h = window.innerHeight || 720;
      var dpr = s.tier === 2 ? clampNum(window.devicePixelRatio || 1, 1, 1.5) : 1;
      // Hard RGBA memory cap (~8.3 MB = 1920*1080*4) to prevent OOM on 4K Smart TVs
      var maxPixels = 1920 * 1080;
      if (w * h * dpr * dpr > maxPixels) {
        dpr = 1;
      }
      var bw = Math.min(1920, Math.max(1, Math.round(w * dpr)));
      var bh = Math.min(1080, Math.max(1, Math.round(h * dpr)));
      try {
        s.canvas.width = bw;
        s.canvas.height = bh;
        s.canvas.style.width = w + 'px';
        s.canvas.style.height = h + 'px';
        if (typeof s.ctx.setTransform === 'function') {
          s.ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
        }
      } catch (e) {}
      s.themeData = initThemeData(theme.id, w, h, s.tier);
    }

    function tick(ts) {
      if (s.destroyed || s.paused || s.tier === 0 || !s.ctx) return;
      var minDelta = s.tier === 2 ? 0 : 32; // Tier 1 capped ~30 FPS
      var dtRaw = s.lastDrawTs > 0 ? (ts - s.lastDrawTs) : 16.6;
      if (dtRaw < minDelta) {
        s.rafHandle = scheduleFrame(tick);
        return;
      }
      var dt = clampNum(dtRaw, 4, 80);
      s.lastDrawTs = ts;

      // Smooth progress interpolation
      if (s.progress < s.targetProgress) {
        s.progress = Math.min(s.targetProgress, s.progress + dt * 0.055);
      }

      // Live FPS governor (auto mode only)
      if (s.lastFrameTs > 0) {
        var realDelta = ts - s.lastFrameTs;
        if (realDelta > 0 && realDelta < 500) {
          s.fpsSamples.push(realDelta);
          if (s.fpsSamples.length > 24) s.fpsSamples.shift();
          if (s.fpsSamples.length >= 6) {
            var sum = 0;
            for (var k = 0; k < s.fpsSamples.length; k++) sum += s.fpsSamples[k];
            var avg = sum / s.fpsSamples.length;
            s.fpsDisplay = Math.round(1000 / avg);
            if (quality === 'auto' && s.fpsSamples.length >= 6) {
              if (s.tier === 2 && avg > 42) {
                s.tier = 1;
                s.fpsSamples = [];
                safeLog('PerfGuard downgrade 2 -> 1 (avg=' + Math.round(avg) + 'ms)');
                resizeCanvas();
              } else if (s.tier === 1 && avg > 55) {
                s.tier = 0;
                s.fpsSamples = [];
                safeLog('PerfGuard downgrade 1 -> 0 (avg=' + Math.round(avg) + 'ms)');
                applyTierClass();
                teardownCanvas();
                updateHud();
                return;
              }
            }
          }
        }
      }
      s.lastFrameTs = ts;

      try {
        renderThemeFrame(
          s.ctx,
          s.themeData,
          theme,
          window.innerWidth || 1280,
          window.innerHeight || 720,
          s.progress,
          s.tier,
          dt,
          langPack
        );
      } catch (e) {
        safeLog('Canvas draw failed, falling back to lite: ' + e.message);
        s.tier = 0;
        applyTierClass();
        teardownCanvas();
        updateHud();
        return;
      }

      updateHud();
      s.rafHandle = scheduleFrame(tick);
    }

    s.setStep = function (rawPos) {
      if (s.destroyed) return;
      var mapped = STEP_MAP[rawPos];
      if (typeof mapped === 'undefined') mapped = clampNum(rawPos, 0, theme.steps.length - 1);
      if (mapped > s.stepIndex) s.stepIndex = mapped;
      var pct = Math.min(96, Math.round(((s.stepIndex + 1) / theme.steps.length) * 100));
      if (pct > s.targetProgress) s.targetProgress = pct;
      if (s.tier === 0) s.progress = s.targetProgress;
      updateHud();
    };

    s.setProgress = function (pct) {
      if (s.destroyed) return;
      var clamped = clampNum(Number(pct) || 0, 0, 100);
      s.progress = clamped;
      s.targetProgress = clamped;
      s.stepIndex = Math.min(theme.steps.length - 1, Math.floor((clamped / 100) * theme.steps.length));
      updateHud();
    };

    s.destroy = function (immediate) {
      if (s.destroyed) return;
      s.destroyed = true;

      cancelFrame(s.rafHandle);
      s.rafHandle = null;
      if (s.autoTimer) { window.clearInterval(s.autoTimer); s.autoTimer = null; }
      if (s.finishTimer) { window.clearTimeout(s.finishTimer); s.finishTimer = null; }
      if (s.failSafeTimer) { window.clearTimeout(s.failSafeTimer); s.failSafeTimer = null; }
      if (s.resizeTimer) { window.clearTimeout(s.resizeTimer); s.resizeTimer = null; }
      if (s.observer) {
        try { s.observer.disconnect(); } catch (e) {}
        s.observer = null;
      }
      if (s.onResize) removeEv(window, 'resize', s.onResize);
      if (s.onVisibility) removeEv(document, 'visibilitychange', s.onVisibility);
      if (s.onKeyDown) removeEv(document, 'keydown', s.onKeyDown);
      if (s.onClick && s.root) removeEv(s.root, 'click', s.onClick);

      var finishDom = function () {
        if (!s.isPreview) {
          restoreFadeOut();
          removeById(STYLE_CRIT_ID);
        }
        removeEl(s.root);
        removeEl(s.styleEl);
        s.root = null;
        s.styleEl = null;
        s.ctx = null;
        s.canvas = null;
        if (!s.isPreview) {
          removeWelcomeElement(s.welcomeEl);
          s.welcomeEl = null;
          state.bootDone = true;
          state.activeSession = null;
          clearBootLock();
          window.show_app = true;
          if (state.pollingId) {
            window.clearInterval(state.pollingId);
            state.pollingId = null;
          }
          enableLampaControls();
          flushFadeOutCallbacks();
        } else {
          state.previewSession = null;
        }
      };

      if (immediate || !s.root) {
        finishDom();
      } else {
        s.progress = 100;
        s.stepIndex = theme.steps.length - 1;
        updateHud();
        s.root.className = (s.root.className || '') + ' ls-out';
        window.setTimeout(finishDom, 460);
      }
    };

    s.requestFinish = function (immediate) {
      if (s.destroyed) return;
      if (immediate) {
        s.destroy(true);
        return;
      }
      var elapsed = now() - s.startTime;
      var rem = minDisplayMs - elapsed;
      if (rem <= 0) {
        s.destroy(false);
      } else if (!s.finishTimer) {
        s.finishTimer = window.setTimeout(function () {
          s.finishTimer = null;
          s.destroy(false);
        }, rem);
      }
    };

    // Build CSS & DOM
    var head = getHeadNode();
    if (head && document.createElement) {
      var st = document.createElement('style');
      st.id = styleId;
      st.type = 'text/css';
      var cssText = buildMainCSS(theme, isPreview);
      try {
        st.appendChild(document.createTextNode(cssText));
        head.appendChild(st);
      } catch (e) {
        try { st.textContent = cssText; head.appendChild(st); } catch (e2) {}
      }
      s.styleEl = st;
    }

    var wrapper = document.createElement('div');
    var hintHtml = isPreview ? '<div class="ls-hint">' + langPack.hint + '</div>' : '';
    var dbgHtml = showDebug ? '<div class="ls-dbg" id="' + rootId + '_dbg"></div>' : '';
    var scanHtml = (theme.id === 'retro' || theme.id === 'biolab') ? '<div class="ls-scan"></div>' : '';
    wrapper.innerHTML =
      '<div id="' + rootId + '" class="' + (s.tier === 0 ? 'ls-lite' : '') + '">' +
        '<canvas class="ls-cv" id="' + rootId + '_cv"></canvas>' +
        scanHtml +
        '<div class="ls-ring"></div>' +
        '<div class="ls-center"><div class="ls-panel">' +
          '<div class="ls-logo">LAMPA</div>' +
          '<div class="ls-sub">' + theme.subtitle + '</div>' +
          '<div class="ls-bar-wrap"><div class="ls-bar-fill" id="' + rootId + '_bar"></div></div>' +
          '<div class="ls-step" id="' + rootId + '_step">' + theme.steps[0] + '</div>' +
          '<div class="ls-pct" id="' + rootId + '_pct">0%</div>' +
        '</div></div>' +
        hintHtml +
        dbgHtml +
      '</div>';

    s.root = getFirstChildEl(wrapper);
    if (!s.root) {
      s.destroy(true);
      return s;
    }

    if (!isPreview && document.querySelector) {
      try { s.welcomeEl = document.querySelector('.welcome'); } catch (e) {}
    }
    if (s.welcomeEl) {
      try {
        s.welcomeEl.style.cssText = 'background:' + theme.bg + '!important;background-image:none!important;';
        s.welcomeEl.innerHTML = '';
        s.welcomeEl.appendChild(s.root);
      } catch (e) {
        if (document.body) document.body.appendChild(s.root);
      }
    } else if (document.body) {
      document.body.appendChild(s.root);
    }

    if (document.getElementById) {
      s.barEl = document.getElementById(rootId + '_bar');
      s.stepEl = document.getElementById(rootId + '_step');
      s.pctEl = document.getElementById(rootId + '_pct');
      s.dbgEl = document.getElementById(rootId + '_dbg');
      s.canvas = document.getElementById(rootId + '_cv');
    }

    if (s.tier > 0 && s.canvas && typeof s.canvas.getContext === 'function') {
      try { s.ctx = s.canvas.getContext('2d'); } catch (e) { s.ctx = null; }
      if (s.ctx) {
        resizeCanvas();
        s.rafHandle = scheduleFrame(tick);
      } else {
        s.tier = 0;
        applyTierClass();
        teardownCanvas();
      }
    } else {
      s.tier = 0;
      teardownCanvas();
    }

    // Fade in
    s.root.className = (s.root.className || '') + ' ls-vis';
    updateHud();

    // Auto-progress fallback (disabled when preview is in hold/manual mode)
    var totalSteps = theme.steps.length;
    if (!holdMode) {
      var stepTickMs = Math.max(350, Math.round(minDisplayMs / totalSteps));
      s.autoTimer = window.setInterval(function () {
        if (s.destroyed) return;
        if (s.stepIndex < totalSteps - 2) {
          s.stepIndex++;
        }
        var autoTarget = Math.min(92, Math.round(((s.stepIndex + 1) / totalSteps) * 100));
        if (autoTarget > s.targetProgress) s.targetProgress = autoTarget;
        if (s.tier === 0) s.progress = s.targetProgress;
        updateHud();
      }, stepTickMs);
    }

    // Resize listener
    s.onResize = function () {
      if (s.resizeTimer) window.clearTimeout(s.resizeTimer);
      s.resizeTimer = window.setTimeout(resizeCanvas, 120);
    };
    addEv(window, 'resize', s.onResize);

    // Visibility listener (pause RAF when backgrounded)
    s.onVisibility = function () {
      if (s.destroyed) return;
      if (document.hidden) {
        s.paused = true;
        cancelFrame(s.rafHandle);
        s.rafHandle = null;
      } else {
        s.paused = false;
        s.lastDrawTs = now();
        if (s.tier > 0 && s.ctx && !s.rafHandle) {
          s.rafHandle = scheduleFrame(tick);
        }
      }
    };
    addEv(document, 'visibilitychange', s.onVisibility);

    // Preview dismiss controls (remote D-pad Enter/Escape/Back + click)
    if (isPreview) {
      if (!holdMode) {
        s.onClick = function () { s.destroy(false); };
        addEv(s.root, 'click', s.onClick);
        s.failSafeTimer = window.setTimeout(function () { s.destroy(false); }, minDisplayMs);
      }
      s.onKeyDown = function (e) {
        var code = e && (e.keyCode || e.which);
        if (code === 13 || code === 27 || code === 8 || code === 461 || code === 10009) {
          s.destroy(false);
        }
      };
      addEv(document, 'keydown', s.onKeyDown);
    } else {
      // Hard fail-safe timeout so splash can never hang Lampa
      var failSafeMs = Math.max(minDisplayMs + 5000, 9000);
      s.failSafeTimer = window.setTimeout(function () {
        safeLog('Fail-safe timeout reached (' + failSafeMs + 'ms), forcing close');
        s.destroy(true);
      }, failSafeMs);

      // Optional MutationObserver on .welcome
      if (s.welcomeEl && typeof window.MutationObserver === 'function' && s.welcomeEl.parentNode) {
        try {
          s.observer = new window.MutationObserver(function () {
            if (!document.querySelector || !document.querySelector('.welcome')) {
              s.destroy(true);
            }
          });
          s.observer.observe(s.welcomeEl.parentNode, { childList: true });
        } catch (e) { s.observer = null; }
      }
    }

    return s;
  }

  // ---------------- LAMPA INTEGRATION ----------------

  function blockFadeOut() {
    if (!hasJQuery() || typeof window.$.fn.fadeOut !== 'function' || state.originalFadeOut) return;
    var original = window.$.fn.fadeOut;
    state.originalFadeOut = original;
    window.$.fn.fadeOut = function (speed, easing, callback) {
      if (this && typeof this.hasClass === 'function' && this.hasClass('welcome') && state.activeSession && !state.activeSession.destroyed) {
        safeLog('Intercepted fadeOut on .welcome');
        var cb = null;
        if (typeof speed === 'function') cb = speed;
        else if (typeof easing === 'function') cb = easing;
        else if (typeof callback === 'function') cb = callback;
        else if (speed && typeof speed === 'object' && typeof speed.complete === 'function') cb = speed.complete;
        if (cb) {
          var self = this;
          state.pendingFadeOutCbs.push(function () { cb.call(self); });
        }
        state.activeSession.requestFinish(false);
        return this;
      }
      return original.apply(this, arguments);
    };
  }

  function restoreFadeOut() {
    if (state.originalFadeOut && hasJQuery()) {
      try { window.$.fn.fadeOut = state.originalFadeOut; } catch (e) {}
      state.originalFadeOut = null;
    }
  }

  function registerSettings() {
    if (state.settingsRegistered) return true;
    if (typeof window.Lampa === 'undefined' || !window.Lampa || !window.Lampa.SettingsApi) return false;
    var api = window.Lampa.SettingsApi;
    if (typeof api.addComponent !== 'function' || typeof api.addParam !== 'function') return false;

    state.settingsRegistered = true;
    state.registeringSettings = true;
    var st = getPack(detectLanguage()).settings;
    var icon = '<svg xmlns="http://www.w3.org/2000/svg" width="37" height="37" viewBox="0 0 37 37" fill="none">' +
      '<rect x="3" y="5" width="31" height="27" rx="4" stroke="white" stroke-width="2"/>' +
      '<circle cx="18.5" cy="18.5" r="7" stroke="white" stroke-width="2"/>' +
      '<path d="M18.5 11.5V18.5L23 21" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>';

    try {
      api.addComponent({
        component: 'lampa_splash',
        icon: icon,
        name: st.component,
        after: 'tmdb'
      });
    } catch (e) {
      safeLog('addComponent warning: ' + e.message);
    }

    function safeAddParam(cfg) {
      try { api.addParam(cfg); } catch (e) { safeLog('addParam warning: ' + e.message); }
    }

    function safeOnChange(key, value) {
      if (state.settingsGuard || state.registeringSettings) return;
      state.settingsGuard = true;
      try {
        if (typeof value !== 'undefined' && value !== null && value !== '') {
          // Only mirror to localStorage; Lampa saves param.name in Lampa.Storage itself (avoids recursion)
          mirrorLocalStorage(key, value);
        }
      } catch (e) {}
      state.settingsGuard = false;
    }

    safeAddParam({
      component: 'lampa_splash',
      param: {
        name: STORAGE_PREFIX + 'theme',
        type: 'select',
        values: {
          biolab: st.themes.biolab,
          fire: st.themes.fire,
          matrix: st.themes.matrix,
          cosmos: st.themes.cosmos,
          ocean: st.themes.ocean,
          retro: st.themes.retro,
          aquarium: st.themes.aquarium,
          random: st.themeRandom
        },
        default: DEFAULT_THEME
      },
      field: { name: st.themeName, description: st.themeDesc },
      onChange: function (v) { safeOnChange('theme', v); }
    });

    safeAddParam({
      component: 'lampa_splash',
      param: {
        name: STORAGE_PREFIX + 'duration',
        type: 'select',
        values: {
          '0': st.durOff,
          '1.5': '1.5 ' + st.sec,
          '3': '3 ' + st.sec,
          '5': '5 ' + st.sec,
          '8': '8 ' + st.sec
        },
        default: DEFAULT_DURATION
      },
      field: { name: st.durName, description: st.durDesc },
      onChange: function (v) { safeOnChange('duration', v); }
    });

    safeAddParam({
      component: 'lampa_splash',
      param: {
        name: STORAGE_PREFIX + 'quality',
        type: 'select',
        values: {
          auto: st.quals.auto,
          lite: st.quals.lite,
          balanced: st.quals.balanced,
          ultra: st.quals.ultra
        },
        default: DEFAULT_QUALITY
      },
      field: { name: st.qualName, description: st.qualDesc },
      onChange: function (v) { safeOnChange('quality', v); }
    });

    safeAddParam({
      component: 'lampa_splash',
      param: {
        name: STORAGE_PREFIX + 'debug',
        type: 'select',
        values: { off: st.dbgOff, on: st.dbgOn },
        default: DEFAULT_DEBUG
      },
      field: { name: st.dbgName, description: st.dbgDesc },
      onChange: function (v) { safeOnChange('debug', v); }
    });

    safeAddParam({
      component: 'lampa_splash',
      param: { name: STORAGE_PREFIX + 'preview', type: 'button' },
      field: { name: st.prevName, description: st.prevDesc },
      onChange: function () {
        if (state.registeringSettings || state.settingsGuard) return;
        try { publicApi.preview(); } catch (e) { safeLog('preview error: ' + e.message); }
      }
    });

    state.registeringSettings = false;
    safeLog('Settings registered');
    return true;
  }

  function hookLampa() {
    if (state.lampaHooked) return true;
    if (typeof window.Lampa === 'undefined' || !window.Lampa) return false;
    state.lampaHooked = true;

    registerSettings();

    if (window.Lampa.Listener && typeof window.Lampa.Listener.follow === 'function') {
      try {
        window.Lampa.Listener.follow('app', function (e) {
          if (e && e.type === 'ready' && state.activeSession && !state.activeSession.destroyed) {
            state.activeSession.requestFinish(false);
          }
        });
      } catch (e) { safeLog('Listener.follow warning: ' + e.message); }
    }

    if (window.Lampa.LoadingProgress && typeof window.Lampa.LoadingProgress === 'object') {
      try {
        if (typeof window.Lampa.LoadingProgress.step === 'function' && !state.originalLpStep) {
          state.originalLpStep = window.Lampa.LoadingProgress.step;
          window.Lampa.LoadingProgress.step = function (position) {
            if (state.activeSession && !state.activeSession.destroyed) {
              state.activeSession.setStep(position);
            }
            return state.originalLpStep.apply(this, arguments);
          };
        }
        if (typeof window.Lampa.LoadingProgress.destroy === 'function' && !state.originalLpDestroy) {
          state.originalLpDestroy = window.Lampa.LoadingProgress.destroy;
          window.Lampa.LoadingProgress.destroy = function () {
            if (state.activeSession && !state.activeSession.destroyed) {
              state.activeSession.requestFinish(false);
            }
            return state.originalLpDestroy.apply(this, arguments);
          };
        }
      } catch (e) { safeLog('LoadingProgress hook warning: ' + e.message); }
    }

    if (window.show_app === true || window.appready === true) {
      if (state.activeSession && !state.activeSession.destroyed) {
        state.activeSession.requestFinish(true);
      }
    }
    return true;
  }

  function waitForLampa() {
    if (hookLampa()) return;
    var attempts = 0;
    state.pollingId = window.setInterval(function () {
      attempts++;
      if (hookLampa() || attempts >= 80) {
        window.clearInterval(state.pollingId);
        state.pollingId = null;
      }
    }, 100);
  }

  // ---------------- PUBLIC API ----------------

  var publicApi = {
    version: VERSION,
    getThemes: function () { return THEME_KEYS.slice(); },
    getLang: function () { return detectLanguage(); },
    setLang: function (code) {
      var norm = normalizeLangCode(code);
      if (!I18N[norm]) norm = 'en';
      try {
        if (typeof window.Lampa !== 'undefined' && window.Lampa && window.Lampa.Storage && typeof window.Lampa.Storage.set === 'function') {
          window.Lampa.Storage.set('language', norm);
        }
      } catch (e) {}
      try {
        if (typeof window.localStorage !== 'undefined' && window.localStorage && typeof window.localStorage.setItem === 'function') {
          window.localStorage.setItem('language', norm);
        }
      } catch (e) {}
      return norm;
    },
    getTier: function (override) { return tierName(detectInitialTier(override || readStorage('quality', DEFAULT_QUALITY))); },
    setTheme: function (id) { writeStorage('theme', THEMES[id] || id === 'random' ? id : DEFAULT_THEME); },
    setQuality: function (q) { writeStorage('quality', q); },
    show: function (themeId, qualityOverride) {
      if (state.activeSession && !state.activeSession.destroyed) state.activeSession.destroy(true);
      state.activeSession = createSession({
        isPreview: false,
        theme: resolveTheme(themeId || readStorage('theme', DEFAULT_THEME)),
        quality: qualityOverride || readStorage('quality', DEFAULT_QUALITY)
      });
      return state.activeSession;
    },
    hide: function (immediate) {
      if (state.activeSession) state.activeSession.destroy(!!immediate);
      if (state.previewSession) state.previewSession.destroy(!!immediate);
    },
    preview: function (themeId, qualityOverride, durationMs) {
      if (state.previewSession && !state.previewSession.destroyed) {
        state.previewSession.destroy(true);
      }
      var dur = (typeof durationMs === 'number') ? durationMs : 4000;
      state.previewSession = createSession({
        isPreview: true,
        theme: resolveTheme(themeId || readStorage('theme', DEFAULT_THEME)),
        quality: qualityOverride || readStorage('quality', DEFAULT_QUALITY),
        durationMs: dur
      });
      return state.previewSession;
    }
  };
  window.LampaSplash = publicApi;

  // ---------------- BOOTSTRAP ----------------

  var cachedBootTheme = null;

  function getBootTheme() {
    if (!cachedBootTheme) {
      cachedBootTheme = resolveTheme(readStorage('theme', DEFAULT_THEME));
    }
    return cachedBootTheme;
  }

  var bootTripped = false;

  function init() {
    try {
      var appAlreadyUp = (window.show_app === true || window.appready === true);
      var durationMs = getMinDisplayMs();

      if (bootTripped || appAlreadyUp || durationMs === 0) {
        removeById(STYLE_CRIT_ID);
        state.bootDone = true;
        waitForLampa();
        return;
      }

      setBootLock();
      var bootTheme = getBootTheme();
      injectCriticalCSS(bootTheme);
      state.activeSession = createSession({
        isPreview: false,
        theme: bootTheme,
        quality: readStorage('quality', DEFAULT_QUALITY)
      });
      blockFadeOut();
      waitForLampa();
    } catch (e) {
      emergencyCleanup('init error: ' + e.message);
    }
  }

  // Crash-loop circuit breaker: if previous boot never finished within 45s, skip splash on this launch
  var lockAge = getBootLockAge();
  if (lockAge >= 0 && lockAge < BOOT_LOCK_TTL_MS) {
    bootTripped = true;
    clearBootLock();
    safeLog('Boot circuit breaker tripped (lockAge=' + lockAge + 'ms); skipping splash');
  }

  // Immediate critical CSS before DOMContentLoaded to avoid .welcome flash
  if (!bootTripped && !(window.show_app === true || window.appready === true) && getMinDisplayMs() > 0) {
    try { injectCriticalCSS(getBootTheme()); } catch (e) {}
  }

  if (typeof document !== 'undefined' && document.readyState === 'loading') {
    addEv(document, 'DOMContentLoaded', init);
  } else {
    init();
  }
})();
