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
