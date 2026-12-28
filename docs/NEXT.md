# Следующая задача Landau Math Lab 7.0

## Состояние
P06 утверждён. P07: модульная оболочка Astro/Starlight Nova реализована, технические CI gates пройдены; [успешный run 52325155037](https://github.com/Didaboll/Landau-Math-Lab/actions/runs/52325155037), [отчёт](architecture/P07-report.md), [evidence](architecture/P07-evidence.json). 436 planned, 6556 подтем, 1542 ребра, 12 маршрутов, 0 принятых. Strict npm ci, single Astro 7.5.3, 441 static/436 HTTP, 35 viewport checks, KaTeX/React, 2 темы+перезагрузка, 12 маршрутов, Pagefind, 0 external requests, npm audit 0 vulnerabilities. Lock SHA-256 10258d5ce81ee39f0fb3f63d97e0944ba48601b9c7a50922911bca08855d9e2a. SBOM 321 components и notices 326 installed entries/135 unique texts созданы в CI. 

## Следующий пакет: закрытие лицензионной проверки P07
Технический CI зелёный. Первый лицензионный коммит содержит pinned upstream notices, точный MathJax 3.2.1, расширенный сканер/проверку dist/font metadata; CI 52328631424: build/browser passed, license guard caught Pagefind LICENSE symlink; corrected target SHA, повторный CI. Проверить 15 installed path entries без найденного top-level notice (список в evidence), источники parent/nested/upstream notices, KaTeX/fonts/Nova/Pagefind/legacy MathJax bundled assets и права на распространение, зафиксировать условия и уведомления без выдумывания лицензий. Полный SBOM/THIRD_PARTY_NOTICES генерируются в CI dist; в Git сохранены projection и hashes, а не полные файлы. Устранить пробелы или явно согласовать перенос только release-specific rights review на P18. Не считать P07 безусловно принятой до закрытия лицензионного gate. N04 typed refs перед production data, не менять ID/оглавления. P08 не начат и не выполняется в этом запросе. 

## Ограничения
EXT-01 и OPT-01 действуют. Не расходовать платные кредиты. Не публиковать реальные данные прогресса. Исторический прототип сохранён, 3 critical defects остаются для P09–P14. Не реализовывать остальные модули преждевременно.
