import {open} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {DEFAULTS, evaluate} from '../dist/core.mjs';
import {analyzeWithBaselineAudit} from '../research/baseline-audit.mjs';
import {expectedCoverage} from '../research/coverage.mjs';
import {physicalWindowTruth} from '../research/stress-generator.mjs';

async function verify(path) {
  const file = await open(path, 'r');
  let capsule;
  try {
    const limit = 10 * 1024 * 1024;
    const bytes = Buffer.alloc(limit + 1);
    let size = 0;
    while (size <= limit) {
      const {bytesRead} = await file.read(bytes, size, bytes.length - size, null);
      if (!bytesRead) break;
      size += bytesRead;
    }
    if (size > limit) throw Error('Capsule exceeds 10 MiB');
    capsule = JSON.parse(bytes.toString('utf8', 0, size));
  } finally {
    await file.close();
  }
  const {dataset, research, settings} = capsule ?? {};
  if (capsule?.schema !== 'canopy-capsule/1' || research?.schema !== 'canopy-stress-replay/1' ||
      dataset?.provenance?.kind !== 'synthetic' || !Array.isArray(dataset.provenance.latent)) {
    throw Error('Expected a synthetic stress replay capsule');
  }
  if (!isDeepStrictEqual(settings, DEFAULTS)) throw Error('Replay mismatch in settings');
  const {report, baseline_audit} = analyzeWithBaselineAudit(dataset, settings);
  const truth = physicalWindowTruth(dataset);
  const coverage = expectedCoverage(report, dataset.provenance.latent, truth, {cell_m:report.settings.cell_m});
  const check = (field, saved, current) => {
    // JSON serialization matches the on-disk representation, including null prototypes.
    if (!isDeepStrictEqual(saved, JSON.parse(JSON.stringify(current)))) throw Error('Replay mismatch in ' + field);
  };
  check('report', capsule.report, report);
  check('truth_windows', research.truth_windows, truth);
  check('exact_metrics', research.exact_metrics, evaluate(report, truth));
  check('coverage', research.coverage, coverage);
  const savedAudit = research.baseline_audit;
  if (savedAudit !== undefined) {
    // The first audit release predates post-baseline accounting. Project out
    // the later fields only when every device uses the earlier representation.
    if (Array.isArray(savedAudit?.devices) && savedAudit.devices.every(d => d && !Object.hasOwn(d, 'post_baseline'))) {
      baseline_audit.devices = baseline_audit.devices.map(({post_baseline, ...device}) => device);
      baseline_audit.limitation = 'Descriptive audit of the current detector calibration admission on normalized received packets. Missing baseline packets and low quality are separate counts. Entirely unobserved devices are unknown. A fitted model does not establish representative calibration, prediction accuracy, causal or clinical validity.';
    }
    check('baseline_audit', savedAudit, baseline_audit);
  }
  console.log(JSON.stringify({verified:true, baseline_audit_checked:savedAudit !== undefined}));
}

try {
  if (process.argv.length !== 3) throw Error('Usage: node scripts/verify-stress.mjs <capsule.json>');
  await verify(process.argv[2]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
