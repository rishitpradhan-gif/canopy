import {fileURLToPath} from 'node:url';
import {evaluate} from '../dist/core.mjs';
import {stressRecording,physicalWindowTruth} from './stress-generator.mjs';
import {analyzeWithBaselineAudit} from './baseline-audit.mjs';
import {expectedCoverage} from './coverage.mjs';
import {sourceHashes} from '../scripts/source-hashes.mjs';

export async function stressReplay({scenario,seed}){
  const dataset=stressRecording({scenario,seed}),truth=physicalWindowTruth(dataset),{report,baseline_audit}=analyzeWithBaselineAudit(dataset);
  const source_hashes=await sourceHashes(['dist/core.mjs','research/stress-generator.mjs','research/coverage.mjs','research/baseline-audit.mjs','research/stress-replay.mjs','scripts/source-hashes.mjs','scripts/replay-stress.mjs','scripts/write-new-file.mjs'],{root:fileURLToPath(new URL('../',import.meta.url))});
  return {schema:'canopy-capsule/1',dataset,settings:report.settings,report,
    research:{schema:'canopy-stress-replay/1',baseline_audit,scenario:dataset.provenance.scenario,seed:dataset.provenance.seed,truth_windows:truth,exact_metrics:evaluate(report,truth),coverage:expectedCoverage(report,dataset.provenance.latent,truth),source_hashes,
      limitation:'Replay of an already inspected synthetic scenario and seed with default analysis settings. Constructed truth is generator metadata, not measured physical evidence. Hashes identify local source bytes, not authenticity. This is not a held-out test, detector improvement or hardware/clinical validation.'}};
}
