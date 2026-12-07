import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {stressRecording,physicalWindowTruth,STRESS_CASES} from '../research/stress-generator.mjs';import {validateDataset,analyze} from '../dist/core.mjs';
test('independent stress generator does not import the detector or its simulator',async()=>{const code=await readFile(new URL('../research/stress-generator.mjs',import.meta.url),'utf8');assert.doesNotMatch(code,/^import\s/m);});
test('all independent fixtures satisfy the recording protocol and replay deterministically',()=>{for(const scenario of STRESS_CASES){const d=stressRecording({scenario});assert.ok(validateDataset(d).rows.length>1000);assert.deepEqual(d,stressRecording({scenario}));}});
test('physical truth distinguishes sensor drift from an injected environmental contribution',()=>{assert.equal(physicalWindowTruth(stressRecording({scenario:'correlated-drift'})).length,0);assert.equal(physicalWindowTruth(stressRecording({scenario:'lagged-workload'})).length,0);assert.ok(physicalWindowTruth(stressRecording()).length>0);});
test('packet loss cannot erase counterfactual physical ground truth',()=>{const full=stressRecording(),drop=stressRecording({scenario:'dropout-event'});assert.deepEqual(physicalWindowTruth(full),physicalWindowTruth(drop));assert.ok(drop.samples.length<drop.provenance.latent.length);});
test('the detector never consumes synthetic ground truth metadata',()=>{const d=stressRecording();assert.deepEqual(analyze(d),analyze({schema:d.schema,samples:d.samples}));});
test('spatially localized cohort bias reproduces event HR votes without constructed physical truth',()=>{
 const event=stressRecording({scenario:'shared-event',seed:1001}),bias=stressRecording({scenario:'cohort-drift',seed:1001});
 assert.deepEqual(bias,stressRecording({scenario:'cohort-drift',seed:1001}));
 assert.deepEqual(bias.samples.map(({ambient_c,...row})=>row),event.samples.map(({ambient_c,...row})=>row));
 assert.equal(physicalWindowTruth(bias).length,0);assert.ok(physicalWindowTruth(event).length>0);
 assert.ok(bias.provenance.latent.every(r=>r.physical_signal===false));
 for(let i=0;i<bias.samples.length;i++){
  const r=event.samples[i],difference=r.ambient_c-bias.samples[i].ambient_c;
  const injected=r.device.match(/\d+/)[0]%3===1&&r.t_s>=300&&r.t_s<480;
  assert.ok(Math.abs(difference-(injected?4:0))<1e-10);
 }
 const a=analyze(event),b=analyze(bias);
 const votes=report=>report.windows.map(({start_s,cell,eligible,votes,detected,robust,leave_one_out})=>({start_s,cell,eligible,votes,detected,robust,leave_one_out}));
 assert.deepEqual(votes(a),votes(b));assert.deepEqual(a.summary,b.summary);assert.ok(b.summary.shared_windows>0);
});

test('baseline-starved pairing removes calibration only while retaining received event packets and latent truth',async()=>{
 const {expectedCoverage}=await import('../research/coverage.mjs');
 for(let seed=1001;seed<=1020;seed++){
 const full=stressRecording({scenario:'shared-event',seed});
 const starved=stressRecording({scenario:'baseline-starved',seed});
 const uncalibrated=new Set(['S001','S004','S007']);
 assert.deepEqual(starved,stressRecording({scenario:'baseline-starved',seed}));
 assert.deepEqual(starved.samples,full.samples.filter(r=>!(r.t_s<120&&uncalibrated.has(r.device))));
 assert.deepEqual(starved.provenance.latent,full.provenance.latent);
 assert.deepEqual(starved.samples.filter(r=>r.t_s>=120),full.samples.filter(r=>r.t_s>=120));
 const truth=physicalWindowTruth(starved);assert.equal(truth.length,7);
 const report=analyze(starved);assert.deepEqual([...report.baseline.excluded].sort(),[...uncalibrated].sort());
 const coverage=expectedCoverage(report,starved.provenance.latent,truth);
 assert.equal(report.summary.shared_windows,0);
 assert.equal(coverage.event_recall_all,0);
 assert.equal(coverage.event_windows_without_eligible_evidence,7);
 }
});
