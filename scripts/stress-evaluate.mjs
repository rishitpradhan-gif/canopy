import {mkdir,readFile,writeFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
import {analyze,evaluate,VERSION} from '../dist/core.mjs';import {stressRecording,physicalWindowTruth,STRESS_CASES} from '../research/stress-generator.mjs';
import {analyzeWithBaselineAudit} from '../research/baseline-audit.mjs';
import {expectedCoverage} from '../research/coverage.mjs';
import {matchWindows} from '../research/window-matching.mjs';
import {summarizeRecordings} from '../research/recording-summary.mjs';
const records=[],baseline_audits=[];for(const scenario of STRESS_CASES)for(let seed=1001;seed<=1020;seed++){
  const d=stressRecording({scenario,seed}),truth=physicalWindowTruth(d),{report:r,baseline_audit}=analyzeWithBaselineAudit(d);
  if(scenario==='baseline-starved')baseline_audits.push({scenario,seed,...baseline_audit});
  const post=r.windows,eligible=post.filter(w=>w.eligible>=r.settings.min_peers);
  const {states,...coverage}=expectedCoverage(r,d.provenance.latent,truth);
  const flagged=post.filter(w=>w.detected).map(({start_s,cell})=>({start_s,cell}));
  const tolerance_diagnostics=[{time_tolerance_s:0,space_tolerance_m:0},{time_tolerance_s:30,space_tolerance_m:0},{time_tolerance_s:30,space_tolerance_m:50}].map(settings=>matchWindows(flagged,truth,{...settings,cell_m:r.settings.cell_m}));
  records.push({scenario,seed,...(scenario==='baseline-starved'?{baseline_excluded:r.baseline.excluded}:{}),samples:d.samples.length,truth_windows:truth.length,...evaluate(r,truth),reported_windows:post.length,eligible_windows:eligible.length,eligible_fraction_among_reported:eligible.length/post.length,coverage,flagged_windows:flagged,expected_truth_windows:truth,tolerance_diagnostics,extrapolated_readings:r.quality.extrapolated,missing_packets:r.quality.missing_packets});
}
const summary=STRESS_CASES.map(scenario=>{const xs=records.filter(r=>r.scenario===scenario);return {scenario,recordings:xs.length,recording_diagnostics:summarizeRecordings(xs),tp:xs.reduce((s,r)=>s+r.tp,0),fp:xs.reduce((s,r)=>s+r.fp,0),fn:xs.reduce((s,r)=>s+r.fn,0),recordings_with_flags_without_physical_truth:xs.filter(r=>r.fp>0).length};});
const paired_cohort=records.filter(r=>r.scenario==='cohort-drift').map(bias=>{
  const event=records.find(r=>r.scenario==='shared-event'&&r.seed===bias.seed);
  return {seed:bias.seed,event_truth_windows:event.truth_windows,cohort_truth_windows:bias.truth_windows,
    event_flagged_windows:event.flagged_windows.length,cohort_flagged_windows:bias.flagged_windows.length,
    identical_flagged_windows:JSON.stringify(event.flagged_windows)===JSON.stringify(bias.flagged_windows)};
});
const paired_baseline=records.filter(r=>r.scenario==='baseline-starved').map(starved=>{
  const event=records.find(r=>r.scenario==='shared-event'&&r.seed===starved.seed);
  return {seed:starved.seed,event_truth_windows:event.truth_windows,starved_truth_windows:starved.truth_windows,
    identical_truth_windows:JSON.stringify(event.expected_truth_windows)===JSON.stringify(starved.expected_truth_windows),
    baseline_excluded:starved.baseline_excluded,event_tp:event.tp,starved_tp:starved.tp,
    event_coverage:starved.coverage.event_coverage,misses_without_eligible_evidence:starved.coverage.event_windows_without_eligible_evidence};
});
const source_hashes={};for(const f of ['dist/core.mjs','research/stress-generator.mjs','research/coverage.mjs','research/baseline-audit.mjs','research/window-matching.mjs','research/recording-summary.mjs','scripts/stress-evaluate.mjs'])source_hashes[f]=createHash('sha256').update(await readFile(f)).digest('hex');
const out={schema:'canopy-independent-stress/3',engine:VERSION,created_at:new Date().toISOString(),node:process.version,settings:analyze(stressRecording()).settings,source_hashes,seed_range:[1001,1020],summary,records,baseline_audits,paired_baseline:{comparisons:paired_baseline,scope:'Calibration-only omission of all pre-120 s packets from three of four event-cell devices. Post-baseline packets and latent truth equal the shared-event pair. This designed missing-calibration stress is not measured device failure, held-out performance or a detector improvement.'},paired_cohort:{comparisons:paired_cohort,scope:'Paired synthetic fixtures deliberately share HR, activity, geometry and sampling. Their ambient traces differ during the injected interval. Current HR voting flags coincide; this is not indistinguishability of all available measurements, a field result or causal validation.'},scope:'Synthetic out-of-model stress test. Exact default 30 s / 50 m temporal-cell matching, no tolerance; truth uses counterfactual device event contribution >=8 bpm in at least half the window readings for >=60% of the four devices. False positives here mean flags without this constructed physical contribution, not false detections of any measured change. Legacy eligible_fraction_among_reported excludes absent windows. The coverage object instead uses the supplied counterfactual observation domain, with eligibility, silent windows, and unconditional/eligible-only event recall kept separate; this denominator is unavailable from received packets alone. Tolerance diagnostics additionally use maximum-cardinality one-to-one matching at (0 s,0 m), (30 s,0 m), and (30 s,50 m); these post-hoc sensitivity settings are not held-out performance or detector improvements. Exact counts above are unchanged. No parameter tuning, hardware/clinical validation, or assertion of independent scientific review.'};
await mkdir('docs',{recursive:true});await writeFile('docs/independent-stress-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(summary,null,2));
