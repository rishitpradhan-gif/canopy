import {analyze,validateDataset} from '../dist/core.mjs';

// Audit the unchanged detector's calibration admission rule on normalized rows.
// Recompute analysis here so the audit is never paired with a caller's stale report.
export function analyzeWithBaselineAudit(dataset,settings={}){
  const report=analyze(dataset,settings),{rows}=validateDataset(dataset);
  const end=report.baseline.end_s,minimum_span_s=report.settings.baseline_s*.6;
  const groups=new Map();
  for(const row of rows){
    if(!groups.has(row.device))groups.set(row.device,{received:[],qualified:[]});
    if(row.t_s>=end)continue;
    const g=groups.get(row.device);g.received.push(row);
    if(row.quality>=report.settings.quality_min)g.qualified.push(row);
  }
  const devices=[...groups].sort(([a],[b])=>a.localeCompare(b,'en')).map(([device,g])=>{
    const n=g.qualified.length,span=n?g.qualified.at(-1).t_s-g.qualified[0].t_s:null;
    const fitted=Object.hasOwn(report.baseline.models,device);
    if(fitted!==(n>=12&&span>=minimum_span_s))throw Error('Baseline audit rule differs from detector admission');
    return {device,received_baseline_packets:g.received.length,qualified_baseline_packets:n,
      rejected_quality_packets:g.received.length-n,qualified_span_s:span,model_fitted:fitted,
      failures:fitted?[]:[...(!g.received.length?['no-received-baseline']:[]),...(n<12?['insufficient-qualified-count']:[]),...(span===null||span<minimum_span_s?['insufficient-qualified-span']:[])]};
  });
  return {report,baseline_audit:{schema:'canopy-baseline-audit/1',start_s:report.baseline.start_s,end_s:end,
    rules:{quality_min:report.settings.quality_min,minimum_qualified_packets:12,minimum_qualified_span_s:minimum_span_s},devices,
    limitation:'Descriptive audit of the current detector calibration admission on normalized received packets. Missing baseline packets and low quality are separate counts. Entirely unobserved devices are unknown. A fitted model does not establish representative calibration, prediction accuracy, causal or clinical validity.'}};
}
