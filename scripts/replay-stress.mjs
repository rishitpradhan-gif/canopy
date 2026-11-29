import {writeNewFile} from './write-new-file.mjs';
import {stressReplay} from '../research/stress-replay.mjs';
try{
 const args=process.argv.slice(2),options={};
 for(let i=0;i<args.length;i+=2){const key=args[i],value=args[i+1];if(!['--scenario','--seed','--out'].includes(key)||options[key]!==undefined||!value||value.startsWith('--'))throw Error('Invalid replay arguments');options[key]=value;}
 if(!options['--scenario']||!options['--seed']||!options['--out'])throw Error('Scenario, seed and output are required');
 const capsule=await stressReplay({scenario:options['--scenario'],seed:Number(options['--seed'])});
 await writeNewFile(options['--out'],JSON.stringify(capsule,null,2)+'\n');
 console.log(JSON.stringify({output:options['--out'],scenario:capsule.research.scenario,seed:capsule.research.seed,metrics:capsule.research.exact_metrics,scope:'Synthetic replay only; existing output files are never overwritten.'},null,2));
}catch(e){console.error(e.code==='EEXIST'?'Output already exists. Choose a new --out path.':e.message);console.error('Usage: node scripts/replay-stress.mjs --scenario correlated-drift --seed 1001 --out replay.json');process.exitCode=1;}
