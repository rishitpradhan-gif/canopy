# Canopy

**A signal needs witnesses.** An experimental evidence workbench for shared changes in wearable sensor networks.

Canopy fits an activity baseline for each wearer, looks for agreement among nearby devices, and reruns the decision after removing each witness. A replay lets you inspect what the detector used, why it excluded readings, and where its conclusion breaks.

![Canopy replay](docs/desktop.png)

## Try locally

Download and extract the release toolkit. Install **Node.js 22 or later**, open a terminal in the extracted folder, and run:

```sh
node server.mjs
```

Open **http://127.0.0.1:4435**. Stop with Ctrl+C. No npm install, account, API key, cloud database, or model download is required. If the port is occupied, macOS/Linux: `PORT=4436 node server.mjs`; PowerShell: `$env:PORT=4436; node server.mjs`.

The server listens only on loopback. The hosted replay uses browser-side analysis; the HTTP API is available in the local toolkit. This is a local web application, not a signed native installer or a device firmware package.

## A complete experiment

1. Open the shared-event simulation. Its readings are generated from a seeded linear activity model with an injected change; they are not recordings of people.
2. Scrub the replay. Decisions use the **last completed** time window, so the verdict does not use future packets relative to the playhead. The full individual trace is a retrospective plot.
3. Remove a witness. See whether the finding survives with less support.
4. Try activity-only, one-sensor drift, packet loss, cell-boundary splitting, and coordinated drift.
5. Export an experiment capsule. Reopening it recomputes the analysis from the dataset and settings; saved report text is not trusted.

The implementation includes a browser worker, a shared analysis module, CLI, loopback HTTP API, input validation, packet-quality accounting, seedable stress cases, report/capsule export, reproducible benchmark, and browser tests.

## Programmatic access

```js
import {analyze, simulate} from './dist/core.mjs';
const dataset = simulate({scenario:'shared', seed:7, devices:12});
const report = analyze(dataset);
console.log(report.summary);
```

```sh
node cli.mjs simulate shared --seed 7 --devices 12 --out recording.json
node cli.mjs analyze recording.json --out report.json
node cli.mjs analyze docs/example-capsule.json --out replay.json
```

With the local server running:

```sh
curl http://127.0.0.1:4435/api/analyze \
  -H 'Content-Type: application/json' \
  --data-binary @recording.json
```

The API also accepts `{ "dataset": ..., "settings": ... }`. It rejects cross-origin requests and unexpected Host headers and limits bodies to 10 MiB. It has no persistence or authentication and is intended for a single trusted local operator. Do not expose it to a network or run untrusted programs against it. Dataset processing is batch and in memory.

## Your data

See [the protocol](docs/protocol.md). Device-neutral JSON is supported. There is **no VEX adapter, BLE ingestion, phone app, real-time device connection, clinical inference, or Vexis integration** in this release. Vexis inspired the distributed sensing problem; this project does not claim ownership of Vexis IP or a connection to its hardware.

The browser supports 50,000 samples and 10 MiB per import; the CLI/engine supports up to 500,000 samples and 1,000 devices. The CLI file limit is 100 MiB. Local coordinates, physiological values, and device identifiers are included in exported capsules. Use pseudonyms; no actual wearer records are bundled. No analytics or third-party scripts/fonts are used.

## What distinguishes this prototype

The unit of work is a **challengeable group-level finding**, rather than only an individual trace: per-device baseline support, spatial/temporal quorum, exact single-device-removal checks, and a replayable input-plus-settings capsule. These are implemented features, not a claim that no existing tool has them. See [positioning and prior work](docs/positioning.md).

See [the method and elementary guarantees](docs/method.md). The algorithm is a transparent baseline built from standard regression, robust residual scaling, and quorum rules. No novel statistical method, calibrated uncertainty, causal identification, medical validity, or large-scale field deployment is claimed.

## Validation

### Automated challenge suite, version 0.2

Use **Run nine challenges** in the replay, or run `node cli.mjs challenge recording.json --out evidence.json`. The local API exposes the same suite at `POST /api/challenge`. It checks prespecified changes to residual thresholds, quorum, grid origin, and cell size. Candidate matching uses the same time window and voter-set Jaccard overlap of at least 0.5, not identical shifted coordinates. Its stability label is conditional on these nine tests, not a confidence probability or a causal result. Correlated sensor drift can survive all checks. The suite accepts up to 50,000 samples.

`npm run automate` runs core/API/challenge tests and 140 seeded recordings through nine analyses each, writes hashed-source evidence to `docs/autopilot-results.json`, and exits unsuccessfully if its explicit regression gates fail. It does not publish code by itself. A separately configured daily development agent continues bounded improvements; details and the next work are in [DEVELOPMENT.md](DEVELOPMENT.md).

This review branch adds a separate [nonlinear stress generator and evaluation](docs/independent-stress.md), including delayed response, autocorrelated noise, nuisance changes, and packet loss. The automation discovers every test module and also records this diagnostic suite. Its failures are retained without adjusting the production detector or implying a performance pass. The hosted preview and downloadable 0.2 release remain unchanged pending review.

