# Canopy autonomous development checkpoint

Current direction: an evidence compiler for shared wearable-network findings. The product should expose sensitivity, confounding, and needed measurements, not convert physiological anomalies into confident causal or health claims.

The owner requested a daily development run. A native app heartbeat named **Develop Canopy** is active for 9 AM in the owner's Pacific timezone. This file is a project checkpoint, not the scheduler. The app's automation controls own the schedule. Runs depend on the app's execution environment and permissions; no uninterrupted external compute service is provisioned.

## Automation to run first

```sh
npm run automate
```

On this review branch this discovers all test modules (70 tests currently), runs 140 seeded recordings × nine analyses, then writes a separate 140-recording nonlinear stress evaluation. Reports include source hashes, settings, seeds, outcomes, and explicit clean-fixture regression gates. Failed gates must block release; preserve the failure report. The stress results are diagnostic, without a performance pass threshold. Run the Chrome test when browser-facing behavior changes. A preview on port 4435 is needed for that test; stop owned previews afterward.

The optional scientific environment can be recreated with Python 3.12+ in a disposable environment, installing `research/requirements-lock.txt`, then running `python research/compare.py`. Do not add those packages to the zero-dependency runtime. Four library stacks are exercised, not external language models. `docs/stack-comparison.json` describes the incompatible objectives and limits of their exploratory scores.

## Next bounded work

1. Review `research/stress-generator.mjs` and `docs/independent-stress.md`: a separate nonlinear/lagged/AR-noise generator and 100-recording evaluation now expose missed events and nuisance flags. Preserve these cases before testing detector changes. This scientific change is on a review branch and has not been deployed. The older sensitivity suite retains the original narrow generator.
2. The expected-domain coverage evaluator now rejects impossible eligibility counts above distinct scheduled devices, nonboolean detection states, malformed coordinates, and invalid settings. This checks structural consistency, not the authenticity of a supplied schedule. Review the expected-domain coverage evaluator in research/coverage.mjs. It now retains completely silent cells in the denominator and partitions misses into insufficient eligible evidence versus eligible-but-unflagged events. See docs/independent-stress.md. Research-only one-to-one spatial/temporal window matching is now available in research/window-matching.mjs, with post-hoc diagnostic sensitivities retained separately from unchanged exact metrics. Next prespecify a genuinely held-out cohort and metrics before comparing group-level alternatives; current Python metrics remain pointwise, not a Canopy leaderboard.
3. Test an overlapping-neighborhood alternative on held-out cell-boundary cases without weakening false-alarm checks.
4. Add a device-export adapter only after the owner identifies an actual device/data format. No physical hardware is connected yet.
5. Design an experiment-selection feature that states which independent measurement could distinguish competing explanations. Do not claim causal identification from quorum or sensitivity stability.

Source repo: rishitpradhan-gif/canopy. Hosted preview retains owner-only sharing. Prepare supported Sites source workflow before source edits, package tested state, and deploy the matching commit. Prefer a review branch for scientific/architectural changes. Do not publish personal data, start human studies, call paid APIs, or alter permissions. Keep a clear distinction between completed software, simulation findings, documentation review, and unvalidated research hypotheses.

## 2026-11-15 validation hardening

Coverage previously accepted sparse two-coordinate arrays because `Array.every` skips holes. Matching malformed schedule/report/truth cells could therefore produce plausible coverage. Finite timestamps and widths could also overflow window arithmetic and emit nonfinite window starts. Both cases were reproduced with failing regression tests before the fix; the fixtures remain in `tests/coverage.test.mjs`. Required coordinates are now checked explicitly and nonfinite derived window starts reject. This is evaluator input validation, not schedule authentication or a detector performance improvement. Existing synthetic failures remain retained. Browser/runtime assets are unchanged; no preview deployment is needed for this research-only change.

## 2026-11-16 pipeline execution status

`npm run automate` now writes `docs/pipeline-status.json` as running before launching the existing evaluation pipeline, then atomically replaces it with passed or failed. Check this status before interpreting older scientific reports: those reports can remain from an earlier successful invocation when a new run fails. Failure output, exit code, signal, and launch/timeout errors are retained in individually named `docs/pipeline-failures/*.json` files, even after recovery. These local diagnostic archives are gitignored because future error output may contain local paths or data; review before sharing. The latest status is checked in for this synthetic run.

The runner requests termination after ten minutes and limits output capture to 4 MiB per stream; overflow fails the run. Forced wrapper termination can leave status running, which is explicitly not success. The latest-status path is now coordinated by the exclusive lock described in the December 6 checkpoint below. Tests execute deliberate nonzero exits, missing commands, timeout, and recovery in temporary directories. This adds execution reliability, not new detector evidence. No browser assets changed and no preview deployment is required.

