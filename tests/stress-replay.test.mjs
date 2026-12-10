import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {spawnSync} from 'node:child_process';
import {stressReplay} from '../research/stress-replay.mjs';import {analyze} from '../dist/core.mjs';
test('failure replay capsules are deterministic and reconstruct the default detector result',async()=>{
 const a=await stressReplay({scenario:'correlated-drift',seed:1001}),b=await stressReplay({scenario:'correlated-drift',seed:1001});assert.deepEqual(a,b);assert.equal(a.schema,'canopy-capsule/1');assert.equal(a.research.exact_metrics.fp,14);assert.equal(a.research.truth_windows.length,0);assert.deepEqual(analyze(a.dataset,a.settings),a.report);assert.ok(a.research.source_hashes['research/stress-replay.mjs']);assert.ok(Buffer.byteLength(JSON.stringify(a))<10*1024*1024);
 const miss=await stressReplay({scenario:'dropout-event',seed:1011});assert.equal(miss.research.exact_metrics.fn,6);assert.equal(miss.research.coverage.truth_windows,7);
 const baseline=await stressReplay({scenario:'baseline-starved',seed:1001});assert.equal(baseline.research.exact_metrics.fn,7);assert.deepEqual(baseline.research.baseline_audit.devices.filter(d=>!d.model_fitted).map(d=>d.device),['S001','S004','S007']);assert.ok(baseline.research.source_hashes['research/baseline-audit.mjs']);assert.equal(baseline.research.coverage.event_windows_without_eligible_evidence,7);assert.deepEqual(analyze(baseline.dataset,baseline.settings),baseline.report);
 const cohort=await stressReplay({scenario:'cohort-drift',seed:1001});assert.equal(cohort.research.truth_windows.length,0);assert.equal(cohort.research.exact_metrics.fp,4);assert.deepEqual(analyze(cohort.dataset,cohort.settings),cohort.report);
});
test('replay command creates a CLI-readable capsule and refuses overwriting preserved cases',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'canopy-replay-'));t.after(()=>rm(dir,{recursive:true,force:true}));const output=join(dir,'case.json');
 const args=['scripts/replay-stress.mjs','--scenario','correlated-drift','--seed','1001','--out',output];const run=()=>spawnSync(process.execPath,args,{encoding:'utf8'});assert.equal(run().status,0);const original=await readFile(output);const analysis=spawnSync(process.execPath,['cli.mjs','analyze',output],{encoding:'utf8'});assert.equal(analysis.status,0,analysis.stderr);assert.deepEqual(JSON.parse(analysis.stdout),JSON.parse(original).report);
 const repeated=run();assert.notEqual(repeated.status,0);assert.match(repeated.stderr,/already exists/);assert.deepEqual(await readFile(output),original);
});
test('invalid replay configurations reject before producing a capsule',async()=>{
 for(const opts of [{scenario:'unknown',seed:1001},{scenario:'shared-event',seed:0},{scenario:'shared-event',seed:1.5}])await assert.rejects(stressReplay(opts),/Invalid/);
 const invalid=spawnSync(process.execPath,['scripts/replay-stress.mjs','--unexpected','value'],{encoding:'utf8'});assert.notEqual(invalid.status,0);assert.match(invalid.stderr,/Invalid replay arguments/);
});

test('verification replays stored evidence and rejects altered results, including on legacy capsules',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'canopy-verify-'));t.after(()=>rm(dir,{recursive:true,force:true}));const path=join(dir,'capsule.json');
 const original=await stressReplay({scenario:'baseline-starved',seed:1001});
 const run=async capsule=>{
  await writeFile(path,JSON.stringify(capsule));return spawnSync(process.execPath,['scripts/verify-stress.mjs',path],{encoding:'utf8'});
 };
 const valid=await run(original);assert.equal(valid.status,0,valid.stderr);
 assert.deepEqual(JSON.parse(valid.stdout),{verified:true,baseline_audit_checked:true});
 for(const [field,alter] of [
  ['settings',c=>c.settings.z_threshold++],
  ['report',c=>c.report.summary.shared_windows++],
  ['truth_windows',c=>c.research.truth_windows.pop()],
  ['exact_metrics',c=>c.research.exact_metrics.fn--],
  ['coverage',c=>c.research.coverage.truth_windows--],
  ['baseline_audit',c=>c.research.baseline_audit.devices[0].post_baseline.received_packets--]
 ]){
  const changed=structuredClone(original);alter(changed);
  const rejected=await run(changed);assert.equal(rejected.status,1);assert.match(rejected.stderr,new RegExp('Replay mismatch in '+field));
 }
 const legacy=structuredClone(original);delete legacy.research.baseline_audit;
 const older=await run(legacy);assert.equal(older.status,0,older.stderr);
 assert.equal(JSON.parse(older.stdout).baseline_audit_checked,false);
});

test('seed regeneration detects coherent replays relabeled with a different seed or scenario',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'canopy-regenerate-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const path=join(dir,'capsule.json');
 const original=await stressReplay({scenario:'baseline-starved',seed:1001});
 const run=(...flags)=>spawnSync(process.execPath,['scripts/verify-stress.mjs',path,...flags],{encoding:'utf8'});
 await writeFile(path,JSON.stringify(original));
 const valid=run('--regenerate');
 assert.equal(valid.status,0,valid.stderr);
 assert.equal(JSON.parse(valid.stdout).generator_match,true);
 for(const labels of [{seed:1002},{scenario:'shared-event'}]){
  const capsule=structuredClone(original);
  Object.assign(capsule.research,labels);
  Object.assign(capsule.dataset.provenance,labels);
  await writeFile(path,JSON.stringify(capsule));
  assert.equal(run().status,0,'embedded evidence still recomputes');
  const rejected=run('--regenerate');
  assert.equal(rejected.status,1);
  assert.match(rejected.stderr,/dataset disagrees with the current generator/);
 }
});
