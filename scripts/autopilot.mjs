import {spawnSync} from 'node:child_process';import {mkdir,writeFile,readdir} from 'node:fs/promises';import {sourceHashes,verifySourceHashes} from './source-hashes.mjs';
import {simulate,VERSION} from '../dist/core.mjs';import {challenge} from '../dist/evidence.mjs';
await mkdir('docs',{recursive:true});
const testFiles=(await readdir('tests')).filter(f=>f.endsWith('.test.mjs')).sort().map(f=>`tests/${f}`);
const hashes=await sourceHashes(['package.json','dist/core.mjs','dist/evidence.mjs','scripts/autopilot.mjs','scripts/package.py','scripts/verify-package.py','scripts/verify_download.py','scripts/run-pipeline.mjs','scripts/tracked-run.mjs','scripts/source-hashes.mjs','scripts/stress-evaluate.mjs','research/stress-generator.mjs','research/coverage.mjs','research/baseline-audit.mjs','research/window-matching.mjs','research/recording-summary.mjs','research/stress-replay.mjs','scripts/replay-stress.mjs','scripts/verify-stress.mjs','scripts/write-new-file.mjs','cli.mjs',...testFiles]);
const tests=spawnSync(process.execPath,['--test',...testFiles],{encoding:'utf8'});
if(tests.status!==0){process.stderr.write(tests.stdout+tests.stderr);process.exit(1);}
const records=[];for(const scenario of ['shared','workload','sensor','null','dropout','boundary','drift'])for(let seed=101;seed<=120;seed++){const r=challenge(simulate({scenario,seed}));records.push({scenario,seed,...r.summary,sensitive:r.candidates.filter(c=>c.classification==='sensitive-to-analysis-choices').length,unsupported_trials:r.trials.filter(t=>t.error).length});}
const violations=records.filter(r=>r.unsupported_trials||(['null','workload','sensor','dropout'].includes(r.scenario)&&r.nominal_candidates!==0)||(r.scenario==='shared'&&r.nominal_candidates!==6)||(r.scenario==='drift'&&r.nominal_candidates===0));
const report={schema:'canopy-pipeline/1',engine:VERSION,created_at:new Date().toISOString(),node:process.version,source_hashes:hashes,tests_passed:true,verification:{test_file_count:testFiles.length,test_files:testFiles},regression_gates_passed:violations.length===0,violations,recordings:records.length,analyses:records.length*9,records,interpretation:'Synthetic sensitivity suite. Stability under tested changes is not correctness, causal identification, or clinical validation.'};
await verifySourceHashes(hashes);
await writeFile('docs/autopilot-results.json',JSON.stringify(report,null,2)+'\n');if(violations.length){console.error(`${violations.length} regression gates failed; report retained`);process.exit(1);}console.log(`Core/API/challenge tests and regression gates passed. ${records.length} recordings, ${report.analyses} analysis runs. Report: docs/autopilot-results.json`);
const stress=spawnSync(process.execPath,['scripts/stress-evaluate.mjs'],{encoding:'utf8'});process.stdout.write(stress.stdout);if(stress.status!==0){process.stderr.write(stress.stderr);process.exit(1);}

await verifySourceHashes(hashes);