## 2026-11-17 release diagnostic isolation

A synthetic packaging regression reproduced that the archive builder recursively included gitignored `docs/pipeline-failures/` files and the latest pipeline status. Those execution logs can contain local paths or future user data even though the scientific reports are synthetic. The builder now excludes failure archives, pipeline execution status, hidden files and Python bytecode; the archive verifier independently rejects local diagnostics and hidden entries. Seeded scientific reports and executable tests remain included. The retained packaging regression uses a temporary directory with synthetic marker files, not personal data. This prevents a future diagnostic disclosure; no real user-data leak was demonstrated.

The core detector and browser assets are unchanged. Validation passed: all 48 core/API/research/packaging tests, 140 seeded recordings × nine analyses, the separate 100-recording stress evaluation, and extracted-toolkit CLI/challenge/server checks. The existing synthetic misses and nuisance flags are unchanged. No hosted deployment is required for this review-branch packaging change; owner-only sharing remains unchanged.

## 2026-11-19 symbolic-link release isolation

A retained synthetic regression reproduced a bypass of diagnostic exclusions: a regular-looking symlink in docs could point to an excluded pipeline failure file, and ZipFile.write followed it. The package builder now excludes symlinks and paths under symlinked ancestors. Required root files must be regular, nonsymlink inputs; that check occurs before opening the output archive, so invalid required inputs preserve the existing download. Tests include an aliased diagnostic, an aliased directory and a symlinked required README. Only synthetic marker files were used; no actual disclosure was demonstrated.

The detector and browser interface are unchanged. Existing nonlinear misses and correlated-drift flags remain diagnostic failures, not physical validation. The local toolkit was rebuilt and checked after the core/API/evaluation pipeline. No hosted preview or sharing change is appropriate for this packaging-only review-branch improvement.

## 2026-11-20 interrupted release rebuilds

The archive builder now writes to a temporary sibling and replaces the download only after the ZIP closes successfully. A retained regression injects an OSError on the second archive entry after one entry has already been written; the previous archive and checksum survive unchanged and the temporary file is removed. This covers ordinary build exceptions, not power-loss durability or an atomic transaction across the archive and separate checksum file. The checksum is still written after archive replacement; consumers must verify it and retry a mismatched pair during a rebuild.

Validation: the 48 core/API/research/packaging tests and 140 seeded recordings × nine analyses passed, with the separate 100-recording nonlinear stress report retaining its missed events and nuisance flags. Detector and browser files are unchanged; no browser rerun or hosted preview update is needed. This is release reliability work, not biological or field validation.


## 2026-11-24 sparse matching-coordinate rejection

A retained failing regression reproduced that the research-only window matcher accepted sparse two-coordinate arrays: Array.every skips holes. A malformed detected or truth cell could then be reported as an ordinary unmatched window, silently affecting FP/FN counts instead of rejecting an invalid evaluation input. Both required coordinates are now checked explicitly. Tests retain empty sparse cells and missing-first/missing-second coordinates on each matching side. This is the corresponding matcher fix to the earlier coverage-validator hardening, not a detector change or improved sensitivity claim.

Validation: all 49 core/API/research/packaging tests, 140 seeded recordings × nine analyses and the separate 100-recording nonlinear stress evaluation passed their existing execution/regression gates. Previously observed misses and nuisance flags remain retained; the stress evaluation remains diagnostic without a performance threshold. The downloadable toolkit was rebuilt and verified. Browser and detector assets are unchanged, so no browser rerun, hosted preview deployment or sharing change is needed. All recordings are synthetic; no physical-device, clinical or causal validation was performed.


## 2026-11-25 verification-source provenance

The pipeline report previously recorded `tests_passed` without identifying the test sources that produced that claim. Its source manifest now hashes every discovered test module, the stress generator/evaluators, package metadata, and the execution/reporting scripts in addition to detector/evidence sources. A separate `verification` object lists the discovered test paths and file count. Hash keys are sorted and duplicates removed; a missing source fails rather than producing an incomplete manifest. The retained regression checks exact bytes, stable ordering, changed assertion content, unchanged neighboring files, and missing inputs.

These are hashes of checkout files when the manifest is collected, not a signed execution attestation, immutable checkout snapshot or complete environment lock. Do not edit sources during a run. The generated reports still distinguish passed clean-fixture gates from diagnostic nonlinear failures. This adds traceability, not detector performance or physical validation. No browser assets changed; the existing private preview needs no update. Rebuild and verify the download after the pipeline so the new helper and tests are available for replay.


