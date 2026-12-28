# P07 — локальная проверка Nova

Работать в отдельном checkout, не редактировать исходный исторический index.html. Требуется Node 24 LTS (актуальное исправление безопасности) и npm 11. Lockfile зафиксирован; `npm ci` устанавливает проверенное дерево. Сеть нужна для первоначального скачивания и обновления advisories; затем `npm ci --offline` при заполненном кеше возможен. Приложение локальное, без обязательных внешних запросов.

Из корня:
```sh
node --version
npm --version
npm ci
npm run check:curriculum
npm test
npm run check:contracts
npm run check:types
npm run build
npm run preview
```
Python для check:contracts: установить jsonschema >=4.18 в изолированное окружение, не заменять стандартную проверку JS-подмножеством. Открыть http://127.0.0.1:4321/ . Для разработки npm run dev. Для публикации под путём /lab/ установить LANDAU_BASE=/lab/ одинаково на стадиях генерации/сборки/preview; проверить ссылки. Не публиковать пока P07 не пройдёт проверку.

Обязательные результаты: npm ci с настоящим lockfile; совместимые peer deps; npm audit и проверка лицензий всего дерева и ресурсов; npm sbom > sbom.cdx.json (CycloneDX) и THIRD_PARTY_NOTICES; отсутствие обязательных сетевых запросов; 441 выходная HTML-страница, исторический HTML побайтово сохранён. Скрипт check_web_dist.mjs проверяет наличие страниц, статусы и некоторые признаки разметки, не браузерное поведение. Проверить главную, FND-01, TEN-12, DT-18, все 12 маршрутов, локальный поиск, ссылки sidebar и предпосылок, 320/390/768/1024/1440, light/dark нейтральные заголовки, прокрутку длинной формулы, KaTeX MathML, тестовую React island и selector. Проверить работу при отключённой сети после установки. Записать команды, версии, окружение, результаты и пропуски. Зафиксировать lockfile, SBOM, notices и evidence согласованным коммитом. Результат P07 до этого не принимается.

Папка apps/web/src/content/docs пока полностью генерируется P07; не помещать туда авторский контент. При P08 требуется изменить стратегию генерации и .gitignore согласованно, сохранить авторские записи отдельно и не стирать их. Новый schema contract N04 — до production content. Не менять учебное ядро других этапов.


Проверенная среда: Node 24.24.0/npm 11.21.3, Python 3.12.16/jsonschema 4.26.0; Astro 7.5.3/Nova 0.12.3. Установить Python `playwright` и доступный Chromium отдельно от npm workspace (например, `python -m playwright install chromium` при доступной сети), затем при запущенном preview выполнить:

```sh
python scripts/check_p07_browser.py --out p07-evidence-local.json
# или локальный бинарник: --chromium /path/to/chromium
# при LANDAU_BASE=/lab/ для сборки и preview:
python scripts/check_p07_browser.py --base-url http://127.0.0.1:4321/lab/
```

Скрипт блокирует внешний HTTP(S), проверяет весь каталог и 70 layout combinations. Для временного writable npm cache: `npm_config_cache` (переменная окружения). `ASTRO_TELEMETRY_DISABLED=1` отключает телеметрию, `XDG_CONFIG_HOME`/`XDG_CACHE_HOME` можно направить в writable временный каталог. В Windows PowerShell переменные через `$env:NAME = 'value'`. `npm audit` повторять перед обновлением/публикацией. Не изменять lockfile для обычного запуска. Notices автоматически копируются в dist. См. P07-report/evidence для фактических ограничений; не заявлять поддержку браузеров, которые не тестировались.
