# P05 — архитектура Landau Math Lab 7.0

Дата 2026-12-28. Статус: проектный контракт, не реализация. Вход: b7c82d702101c752557830f4d356cce161bdb785; нормативный blob bd5e2ec038cb24760050fe0ba112b35b06badfcd. [ТЗ](../TECHNICAL_SPEC.md), [R01–R24](../REQUIREMENTS.md), [OPT-01](../WORKFLOW.md), [P04](../curriculum/P04-summary.md). 436 глав, 6556 подтем, 25 блоков с FND, 1542 обязательных ребра, 12 маршрутов, 0 принятых глав. Реестр schema 1 и граф P04 остаются без изменений, согласование курса до P07. Nova — решение пользователя; существующий корневой прототип и исторический релиз не переписываются.

## 1. Слои и границы

```mermaid
flowchart TD
 UI["1. Astro / Starlight Nova + React islands"] --> L["2. Учебная логика"]
 L --> M["3. Математическое ядро / worker"]
 L --> D["4. Порты данных"]
 D --> C["Контент и производные индексы"]
 D --> P["IndexedDB / локальный прогресс"]
 D -.-> A["5. Будущий API / Sync adapter"]
 M --> W["Типизированный AST / CAS / численные модели"]
```

| Слой | Контракт и ответственность | Запрет |
|---|---|---|
| Представление | Nova shell, MDX/Markdown rendering, React-компоненты задач, лабораторий, экзаменов, прогресса; адаптивные панели, события UI | Не хранить математическую истину в DOM; не реализовывать CAS в рендерере |
| Учебная логика | Типизированные use cases: loadChapter, evaluateAttempt, buildExam, computeMastery, recommendNext, importPreview; чистые алгоритмы и явные порты | Не зависит от Astro, React, IndexedDB или сети |
| Математика | AST, exact arithmetic, domain predicates, CAS adapters, numerical model registry, worker protocol | Не читает прогресс, не исполняет введённый код |
| Данные | ContentRepository, GraphRepository, ProgressRepository, VerificationRepository; валидация, версия, транзакции | Не принимать данные из DOM/импорта без схемы и семантических проверок |
| Интеграции | Local adapters сейчас; Server/Sync/Auth ports позже; версия API, shared IDs | Не требовать аккаунт, сеть, серверный CAS или оплату в v7 |

Зависимости импортов: domain/contracts — без UI/IO; application → domain + порты; adapters → контракты; UI → application; workers → math + сообщения. Композиция в entrypoints. Проверка направлений импортов в P07/P18. Никаких циклических зависимостей между пакетами. Математические модели используют общий AST/units, но не требуют движка экзаменов. Содержание отделено от решений; сборка статического учебника не является серверной защитой от просмотра ответов, скрытие только учебная политика. 

## 2. Предлагаемая структура (не создавать ядро в P05)

```
apps/web/                    # Astro config, Nova, routes, MDX views
packages/contracts/          # generated TS types from JSON Schema, ports
packages/domain/             # IDs, graph, skills, revision rules
packages/learning/           # grading, exams, diagnostic, mastery
packages/math/               # tokenizer, AST, exact rules, CAS adapter
packages/labs/               # registered models, parameter contracts, exports
packages/storage/            # local adapters, transactions, migrations
packages/ui/                 # reusable React islands, design tokens
packages/integration/        # interfaces for future Phys Lab/API/sync
content/v1/{math,phys}/      # math first; no Phys content now
  catalog/                   # metadata, skills, external competencies
  theory/<chapter>/          # subtopics/elements, statements, proofs
  tasks/<chapter>/           # conditions, answer specs, category
  solutions/<chapter>/       # solutions, steps, hints, rubrics
  labs/<chapter>/            # model definitions, instances
  exams/                     # blueprints, not real user sessions
  sources/                   # bibliographic records
  verification/              # revision-bound evidence
schemas/v1/                  # normative contract
migration/v6/                # inventory/maps/reports, no actual personal data
generated/                   # reproducible indexes, manifest, routes, search
tests/                       # unit, property, schema, browser, migration
docs/architecture/           # decisions and gates
```

Existing content/, src/, vendor/, build.py, releases/ are legacy pilot until P07/P17; not moved now. P07 may introduce workspace package structure only after approval. Generated files never edit manually. No per-chapter custom application code; approved model types are reusable, parameter instances declarative. Keep authored Markdown/LaTeX in bounded text records, not arbitrary executable MDX from imports; curated local components are trusted code. One canonical record per mathematical fact, references by ID+revision, render views generated. 