## 2026-11-26 evaluation source-drift guard

Verification-source hashes are now captured before tests and evaluation, then compared before writing the sensitivity report and after the separate stress run. Persistent changes or removal of a recorded source fail the pipeline rather than silently labeling replacement code as the code that passed. A retained temporary-file regression checks an unchanged source, changed assertions and deletion. This guards recorded source files only: it is not an immutable filesystem snapshot, a signature, or detection of transient edits restored between checks. Do not edit the checkout while running evaluations. Reports written before a late failure may remain; `docs/pipeline-status.json` remains the authority on overall execution success.

No detector or browser code changed. Existing nonlinear misses and nuisance flags remain diagnostic simulation findings, not physical validation. No hosted preview or sharing update is appropriate for this execution-integrity change. The prior local provenance commit was preserved after its stalled push; any delivery retry must be bounded and must not claim success without confirmation.


## 2026-11-27 recording-level adversarial diagnostics

Each stress-scenario summary now includes `recording_diagnostics`: event-containing and no-event recording counts, pooled window recall versus equally weighted event-recording recall, the number of recordings with false flags, nearest-rank median/p95/max false flags, and five replayable worst seeds ordered by false flags, misses, then seed. No-event denominators remain null. The new helper and its tests are included in source provenance. Regressions preserve an unequal-denominator example where pooled recall is 0.1 but macro recall is 0.5, zero-event/empty cohorts, tail-rank definitions, stable ranking under input permutations, and malformed/duplicate records.

All 54 tests and the 140-recording × nine-analysis regression suite passed; the separate 100-recording diagnostic stress evaluation completed. Existing exact TP/FP/FN and per-recording results are unchanged. The new distributions describe these already examined synthetic recordings, not confidence intervals, a held-out estimate, physical-device performance or detector improvement. Browser/detector assets are unchanged. Rebuild/verify the toolkit; no private preview or sharing update is needed.


## 2026-11-28 replayable stress capsules

`npm run replay:stress -- --scenario correlated-drift --seed 1001 --out replay.json` exports a deterministic `canopy-capsule/1` for an explicitly selected synthetic scenario/seed. The capsule contains generated samples, default settings, the detector report, constructed truth, exact metrics, coverage states and source hashes. It uses the existing CLI/browser capsule format; CLI loading is regression-tested. Existing output files are refused rather than overwritten. Invalid scenarios, seeds, unknown/duplicate arguments and missing options reject. No runtime API, browser asset or detector setting changed.

Regression cases preserve correlated-drift seed 1001 (14 nuisance flags, no constructed physical truth) and dropout-event seed 1011 (six missed windows out of seven). Replaying these is inspection of already examined failure cases, not a new hold-out cohort or evidence of improved detection. A complete hardware/clinical/causal validation is still absent. Rebuild and verify the toolkit so the new helper and command can run from the extracted download; the private hosted preview does not need an update.


## 2026-11-29 atomic failure-case publication

Stress replay now stages complete bytes in a temporary sibling directory and publishes by hard link, refusing an existing destination atomically. Injected partial-write failure leaves no final case; concurrent writers publish exactly one complete case and preserve it. Both regression fixtures are retained. The helper is included in evaluation and capsule provenance. This requires filesystem hard-link support; unsupported filesystems fail rather than falling back to a non-atomic write. Process termination may leave a hidden staging directory; power-loss durability is not guaranteed.

No detector or browser code changed. This is operational reliability for synthetic failure cases, not improved detection or physical validation. No hosted preview or permission change is needed.


## 2026-12-01 spatially localized cohort-bias challenge

Added `cohort-drift` to the independent stress suite. Four spatially collocated devices share an instrument bias with exactly the shared-event response kernel. Paired fixtures retain identical HR/activity/geometry/quality/sampling, but different ambient traces and constructed truth. A regression verifies the pairing, absence of physical truth, deterministic replay, and current vote parity; it initially rejected the unsupported scenario before implementation. The capsule test preserves seed 1001 with four nuisance flags.

All 20 paired seeds retain identical flagged windows. The added zero-physical-truth case produces 75 flags across 20 recordings; median/p95/max flags are 4/4/4. This is a deliberately constructed cross-device confounder, not measured firmware drift, evidence that every available channel is indistinguishable, or improved detector performance. The diagnostic report retains per-seed pairing and grows to 120 recordings; existing five-case metrics remain unchanged. Runtime/browser files are unchanged, and no hosted preview or sharing update is appropriate.

