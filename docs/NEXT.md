# Следующая задача Landau Math Lab 7.0

## Состояние
P06 утверждён пользователем, P07 разрешён. [Согласование](architecture/P06-approval.json). P07 в работе: [отчёт](architecture/P07-report.md), [ADR](architecture/ADR-002-p07.md). 436 плановых глав, 6556 подтем, 1542 ребра, 12 маршрутов, 0 принятых. Nova scaffold и генератор созданы; 19 чистых проверок P04 данных. [Локальный запуск и проверка](architecture/P07-local.md). Локальный npm DNS EAI_AGAIN; CI npm ci и настоящая Nova сборка успешны, 441/441 целевых страниц проверены. Lockfile закреплён.

## Следующий пакет: завершение P07
Проверить [GitHub Actions P07](https://github.com/Didaboll/Landau-Math-Lab/actions) и его реальные логи. Workflow использует только бесплатный стандартный Ubuntu runner публичного репозитория; CI 52322516062 подтвердил singleton Astro 7.5.3 и сборку; Playwright не установился из-за Ubuntu 26.04. Закреплены ubuntu-24.04 и точный lock SHA-256 953a7588d33eb9ef8a076ae22488567f844da6bb3bc668854f9c5666d274b362. Проверить новый CI, браузер и лицензии. При недоступности — на доступной среде Node 24 LTS/npm 11: проверить exact peer dependencies, получить lockfile, npm ci, проверить лицензии/SBOM/notices и advisories, curriculum/routes/contracts CLI, npm test, build/preview, local HTTP, 436 chapter links, search, 5 viewports, темы без градиента, KaTeX and React smoke, offline after install. Обновить отчёт, PROJECT_STATE и NEXT фактическими результатами. Уточнить typed schema refs N04 до P08 production data, не менять ID/оглавления. Не считать P07 принятым до реальных проверок. P08 — следующий только после закрытия P07; не начинать сейчас.

## Ограничения
EXT-01 и OPT-01 действуют. Не расходовать платные кредиты. Не публиковать реальные данные прогресса. Исторический прототип сохранён, 3 critical defects остаются для P09–P14. Не реализовывать остальные модули преждевременно.
