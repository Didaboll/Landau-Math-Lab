# P05 — тестовая матрица и критерии приёмки

Проектные ворота; не результаты реализации. Сохранять полный ТЗ §§18–20. Stage status planned/implemented/accepted отдельно. Любой failed critical блокирует принятие главы/релиза. 

| Gate | Проверка | Приёмка / этап |
|---|---|---|
| T01 | Реестр, граф, ID, ссылки, маршруты, skill/proof DAG | 436 slots, effective DAG 1542 на baseline, 0 duplicates/missing/cycles; изменённые мосты только согласованно; P07/P18 |
| T02 | JSON Schema 2020-12 + semantic validation + version/revision/hash | 100% active records, unknown version/field rejected, cross-chapter refs and owners, source rights, stale evidence rejected; P07–09/P18 |
| T03 | Theory/verification | Условия, выводы/доказательства или точная dependency, источник, ≥1 пример на существенную подтему; 100% формул/теорем/задач/решений со статусом, 0 critical; P08/P17/content |
| T04 | Task bank | 25/25/15/10/15/10 ±5 п.п. обоснование; ≥4 тренировки где оправдано, ≥3 research где оправдано, 15–20 finals, ≥half written, advanced ≥half III–V incl IV, all solutions/hints/errors/rubrics/assumptions/source; variant distinct count; P09/P17/content |
| T05 | CAS exact / unsupported / domain / malicious | Три исхода, unknown not wrong, tokenizer, assumptions/branches, limits, worker cancellation, matrix dims, numerical tolerance/units, exact certificates; P10–11 |
| T06 | Labs | 8–12 distinct models or justified exception, mathematical oracle/parameter limits, controls and touch/keyboard, text alternative, animation stop/reduced motion, SVG/PNG/CSV/JSON as advertised, no nonfinite crash, export roundtrip; P12/P17 |
| T07 | Exam | 7 modes, deterministic seed and stable variant IDs, timers and persistence, hidden solutions/hints default, no unverified mandatory task/solution, insufficient pool explicit, auto/self distinct, oral not auto-graded; P13 |
| T08 | Progress/mastery/diagnostic | ≥80% adjustable + independent derivation where applicable + final check; visits no credit; separate evidence; remediation/route closure, free nav, errors/cards/repetition; P14/P16 |
| T09 | Migration/import | Full roundtrip on real origin, 82/1072/164 inventory accounting, exact 1:1 only credit, conflicts, backup/rollback/quota/idempotency, invalid input/XSS/prototype pollution; P14/P17/P18 |
| T10 | UI | All nav/search/filter/bookmarks/history/notes/scratchpad/formulas/reference, mobile menu, tabs/TOC, light/dark no heading gradients, accessibility focus/labels/contrast/noncolor cues; P07/P15/P18 |
| T11 | Layout/cross-browser | 320/390/768/1024/1440 px, Chromium/Firefox/WebKit + actual Safari when accessible, no global overflow, local formula scroll, JS errors 0, touch/keyboard; P18 |
| T12 | Perf | Document device/OS/browser/viewport/release/cache, warm loaded chapter navigation ≤500ms (click→rendered ready), simple control ≤100ms (input→paint), sample ≥20 runs report median/p95/max, test cold separately; heavy math in workers/no UI blocking, lazy labs, measure actual; P18 |
| T13 | Release/security | Clean install/build from root with lock, local HTTP after install no network, CSP no untrusted eval, external links/source rights, SBOM/notices, dependency audit, private progress excluded, manifest integrity/atomic rollback; P07/P18 |
| T14 | Phys compatibility | Shared IDs/skills/units/AST, versioned ports and synthetic namespace fixture, no real account/Phys content/network required; P05/P07/P18 |
| T15 | Academic acceptance | Full R01–R24 trace, chapter review and sources, zero unresolved critical, separate counts, retain originals, accepted report; P06/P17/C/E and release |

B01→T05; B02→T04/T07; B03→T03/T07; B04→T08; B05→T05; B06→T02/T04; B07→T02/T03; B08→T01/T08; B09→T07; B10→T13; B11→T03; B12→T04; B13→T06/T09–T13. B findings not fixed by schema. P06 verify actual root Nova variant separately, compare historical pilot; no claiming local Nova HTML tests apply to root. 

P05 run results: 17 pure route validator tests on actual P04 registry; 40 pure JS fixture checks on schema (7 valid, 18 invalid shape, 15 semantic negatives). Full Draft 2020-12 validation script prepared; local checkout unavailable (DNS failure on git ls-remote in current turn). No browser/runtime/CAS/migration tests claimed for new architecture. Prior 13 curriculum tests P04 were on reconstructed fixtures, not re-run now. 
Commands after checkout: node scripts/validate_curriculum.mjs --check/--self-test (separate invocations), node scripts/validate_routes.mjs --check/--self-test, node scripts/check_p05_contracts.mjs, python scripts/check_p05_schema.py (jsonschema ≥4.18). P07 use actual Ajv2020, generated TS and global semantic validators; P18 add CI and browser matrix. Store actual commands, timestamp, commit, versions, device, outcomes and skips in reports; do not silently substitute synthetic checks for full standard validator. 

Trace R01/03/04/10/14/15→architecture/ADR/T01/T10/T13/T14; R02/16→migration/T09; R05/17/18→contracts/verification/T03; R06/11→T04; R07→T05; R08→T06; R09→physics schema/T03/T06; R12→T07; R13→T08; R19/20→T01–T15; R21–24→stage gates/roadmap/P06 handoff.