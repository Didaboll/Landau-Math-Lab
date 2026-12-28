# ADR-001 — static-first Nova and shared learning core

Status: selected architecture for P05, integration proof pending P07; user approval of programme/method/benchmark remains P06. Date 2026-12-28.

| Decision | Choice | Alternatives / rationale |
|---|---|---|
| ADR-01 rendering | Astro + Starlight + official Starlight Nova | Existing design choice. Static documents and island hydration avoid SPA-wide JS; Nextra requires larger React app surface, Jupyter Book better for notebooks than exams. No theme rewrite. |
| ADR-02 interactive UI | React + TypeScript strict, native accessible controls and Nova CSS | Shared reusable islands; no mandatory shadcn/Mantine/Tailwind duplication. Only add audited components when needed. |
| ADR-03 math text | Markdown/MDX curated, remark-math + rehype-katex + KaTeX, plain TeX editor with live preview initially | Fast static rendering; MathJax fallback only if measured coverage requires it. MathLive optional after compatibility/licensing review, not needed to meet visual editor baseline. No trust=true. |
| ADR-04 data | JSON Schema 2020-12 + generated TS types; Ajv 8 build-time/standalone validators | Cross-platform schema suitable for Phys Lab/API, runtime shape checks independent of Astro collection loader. Use one canonical schema; do not generate code from imported schema. Precompile trusted schemas at build for CSP. |
| ADR-05 search | Starlight local Pagefind | Static index, no paid service. Additional exact ID/formula aliases in local generated index. Russian/tokenization and math search tested P15. |
| ADR-06 CAS | Own restricted AST, exact rational/polynomial rules, optional audited symbolic adapter (Nerdamer family candidate); SymPy offline developer oracle | Existing pilot parser B01 unsafe semantically; no direct raw text to CAS. Library does not decide equivalence without domains. Scope gates P10/P11; no eval/buildFunction. SymPy via constructed AST, never sympify/parse_expr on raw untrusted input. |
| ADR-07 graphics | SVG/Canvas, native controls, reusable pure math models; optional Three.js for genuine 3D | Minimize bundle and dependencies; heavy models lazy-load in workers; accessible text/table alternative, SVG/PNG/CSV export. |
| ADR-08 progress | IndexedDB native adapter, localStorage only theme/small settings | Async transactional writes, revisioned event log+snapshot; portable JSON export. Browser origin scoped; no personal records in Git. Future sync via port. |
| ADR-09 tests | Node test runner, TypeScript, Ajv, Python/SymPy, Playwright + real Safari where available | Low toolchain overhead; deterministic fixtures, actual device metrics, negative tests. Playwright WebKit not equivalent to Safari. |
| ADR-10 packaging | npm workspaces, lockfile, static dist, Node supported LTS compatible with chosen Astro; Python isolated dev/test env | No runtime paid APIs/DB, no monolithic HTML as primary artifact; preserve historical release. Version pins after dependency compatibility spike, not fabricated. |

## License policy and preliminary bill of materials

| Package | Expected upstream license | role / verification source |
|---|---|---|
| Astro, Starlight | MIT | https://github.com/withastro/astro ; https://github.com/withastro/starlight |
| starlight-theme-nova | MIT | https://github.com/ocavue/starlight-theme-nova (selected; actual build not checked) |
| React | MIT | https://github.com/facebook/react |
| TypeScript | Apache-2.0 | https://github.com/microsoft/TypeScript |
| remark-math, rehype-katex, KaTeX | MIT | https://github.com/remarkjs/remark-math ; https://github.com/KaTeX/KaTeX |
| Pagefind | MIT | https://github.com/CloudCannon/pagefind |
| Ajv | MIT | https://github.com/ajv-validator/ajv ; https://ajv.js.org/json-schema |
| Nerdamer | version-specific: older MIT, newer Apache-2.0 | candidate only, verify exact tag/API/CSP/no codegen before integration; https://github.com/jiggzson/nerdamer |
| Three.js | MIT | optional https://github.com/mrdoob/three.js |
| SymPy | BSD-3-Clause | dev-only https://github.com/sympy/sympy |
| Playwright | Apache-2.0 | https://github.com/microsoft/playwright |
| Node.js/npm | MIT/Artistic-2.0 respectively; bundled dependencies separately | https://github.com/nodejs/node ; https://github.com/npm/cli |
| Python | PSF-2.0 (and bundled notices) | https://docs.python.org/3/license.html |
 
Preliminary upstream license labels, not audited installed dependency tree. Verify exact version licenses incl. fonts, assets, transitive deps, Python packages, notices; generate THIRD_PARTY_NOTICES and SBOM SPDX/CycloneDX at P07, retain copyrights. Reject unknown, incompatible or paid-only deps until resolved. Public repo does not establish a license for our authored code/content; user selects project licensing before redistribution, do not unilaterally apply MIT to course. Source permissions separate from dependency licensing; original textbook passages/illustrations not copied wholesale. No package install or official Nova build run at P05. Official docs: https://docs.astro.build/en/guides/content-collections/ ; https://docs.astro.build/en/guides/integrations-guide/react/ ; https://starlight.astro.build/ ; https://katex.org/docs/options ; https://pagefind.app/ ; https://docs.sympy.org/latest/citing.html. 

P07 compatibility gate: pin compatible supported Node, Astro/Starlight/Nova/React/MDX/KaTeX versions by package peer deps, npm ci clean, build and preview offline post-install; typecheck strict, render long formulas/labels, shared progress, no unsafe CSP codegen, 5 viewport checks. If Nova conflicts with chosen versions, resolve compatible releases before replacing theme; ask user before changing visual foundation. Record reproducible versions and licenses; no automatic upgrade to latest.