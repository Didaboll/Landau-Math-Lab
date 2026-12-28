# P05 — итог

Выполнено проектирование архитектуры и контрактов, не реализация. Вход b7c82d702101c752557830f4d356cce161bdb785, первый коммит b996324e9cb2e624c19cfa3cbd6ba055c4252563. 436 глав, 6556 подтем, 1542 зависимости, 12 маршрутов, 0 принятых глав. 

- [Архитектура](P05-architecture.md), [ADR/стек и лицензии](ADR-001-stack.md): Astro + Starlight Nova, React/TS, KaTeX, Pagefind, IndexedDB, JSON Schema/Ajv, restricted AST/CAS worker, SymPy offline oracle. 5 слоёв, future API/Phys Lab. Точные совместимые версии, полный SBOM и сборка P07, Nova не заменять без согласования.
- [Контракты](P05-data-contracts.md): 7 envelope, 44 definitions, схема v1, synthetic examples/cases; отдельные proof/skill DAG, revision-bound evidence, stable IDs. 
- [Математическая проверка](P05-verification.md), [миграция](P05-migration.md), [тестовая матрица](P05-testing.md): нормы EXT-01, 3 CAS outcomes, 7 exam modes, 15 gates, B01–B13 trace, backup/rollback. 
- Проверки: 25 outline blobs и registry source P04 согласованы при входе; 17 чистых route tests, 40 чистых contract fixture checks (7 valid, 18 invalid shape, 15 semantic). JS subset checker, не полноценный JSON Schema validator. Подготовлен Python standard validator; local checkout недоступен по DNS, полный CLI не выполнен. Математические доказательства, runtime, browser, npm/Nova build, миграция и CAS не тестировались в рамках P05. 
- P06: ревью эталона TEN-12 по EXT-01, составить поэлементную карту 11 подтем и существующих 49 задач/10 моделей, определить недостающее, критерии допуска, B01–B13 и формульные оговорки; не считать прототип принятым. Согласовать программу, методику, эталон и архитектуру до P07, не запускать ядро без согласия. P06 назначен, не начат.