Validation completed: all 60 core/API/research/packaging tests passed through the pipeline, followed by 140 seeded recordings × nine analyses and 120 diagnostic recordings. Exact records and summaries for the original 100 diagnostic recordings were compared against the prior committed report and remained unchanged. All 20 new paired flag sets matched. The extracted toolkit's CLI, challenge and loopback-server checks passed. An initial restricted execution failed on loopback permissions; its diagnostic remains in the excluded local failure archive, followed by a passed pipeline status. No browser run was repeated because runtime and interface assets did not change.


## 2026-12-02 download checksum enforcement

The extracted-toolkit verifier previously checked ZIP CRCs but never checked the advertised SHA-256 manifest. A retained synthetic case appends bytes to an otherwise valid ZIP: its CRC check passes, while the published checksum no longer matches. Verification now validates the exact single-file manifest and checks a single in-memory archive snapshot before extraction or execution. It rejects missing, malformed, duplicate, wrong-filename and stale manifests. Reading the checked snapshot avoids reopening a replacement archive after verification. Package and verifier source files are now included in pipeline provenance.

This detects a mismatched archive/checksum pair during rebuilds; it does not make the two-file publication atomic, authenticate the publisher, sign the release, or prove source-to-binary equivalence. Runtime, browser and detector code are unchanged. No hosted preview or sharing change is needed for this review-branch release-verification improvement.

Validation passed: 61 core/API/research/packaging tests through the pipeline, 140 seeded recordings × nine analyses, and all 120 diagnostic stress recordings. Prior stress records and summaries remained exactly unchanged, preserving known misses and nuisance flags. The rebuilt toolkit passed SHA-256, ZIP integrity, extracted CLI/challenge and loopback-server checks. Browser tests were not repeated because interface/runtime assets are unchanged. All evidence remains synthetic.


## 2026-12-04 calibration-only coverage challenge

Added `baseline-starved`, paired with `shared-event` by omitting only the pre-120 s calibration packets of S001, S004 and S007. The other nine devices retain calibration; every received post-baseline packet and the full latent schedule/truth stay identical to the event pair. Tests cover all twenty seeds and replay capsules. The evaluator records excluded devices and paired coverage diagnostics separately. This is deliberately constructed calibration loss, not observed device behavior or a new held-out cohort. Runtime detector and browser code remain unchanged.

Implementation began during the interrupted December 3 run. Disk exhaustion prevented its full pipeline; no release or successful validation was claimed for that attempt.

Validation passed: all 62 core/API/research/packaging tests, 140 sensitivity recordings × nine analyses, and 140 diagnostic stress recordings. All original 120 diagnostic records and summaries remain byte-equivalent as parsed data; the twenty added pairs retain identical truth and seven uncovered truth windows each. The complete-calibration pairs recovered 75/140 windows; the calibration-starved pairs recovered 0/140, all lacking eligible evidence. The downloadable toolkit passed SHA-256, ZIP, extracted CLI/challenge and loopback checks. These are simulated coverage failures, not physical, clinical or causal validation. Browser assets and the private hosted preview are unchanged, so no browser rerun or preview deployment is appropriate.


## 2026-12-06 exclusive pipeline execution

Two independent wrapper processes previously could launch evaluations concurrently and overwrite the same status and scientific reports. A retained two-process regression reproduced both launching. `trackedRun` now acquires an atomic directory lock beside its status file before writing running status or starting a child. A contender fails without modifying the active status or deleting its lock; ordinary success, failure and timeout release the owned lock. Lock metadata records run ID, wrapper PID and start time. The lock directory is hidden and excluded from Git and downloadable artifacts.

An interrupted or forcibly terminated wrapper may leave `docs/.pipeline-status.json.lock/`. The next invocation fails closed. Inspect its `owner.json`, confirm that neither the wrapper nor its evaluation child is still running, and only then manually remove that directory and rerun. There is no automatic PID-based reclamation. This coordinates wrappers using the same status path, not arbitrary direct evaluator invocations, copied checkouts, distributed workers, or power-loss durability. It does not make reports immutable or add physical validation. Runtime/browser code and detector settings are unchanged; no hosted preview or sharing update is appropriate.

Validation passed: 64 core/API/research/packaging tests, 140 seeded sensitivity recordings × nine analyses, and 140 diagnostic stress recordings. All prior stress records and summaries remained unchanged. The concurrency regression uses independent wrapper processes, verifies exactly one child launch and unchanged active status, then checks lock cleanup. Existing recovery, launch-failure and timeout tests still pass. Browser/runtime code is unchanged; no browser rerun or hosted preview update is needed.


## 2026-12-07 per-device calibration audit