## 3. Content and loading

Build-time import of chapter registry, active bridge overlay and P04 target/index; validate stable chapter set, source blobs and effective DAG, not copy a second graph into authored content. Catalog contains explicit status planned/draft/implemented/accepted; 436 planned slots, only TEN-12 prototype exists. Per chapter JSON records with stable subtopic/element/task IDs, data revision and source. Public route /math/<chapter-id>/ (stable lowercase URL), separate tabs/pages for theory, practice, labs, exam, results; anchor from subtopic ID, redirects for changed slugs. Sidebar 25 disciplines with collapsible chapters, search via local Pagefind index, right TOC. Render static theory and KaTeX at build; interactive React islands loaded when visible or used; one shared provider/store for cross-island progress via ports/event bus. Lazy-load solutions and model bundles by chapter/model type, not all 6556 subtopics or 5000 labs in main JS. Route/graph compact global index, full content fetched chapter-wise on local same origin. On unavailable record render explicit planned label, no empty accepted page. Prefetch adjacent chapters with bounded cache; stale releases detect via manifest, no mixing versions.

Nova light/dark neutral headings, violet accent only on controls/current nav, no background gradient in headings. Wide math uses local scroll wrapper. Keyboard focus, accessible name/aria-live for results, reduced motion, noncolor cues, touch controls and textual lab alternatives. Global navigation: Math Lab, routes, labs, tools/CAS, exams, progress; future Phys Lab link disabled/labelled until implemented. Notes, bookmarks, history, scratchpad, reference and error bank via local ports. Prefer CSS tokens, no second competing UI framework by default.

## 4. Runtime and interfaces

All v7 operation after local build works without Internet or paid service: npm ci (initial install needs packages/cache), npm run build, npm run preview -- --host 127.0.0.1 (planned scripts P07; not runnable now). Stable localhost origin/port for IndexedDB; opening file:// not supported for modular release. Separate legacy standalone HTML remains available. Deploy static dist on HTTP(S), support configurable base path and no CDN fonts/scripts. PWA service worker later: explicit cache version, offline availability only after caching, upgrade atomic, never cache private export in public asset cache. 

Contracts: getChapter(id, releaseId), getEntities(ids, revision), getGraph(releaseId), getRoute(id, registryDigest), listEligibleTasks(filter, releaseId), transaction(expectedRevision, events), exportSnapshot(), previewImport(bytes), commitImport(previewToken, expectedRevision). Versioned message to worker {requestId, protocolVersion, operation, AST, assumptions, domain, limits, seed}; reply {requestId, status, result, evidence, engineVersion, diagnostics}; timeout/cancel terminates worker, unknown not wrong. Each model implements validateParams, compute, describe, exportData, dispose; pure compute independent of DOM; bounded arrays, no dynamic JS in data. Future API /api/v1/catalog, /content/{id}/{revision}, /progress/events, /sync; opaque user identity in server adapter only, auth and conflict semantics separately designed; no endpoints implemented. Offline client generates event IDs, idempotency keys and optimistic revisions; future server validates auth/ownership, no last-write-wins on mastery or grades. Shared namespace math/phys, cross-domain edges explicit, same skills/units/contracts; no actual Phys course or account service in P05.

## 5. Scale and releases

Catalog exact 436/1542 baseline. Separate counts planned, draft, implemented, accepted. 218 two-chapter C packages under existing roadmap, no reduction of content depth. Nominal 6540–8720 final tasks, 3488–5232 distinct models before justified exceptions, ≥1308 research tasks where applicable (within bank). Content chunks by chapter; build index per release. Cache bounded by measured byte budgets (initial target 2 MB compressed initial JS+CSS per shell including active islands, 100 KB typical chapter metadata, not hard TЗ gates; measure and refine P07/P18), no preloading all tasks or models. Render math server-side at build with macros controlled by author, errors fail accepted build. Performance TЗ gates: loaded chapter ≤500 ms, simple interaction ≤100 ms, nonblocking heavy computations. Release manifest carries schema versions, curriculum blob, route index digest, content hashes, dependency lock digest, build provenance and status. Atomic release publication; rollback release and separate local progress migration. 

P05 deliverables: ADR/stack, versioned schemas with synthetic contract fixtures, verification policy, migration plan, test matrix, P06 handoff. No application scaffolding, installation, dependency lock or runtime integration before agreed P07.