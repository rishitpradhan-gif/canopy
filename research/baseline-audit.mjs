import {analyze,validateDataset} from '../dist/core.mjs';

// Audit the unchanged detector's calibration admission rule on normalized rows.
// Recompute analysis here so the audit is never paired with a caller's stale report.
export function analyzeWithBaselineAudit(dataset,settings={}){
  const report=analyze(dataset,settings),{rows}=validateDataset(dataset);
  const end=report.baseline.end_s,minimum_span_s=report.settings.baseline_s*.6;
  const groups=new Map();
  for(const row of rows){
    if(!groups.has(row.device))groups.set(row.device,{received:[],qualified:[],post:{received_packets:0,low_quality_packets:0,no_model_packets:0,outside_activity_support_packets:0,within_activity_support_packets:0,eligible_peer_windows:0,ineligible_peer_windows:0}});
    const g=groups.get(row.device);
    if(row.t_s>=end){
      const p=g.post,m=report.baseline.models[row.device];p.received_packets++;
      if(row.quality<report.settings.quality_min)p.low_quality_packets++;
      else if(!m)p.no_model_packets++;
      else if(row.activity<m.min_activity-.05||row.activity>m.max_activity+.05)p.outside_activity_support_packets++;
      else p.within_activity_support_packets++;
      continue;
    }
    g.received.push(row);
    if(row.quality>=report.settings.quality_min)g.qualified.push(row);
  }
  for(const window of report.windows)for(const peer of window.peers){const p=groups.get(peer.device).post;p[peer.eligible?'eligible_peer_windows':'ineligible_peer_windows']++;}
  const devices=[...groups].sort(([a],[b])=>a.localeCompare(b,'en')).map(([device,g])=>{
    const n=g.qualified.length,span=n?g.qualified.at(-1).t_s-g.qualified[0].t_s:null;
    const fitted=Object.hasOwn(report.baseline.models,device);
    if(fitted!==(n>=12&&span>=minimum_span_s))throw Error('Baseline audit rule differs from detector admission');
    return {device,received_baseline_packets:g.received.length,qualified_baseline_packets:n,
      rejected_quality_packets:g.received.length-n,qualified_span_s:span,model_fitted:fitted,post_baseline:g.post,
      failures:fitted?[]:[...(!g.received.length?['no-received-baseline']:[]),...(n<12?['insufficient-qualified-count']:[]),...(span===null||span<minimum_span_s?['insufficient-qualified-span']:[])]};
  });
  if(devices.reduce((s,d)=>s+d.post_baseline.low_quality_packets,0)!==report.quality.low_quality||devices.reduce((s,d)=>s+d.post_baseline.outside_activity_support_packets,0)!==report.quality.extrapolated)throw Error('Packet support audit differs from detector accounting');
  return {report,baseline_audit:{schema:'canopy-baseline-audit/1',start_s:report.baseline.start_s,end_s:end,
    rules:{quality_min:report.settings.quality_min,minimum_qualified_packets:12,minimum_qualified_span_s:minimum_span_s},devices,
    limitation:'Descriptive audit of the current detector calibration admission on normalized received packets. Missing baseline packets and low quality are separate counts. Post-baseline packet categories are exclusive in quality/model/activity-support order. Within-support packets are not necessarily eligible window votes: one unsupported packet can exclude a whole peer-window. Entirely unobserved devices are unknown. A fitted model does not establish representative calibration, prediction accuracy, causal or clinical validity.'}};
}
