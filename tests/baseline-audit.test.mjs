import test from 'node:test';import assert from 'node:assert/strict';
import {analyzeWithBaselineAudit} from '../research/baseline-audit.mjs';
import {stressRecording} from '../research/stress-generator.mjs';import {analyze} from '../dist/core.mjs';
test('calibration audit separates absent, low-quality, sparse and short-span support',()=>{
 const d=stressRecording();
 d.samples=d.samples.filter(r=>r.t_s>=120||!(r.device==='S001'||r.device==='S002'&&r.seq>=11||r.device==='S003'&&r.t_s<60));
 for(const row of d.samples)if(row.device==='S004'&&row.t_s<120)row.quality=.1;
 const {report,baseline_audit:a}=analyzeWithBaselineAudit(d),by=id=>a.devices.find(x=>x.device===id);
 assert.deepEqual(report,analyze(d));
 assert.deepEqual([by('S001').received_baseline_packets,by('S001').qualified_baseline_packets,by('S001').qualified_span_s],[0,0,null]);
 assert(by('S001').failures.includes('no-received-baseline'));
 assert.equal(by('S002').qualified_baseline_packets,11);assert(by('S002').failures.includes('insufficient-qualified-count'));
 assert.equal(by('S003').qualified_baseline_packets,12);assert.equal(by('S003').qualified_span_s,55);assert.deepEqual(by('S003').failures,['insufficient-qualified-span']);
 assert.deepEqual([by('S004').received_baseline_packets,by('S004').qualified_baseline_packets,by('S004').rejected_quality_packets],[24,0,24]);assert(!by('S004').failures.includes('no-received-baseline'));
 assert.equal(by('S005').model_fitted,true);assert.deepEqual(by('S005').failures,[]);
 assert.equal(a.rules.minimum_qualified_span_s,72);
});
test('audit honors configured baseline and quality rules and protocol duplicate handling',()=>{
 const d=stressRecording();for(const r of d.samples)if(r.device==='S001')r.quality=.75;
 const strict=analyzeWithBaselineAudit(d,{baseline_s:180,quality_min:.8});const relaxed=analyzeWithBaselineAudit(d,{baseline_s:180,quality_min:.7});
 assert.equal(strict.baseline_audit.end_s,180);assert.equal(strict.baseline_audit.rules.minimum_qualified_span_s,108);
 assert.equal(strict.baseline_audit.devices[0].qualified_baseline_packets,0);assert.equal(relaxed.baseline_audit.devices[0].qualified_baseline_packets,36);
 d.samples.push({...d.samples[0]});assert.deepEqual(analyzeWithBaselineAudit(d,{baseline_s:180,quality_min:.7}).baseline_audit,relaxed.baseline_audit);
 assert.throws(()=>analyzeWithBaselineAudit(d,{baseline_s:1}),/Settings/);
});
test('calibration-loss replay explains exclusions without changing detection',()=>{
 const d=stressRecording({scenario:'baseline-starved'}),a=analyzeWithBaselineAudit(d);
 assert.deepEqual(a.report,analyze(d));assert.deepEqual(a.baseline_audit.devices.filter(x=>!x.model_fitted).map(x=>x.device),['S001','S004','S007']);
 assert(a.baseline_audit.devices.filter(x=>!x.model_fitted).every(x=>x.received_baseline_packets===0));
});

test('post-baseline support partitions packets and keeps packet support distinct from window eligibility',()=>{
 const d=stressRecording();d.samples=d.samples.filter(r=>!(r.device==='S001'&&r.t_s<120));
 for(const r of d.samples){
  if(['S003','S004','S005'].includes(r.device))r.activity=.5;
  if(r.t_s>=120){
   if(r.device==='S002'||r.device==='S001'&&r.t_s===120)r.quality=.1;
   if(r.device==='S003'||r.device==='S005'&&r.t_s===120)r.activity=.8;
   if(r.device==='S004')r.activity=.55;
  }
 }
 const {report,baseline_audit:a}=analyzeWithBaselineAudit(d),post=id=>a.devices.find(x=>x.device===id).post_baseline;
 assert.deepEqual(report,analyze(d));
 assert.deepEqual([post('S001').received_packets,post('S001').low_quality_packets,post('S001').no_model_packets],[156,1,155]);
 assert.equal(post('S002').low_quality_packets,156);assert.equal(post('S002').no_model_packets,0);
 assert.equal(post('S003').outside_activity_support_packets,156);assert.equal(post('S003').eligible_peer_windows,0);
 assert.equal(post('S004').within_activity_support_packets,156);assert.equal(post('S004').eligible_peer_windows,26);
 assert.equal(post('S005').within_activity_support_packets,155);assert.equal(post('S005').ineligible_peer_windows,1);assert.equal(post('S005').eligible_peer_windows,25);
 for(const {post_baseline:p} of a.devices)assert.equal(p.received_packets,p.low_quality_packets+p.no_model_packets+p.outside_activity_support_packets+p.within_activity_support_packets);
 assert.equal(a.devices.reduce((s,d)=>s+d.post_baseline.low_quality_packets,0),report.quality.low_quality);
 assert.equal(a.devices.reduce((s,d)=>s+d.post_baseline.outside_activity_support_packets,0),report.quality.extrapolated);
});