[The stack review](docs/ai-stack-review.md) distinguishes four actually executed scientific libraries from documentation-only candidates. The optional comparison runs 75 point-detector fits/rules and 15 offline segmentations across 15 synthetic recordings. It is exploratory and is not a group-event detector leaderboard. Its dependencies are isolated from the zero-dependency runtime.

```sh
npm test
node scripts/benchmark.mjs --full
```

The full benchmark runs 100 seeds in each of seven scenarios and single scale probes up to 1,000 synthetic devices / 500,000 samples. Raw results, runtime, hardware, and caveats are in [benchmark-full.json](docs/benchmark-full.json). These toy cases share the detector's linear assumptions. Their clean-case scores must not be used as estimates of real-world accuracy. Coordinated drift deliberately demonstrates a causal ambiguity; boundary splitting demonstrates incomplete coverage.

Optional browser regression tests require Google Chrome and `@playwright/test` installed as a development dependency:

```sh
npm install --no-save --package-lock=false @playwright/test
node server.mjs
# In a second terminal:
node tests/browser.mjs
```

After rebuilding a download with `python3 scripts/package.py`, run `python3 scripts/verify-package.py`. This verifies the advertised SHA-256 against the exact bytes extracted before running CLI/API smoke checks. A mismatch can occur during a rebuild: wait and retry. The checksum detects byte changes; it does not authenticate a publisher.

The tests save screenshots and a synthetic capsule to `docs/`. Only Chrome has been checked. Figma tooling was unavailable because of the existing account quota; the interface was authored directly in HTML/CSS.

## Develop further

[The validation plan](docs/validation-plan.md) separates simulation, device replay, controlled bench tests, and consented field research. Future work includes adaptive spatial neighborhoods, uncertainty calibration, a workload-matched control group, correlated-error models, device-clock synchronization, and streamed storage. These are planned, not shipped.

Built for Rishit Pradhan's portfolio with AI-assisted implementation. MIT licensed. Benchmark results document software behavior; they do not imply peer review, a validated medical product, or deployment with real personnel.


## Replay a synthetic stress failure

From the extracted local toolkit, select a scenario and seed from `docs/independent-stress-results.json` (including its `recording_diagnostics.worst_recordings` lists):

```sh
npm run replay:stress -- --scenario correlated-drift --seed 1001 --out replay.json
node cli.mjs analyze replay.json
```

The command refuses an existing output file. Choose a new path to retain earlier cases. The export uses the existing `canopy-capsule/1` format and includes default settings, the computed report, synthetic ground truth, exact metrics, expected-domain coverage, and source hashes. Its samples are generated locally; no devices or external model services are accessed. The same seed and source bytes yield the same capsule. It can also be selected through the workbench's existing capsule-file input; browser UI code is unchanged, and the new export was checked through the CLI rather than a new browser run.

Seed 1001 under correlated drift retains 14 nuisance flags without constructed physical truth. `--scenario dropout-event --seed 1011` retains six misses out of seven constructed truth windows. These are known synthetic failures to investigate, not field evidence or held-out performance. Inspecting or tuning on them does not turn them into a fresh test set. Source hashes identify files, not authenticity or an immutable execution environment.


The research-only stress suite also includes `cohort-drift`: a spatially collocated shared-instrument bias matched to the injected event's HR response but without physical-event truth or an ambient increase. All 20 paired seeds produce identical current HR-voting flags; the bias case retains 75 nuisance flags. See [the paired-fixture limitations](docs/independent-stress.md). Run `npm run replay:stress -- --scenario cohort-drift --seed 1001 --out cohort.json` for the four-flag example. This expands the diagnostic suite to 120 synthetic recordings and does not change the detector.

The diagnostic suite also includes `baseline-starved`: three event-cell devices lose calibration packets while every post-baseline packet remains identical to the paired shared-event recording. Across twenty synthetic seeds, all 140 constructed event windows lack eligible evidence. `npm run replay:stress -- --scenario baseline-starved --seed 1001 --out baseline-miss.json` exports one inspectable case. This demonstrates a coverage limitation, not real-device performance; see `docs/independent-stress.md` for the pairing and assumptions.


The evaluation wrapper refuses overlapping runs for the same status path. If an interrupted run leaves `docs/.pipeline-status.json.lock/`, inspect `owner.json` and confirm the wrapper and its evaluation child have stopped before manually removing the abandoned directory. Direct execution of evaluator scripts bypasses this coordination; see `DEVELOPMENT.md`.

Stress replay capsules include `research.baseline_audit`: per-device calibration counts, quality rejections, qualified time span and failed model-admission checks. This distinguishes absent calibration from low-quality or short-span support. See `docs/independent-stress.md`; a fitted model alone does not establish adequate real-world calibration.

The calibration audit also partitions received post-baseline packets by quality, missing model and activity support, with separate eligible/ineligible peer-window counts. Supported packets do not necessarily become votes: one unsupported reading can exclude its whole peer-window. This explains existing evidence loss without changing detector decisions.
