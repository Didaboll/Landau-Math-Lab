# P07 — итог лицензионной проверки

Статус: **закрыто для текущей статической оболочки P07**. Дата 2026-12-28. Проверенный код 79ed517be949f4748be9c4edee51a944e864a618; [CI run 52329934936](https://github.com/Didaboll/Landau-Math-Lab/actions/runs/52329934936), job 161846092956, все шаги SUCCESS. [Evidence](P07-evidence.json), [исходные лицензии](../../third_party/p07-license-sources.json), [метаданные шрифтов](../../third_party/p07-fonts.json). Scope: source checkout + установка оригинальных npm tarballs + статический dist; не распространение всего node_modules, SDK или нативной среды сборки. Не юридическое заключение о любых будущих поставках. Лицензия собственного учебного контента и кода остаётся решением правообладателя; публичность GitHub сама по себе не предоставляет открытую лицензию.

## Проверка
| Объект | Результат |
|---|---|
| Установленные package path entries | 326; 0 без заявленной лицензии |
| Уникальные тексты notices | 145; SHA-256 702dbbfd952afa540e9d45ef21d04fd48021d7fa980b94cd8f93dd277996a62b |
| Клиентские JS chunks / module IDs | 15 / 56, все emitted _astro JS traced |
| Отдельные проверенные ресурсы (JS/CSS/fonts/Pagefind и др.) | 538, из них 59 font files и 461 Pagefind resources (включая данные индекса) |
| Неразрешённые замечания в установленном scope | 0 |
| Уязвимости по npm audit на дату проверки | 0 |
| SBOM | 321 components, SHA-256 0468f86794152eece1cb44472ea0b459938927bec36566c8e1b27d56530132af; CycloneDX generated in CI |
| Lockfile | SHA-256 10258d5ce81ee39f0fb3f63d97e0944ba48601b9c7a50922911bca08855d9e2a, strict npm ci |

## Исходные 15 замечаний
10 закрыты вложенными текстами, точными upstream notice files или same-release native-parent notices; Pagefind web LICENSE symlink → root LICENSE проверен по blob. Нативный sharp-libvips имеет заявленную LGPL-3.0-or-later; сохранены upstream THIRD-PARTY-NOTICES и Apache-2.0 лицензия build scripts (не подмена LGPL лицензии бинарника). 5 build-only records проверены по точной npm metadata и фактическим client module IDs: каждый clientMatches=0. 4 из них не имеют найденного оригинального notice text: am-i-vibing 0.5.0 MIT, boolbase 1.0.0 ISC, piccolore 0.1.3 ISC, process-ancestry 0.1.0 MIT. Не изобретать copyright. Их declared license и repository сохранены; не распространять эти пакеты как копии node_modules или bundled native binaries. Они устанавливаются у пользователя из оригинального registry tarball по lock и не включены в проверенные клиентские JS chunks. Любая будущая упаковка этих пакетов требует восстановления оригинальных уведомлений и новой проверки. Автоматический guard отвергает появление любого из пяти в client bundle или native executable в dist, отсутствие tracing у emitted _astro JS, новую unresolved notice или изменённый lock/font inventory.

## Ресурсы
- Официальный Starlight Nova 0.12.3, Astro 7.5.3, React, KaTeX 0.19.4, Pagefind 1.6.0: лицензии кода собираются из actual installed packages; дополнительные проверенные upstream тексты хранятся отдельно. Pagefind root/web/node и ripgrep notices v1.6.0. Search bundle и индекс проверены; не приписывать собственным данным индекса лицензию Pagefind.
- 59 фактических файлов KaTeX fonts побайтово сопоставлены с installed package, метаданные подтверждают SIL OFL 1.1; copyright Design Science 2009–2010 / Khan Academy 2014–2018 и Reserved Font Names сохранены из name table. Полный текст OFL 1.1 включён. Шрифты не модифицированы и не переименованы как семейства.
- MathJax 3.2.1: [исходный tex-svg.js](https://github.com/mathjax/MathJax/blob/3.2.1/es5/tex-svg.js) Git blob e6c4bf0df750f49a1268669bb20eeee1239d2818; LICENSE d645695673349e3947e8e5ae42332d0ac3164cd7. Original vendor file and embedded release verified (historical closing-script escaping permitted). Original HTML unchanged; adjacent legacy/MATHJAX-LICENSE.txt and consolidated notices generated. Historical pilot remains unaccepted.
- Build-only LGPL/MPL/native libraries not shipped as separate binaries. This is not permission to redistribute node_modules; native redistribution requires separate audit/source obligations. Full source and bundle license review repeats for the actual release in P18 as already planned. No new code/content license chosen by assistant.

## Reproducible output
`npm ci`, `npm run build` generates `apps/web/dist/THIRD_PARTY_NOTICES.txt`, `npm-license-inventory.json`, `legacy/MATHJAX-LICENSE.txt`. `npm run check:licenses` repeats offline after build. CI also produces `sbom.cdx.json` and checks actual font name metadata; Git retains source notices, exact font metadata, component projection and evidence/hashes (not the whole generated dist). Guard bound to current lock and source asset versions; update intentionally with new dependency/asset audit, not by weakening checks. Do not copy native dependencies or private user data into dist. Do not publish site until release approval.

## Приёмка P07
13/13 curriculum, 17/17 routes, 19/19 catalog, 40/40 JS contracts and 40/40 standard JSON Schema; 441/441 static pages, 436/436 HTTP chapter routes, 35/35 viewport/layout checks, 12 routes, themes + persistence, KaTeX/React, local Pagefind, 0 external requests, strict lock, npm audit 0. License gate passed in stated scope. P07 completed; no learning chapter accepted. Firefox/Safari and formal performance/full release-specific rights re-audit P18; N04 typed references before P08 production data. P08 assigned but not started. Four coordinated continuation commits (including one corrective symlink commit and final evidence) rather than usual 2–3 due to actual CI findings. No paid runners.