Stress replay capsules now carry a per-device calibration audit: received baseline packet count, quality-qualified count, rejected-quality count, qualified time span, fitted-model state and explicit failed admission checks. Missing packets, low quality, sparse counts and short spans are kept separate. The research helper recomputes analysis from the dataset/settings before auditing normalized rows, rather than trusting a caller-supplied report. It checks agreement with the unchanged detector's twelve-packet and 60%-span admission rule. Model admission is not evidence of representative calibration or prediction accuracy; completely unobserved devices remain unknown.

The diagnostic report retains audits for all twenty `baseline-starved` recordings, while capsules support every stress scenario. Regression fixtures exercise missing calibration, low-quality calibration, eleven-packet support, twelve packets compressed into 55 seconds, configured quality/baseline settings and duplicate normalization. Runtime/browser assets remain unchanged; no hosted preview or sharing update is appropriate.

Validation passed: 67 core/API/research/packaging tests, 140 sensitivity recordings × nine analyses, and 140 diagnostic stress recordings. Existing stress records and summaries remained unchanged; all twenty new calibration audits identify the same three zero-calibration devices. All findings remain synthetic. No browser rerun was needed because runtime/interface assets did not change.


## 2026-12-08 post-calibration support accounting

Per-device replay audits now partition post-baseline received packets into exclusive low-quality, no-model, outside-activity-support and within-support counts in detector processing order. Aggregate quality and extrapolation counts are checked against the recomputed report. Eligible/ineligible device-cell-time windows are counted separately from supported packets, avoiding the implication that each supported sample contributes a vote.

A retained mixed-support regression shows 155 within-support packets and one outside-support packet yielding 25 eligible windows and one ineligible window; that single unsupported packet prevents its full peer-window from voting. Other fixtures check low-quality precedence on an uncalibrated device, an entirely outside-support device, exact activity-margin inclusion, partition conservation and unchanged analysis. Counts describe received records only, not missing expected evidence. Runtime detector and browser assets are unchanged; no hosted preview or sharing update is appropriate.

Validation passed: all 68 core/API/research/packaging tests, 140 sensitivity recordings × nine analyses and 140 diagnostic stress recordings. Original stress records and summaries remained unchanged; all twenty retained calibration-loss audits conserve their per-device post-baseline packet partitions. No physical-device, clinical or causal validation was performed. Browser tests were not repeated because runtime/interface assets are unchanged.


## 2026-12-09 verify saved stress evidence

The toolkit now verifies a saved synthetic replay from its embedded packets and latent schedule. The command recomputes the report, truth windows, exact metrics, expected-domain coverage, and calibration audit where present. It reports the first inconsistent field and exits unsuccessfully. The verifier supports the earlier capsule formats with no audit or with only the original calibration fields. It uses the default stress settings and current analysis code, so changes to analytical semantics may require the original checkout. A successful check establishes internal agreement with the supplied inputs. Source hashes and the origin or authenticity of those inputs require separate verification.

Validation passed on retry after an existing API test hit a loopback fetch failure. Its diagnostic is retained locally. All 69 tests, 1,260 sensitivity analyses, and 140 synthetic stress recordings completed. Prior records, summaries, and calibration audits matched. Replays generated from the two older source revisions passed verification. Browser and detector code were outside the scope of this change.


## 2026-12-10 check replay seeds against the generator

The replay verifier accepts `--regenerate` to rebuild the entire synthetic dataset, including packets and latent truth, from its recorded scenario and seed. This catches mislabeled replays whose derived fields still agree with their embedded inputs. The check is opt-in because matching dataset values and metadata depends on the generator revision. It establishes agreement with the current generator. Publisher authenticity and hardware validation remain outside its scope.

All 70 tests, 1,260 sensitivity analyses, and 140 synthetic stress recordings completed. Prior records, summaries and calibration audits matched. The existing false flags and missed windows are preserved. CLI and research files changed, so browser validation and preview deployment were outside this update.

## 2026-12-11 reproducible toolkit archives

The ZIP now sorts member paths and uses fixed timestamps and file modes. This removes checkout time, time zone and filesystem permission differences from the download checksum. The packaging regression changes a fixture's timestamp and mode and checks for identical archive bytes and SHA-256. The interrupted-write case still checks that staging preserves the previous download.

Matching builds require identical included file contents and the same compression implementation. Rerunning the evaluations changes report timestamps, which changes the included bytes.

All 70 tests, 1,260 sensitivity analyses and 140 synthetic stress recordings completed. Prior records, summaries and audits matched. Two builds across different time zones produced identical archives. The downloadable toolkit passed SHA-256, ZIP, extracted CLI, challenge and loopback checks. The change applies to the review-branch download. Browser and hosted preview checks were outside its scope.
