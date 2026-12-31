# OldenForge 1.14.1

- 221 тест Node.js и 1 485 проверок в девяти сериях Edge с повторами при разных размерах окна. Windows x64, версия файла 1.14.1.0, проверена встроенная иконка.
- Проверены обе локализации. В билде сравнение скрыто для навыков, перков и повышения. Прогноз артефактов оставлен и проверен после надевания. Сброс и раздача выровнены с полем уровня.
- Настройки разворачиваются независимо в обеих колонках. Прогноз остаётся видимым, в том числе при разных фракциях.
- Пересмотрены карточки 108 героев и 154 существ. Проверена ширина значений от 784 до 1500 px, включая четырёхзначное здоровье и урон 100–125. Длинные описания доступны с прокруткой.
- Проверки интерфейса выполнены в Edge с временными профилями. Запуск новой оболочки WebView2 отдельно не проверялся.

# OldenForge 1.14 · повторный аудит

Проверил интерфейс вручную по рекомендациям Impeccable и измерил геометрию в Edge с временными профилями. Автоматический запуск контекста Impeccable был недоступен.

| Область | Проверка и результат |
| --- | --- |
| Билд и экипировка | При фокусе на перке видны уровень 1 → 2 и удар 30 → 36. Предпросмотр «Доспехов божественности» дал атаку 4 → 10 и ману 10 → 70. После выбора получены те же значения. |
| Сопоставление отрядов | Раскрытие настроек сохраняет координаты обоих портретов. Между прогнозом и настройками такой же промежуток, как между отрядами. |
| Справочник | Для всех 154 существ на ширинах 784, 800, 960, 1140, 1141, 1234 px в RU и EN измерены одинаковые верхний и левый отступы. Крупные значения здоровья и диапазоны урона помещаются. Для 108 героев проверены ширины 784, 960, 1141, 1234 px. |
| Управление | Проверены фокус и наведение, закрытие выбора перков, фильтры, переходы между вкладками, копирование, переименование и возврат удалённого сценария. Восстановление черновика вернуло введённую атаку 27. |

Сборка Windows x64 имеет версию файла 1.14.0.0 и встроенную иконку. Выполнены 221 тест Node.js и 1471 проверка в девяти сериях Edge с повторениями при разных размерах окна.

Ограничения проверки. Экранные тесты выполнены в Edge. Отдельно не проверялись масштабирование Windows на нескольких мониторах, сенсорное управление и работа установленного у пользователя WebView2. Прогноз отражает изменение показателей героя и потенциального удара. Зависящие от цели эффекты проверяются в бою. Хранится одна предыдущая сборка, отмена удаления действует 10 секунд для последнего сценария.

# OldenForge 1.13.1 verification

220 Node.js tests passed, including 12 class tables, 42 tier groups, 193 playable laws, both languages and Windows icon sizes. Edge headless smoke checks passed at 1280 × 800 and 800 × 620. They cover keyboard focus, opening abilities and perks from their icons, inline law costs, all 20 talent tiles and search caret retention. The Windows executable compiled with file version 1.13.1.0. The embedded icon was loaded with System.Drawing.

# OldenForge 1.13.0 verification

216 Node.js tests, including both encyclopedia languages, skill ranks, Focus costs, all 193 laws assigned to faction trees, and internal references. Screen checks use Edge.

# OldenForge 1.12.6 verification

- 213 Node.js tests, including the 19-hydra execution threshold, wounded stacks, repeated attacks, progression from 1 to 50 for all 108 heroes, talent offers, stance deltas, conditional laws, spells, equipment and sets.
- Verified 38 paired perks with ranks 1–3, removal, and the five school interactions. Edge checked matching combat rows for unit and hero attacks at wide and compact widths.
- All four Wish to Learn heroes checked at levels 1–50. Tests cover eight school bans at every spell rank, all 23 named spell and avatar specialists and the four spell damage or mana specialists.
- All 31 skill tables are linked. The total weights are checked at each level-up for all 108 heroes. The build 27416097 data contains no Leadership entry for either Necropolis class. Zero weight in the base pool does not exclude external game events.
- Assembly tested for all 154 unit entries. Cases include specialist receiver lists for normal and upgraded creatures, opposing penalties, hero resources and spell scaling. Map income, adventure events, later rounds and positional effects are not comprehensively simulated.
- 8 native data-package checks.
- 1403 successful checks across 36 headless Edge runs. Run source/browser-smoke.cjs without arguments or with --planner, --layout-details, --usability, --changes111, --release112, --sets, --specialties and --frames individually.
- Equipment bounds, all 14 empty slots and the support menu font and spacing are checked in Edge.
- The wheel is checked for duplicate borders, aligned corners and inset controls. Spell card spacing is checked for single and multi-level spells.
- The set catalogue was measured on seven window sizes in Russian and English. Every page is checked for icon and text overflow, including the last set. The test also simulates a crowded set strip.
- Rank II and III previews are checked above the perks. Cancelling leaves the hero level unchanged.
- The simulator covers attack exchanges. It does not simulate full battle rounds, city law costs or the exact game random sequence.
- UI checks use Edge. No interactive native WebView2 session or in-game comparison is claimed.
