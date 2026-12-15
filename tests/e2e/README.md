# InsoleAce E2E Verification Suite (`tests/e2e/`)

Opaque-box, requirement-driven Playwright + Node.js v24 ESM verification suite for the `insoleace.com` storefront redesign, implementing **188 test cases** across 4 Tiers (`80` Tier 1 + `80` Tier 2 + `18` Tier 3 + `10` Tier 4) covering Features `F01`–`F16`.

## Architecture (7 Self-Contained ESM Files)

| File | Responsibility |
|---|---|
| `run_e2e.mjs` | Main CLI orchestrator & 188-case 4-Tier Matrix evaluator (`80` T1, `80` T2, `18` T3, `10` T4); emits `<out>/report.json`, `<out>/summary.md`, and exits `0` iff 100% of executed checks and matrix cases pass. |
| `harness.mjs` | Mode A (`--dist <dir>`, socket-free virtual host `http://insoleace.local` with path traversal guard, directory index, SPA fallback, MIME map, HTTP `206 Partial Content` `Range` support, and external URL gate) & Mode B (`--url <origin>`). |
| `snapshot.mjs` | Loads authoritative live-site reference data from `--snapshot` / `INSOLEACE_SNAPSHOT_DIR`, decodes HTML entities (`&#8211;`, `&#8217;`, `&amp;`, etc.), and exports parity expectations (products, 20 variations, 13-row comparison table, UK 3–12 Size Guide, 7 conditions, 48 blog posts, 12 categories, legal policies, 8 defect-fix rules). |
| `tier1_content_parity.mjs` | Standalone & importable live-content fidelity verifier across all 23 primary/alias routes and all 48 blog posts, plus all 8 live-defect checks (`royal-elementor-addons.com`, `PHOTO-2026-01-12-14-50-40.jpg`, `"MCA"`, `"hells stabilisation"`, `"Structual"`, `placeholder.png`, clean `<title>` tags, `msanantabadil@gmail.com`). |
| `inspector.mjs` | Desktop (`1440x900`), Mobile (`390x844`), Narrow (`320x568`), and Wide (`1920x1080`) visual/motion/layout audit: runtime error capture, `<img>`/`<video>` readiness (MP4 + WebM + poster), `<canvas>` compositor SHA-256 + PNG pixel variance + scroll frame delta + resize check, smooth scroll probe, typography & reveal checks, overflow/clipping/overlap detection, and `0%/25%/50%/75%/100%` PNG screenshot export. |
| `suite_journeys.mjs` | Strictly opaque-box interactive storefront journeys covering Tier 1/2 controls, all 18 Tier 3 pairwise combinations (`T3-01`..`T3-18`), and all 10 Tier 4 real-world personas (`T4-01`..`T4-10`). |
| `README.md` | Documentation, CLI usage, Playwright resolution, and dry-run guide. |

## Playwright Resolution

`harness.mjs` resolves `playwright` automatically using `createRequire` in order:
1. Local `node_modules/playwright`
2. `process.env.PLAYWRIGHT_MODULE_PATH`
3. `process.env.NODE_PATH`
4. `%LOCALAPPDATA%\npm-cache\_npx\<hash>\node_modules\playwright` (including `705bc6b22212b352`, `e41f203b7505f1fb`, and dynamic `_npx` cache scan)

Chromium executable resolution falls back to `%LOCALAPPDATA%\ms-playwright\chromium_headless_shell-*` / `chromium-*` (e.g. `chromium-1243`). `launchBrowser` sets `cwd = <outDir>`, `CHROME_LOG_FILE`, and `--log-file=<outDir>\chromium.log`, so on Windows `chrome-headless-shell` writes its logs to `<outDir>\debug.log` (while `<outDir>\chromium.log` is also created) and the workspace root `debug.log` is never touched.

## Running the Suite

### Full E2E Run against Built `dist/` (Mode A — Offline Sandbox Compatible)
```powershell
node tests/e2e/run_e2e.mjs --dist c:\Users\japne\Desktop\Insoleace\dist --out c:\Users\japne\Desktop\Insoleace\tests\e2e\reports
```

### Full E2E Run against `vite preview` (Mode B)
```powershell
node tests/e2e/run_e2e.mjs --url http://127.0.0.1:4173 --out c:\Users\japne\Desktop\Insoleace\tests\e2e\reports
```

### Standalone Content Parity Check
```powershell
node tests/e2e/tier1_content_parity.mjs --dist c:\Users\japne\Desktop\Insoleace\dist --out c:\Users\japne\Desktop\Insoleace\tests\e2e\reports
```

### CLI Flags
- `--dist <dir>`: Static build directory served via virtual host `http://insoleace.local`
- `--url <origin>`: Live HTTP origin (Mode B)
- `--snapshot <dir>`: Override live snapshot directory (`INSOLEACE_SNAPSHOT_DIR`)
- `--out <dir>`: Output directory (`report.json`, `summary.md`, `screenshots/`, `debug.log`, `chromium.log`)
- `--tier <1|2|3|4|all>`: Tier filter for interactive journeys and matrix evaluation
- `--suite <parity|smoke|flows|motion|all>`: Comma-separated suite filter
- `--route <path>`: Single route filter for targeted debugging
- `--headed`: Launch Chromium non-headless
- `--help`: Show CLI help

## Tier Coverage Mapping (`TEST_INFRA.md` & `test_matrix.md`)

- **Tier 1 (80 Cases — Feature Coverage):** `5` cases per feature × `16` features (`T1-F01-01`..`T1-F16-05`).
- **Tier 2 (80 Cases — Boundary & Corner Cases):** `5` cases per feature × `16` features (`T2-F01-01`..`T2-F16-05`).
- **Tier 3 (18 Cases — Cross-Feature Pairwise):** `T3-01`..`T3-18`.
- **Tier 4 (10 Cases — Real-World Journeys & Visual Rubric):** `T4-01`..`T4-10`, plus `0%`, `25%`, `50%`, `75%`, `100%` Desktop (`1440x900`) and Mobile (`390x844`) PNG screenshots saved under `<outDir>/screenshots/desktop/` and `<outDir>/screenshots/mobile/`.

## Dry-Run Self-Validation

Before running against a production `dist/`, verify the suite itself using:
1. Syntax check: `Get-ChildItem tests/e2e/*.mjs | ForEach-Object { node --check $_.FullName }`
2. Synthetic green & defect-injected fixtures in a temporary directory (`--dist <tmp>/green_dist --out <tmp>/out_green` and `--dist <tmp>/bad_dist --out <tmp>/out_bad`) to verify deterministic `0` vs `1` exit codes without touching `dist/` or the workspace root `debug.log`.
