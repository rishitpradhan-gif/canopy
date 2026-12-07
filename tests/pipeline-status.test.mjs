import {test} from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {trackedRun} from '../scripts/tracked-run.mjs';
async function fixture(t){const dir=await mkdtemp(join(tmpdir(),'canopy-run-'));t.after(()=>rm(dir,{recursive:true,force:true}));return {dir,statusPath:join(dir,'status.json')};}
test('failed run replaces stale success and remains archived after recovery',async t=>{
 const {dir,statusPath}=await fixture(t);await writeFile(statusPath,JSON.stringify({status:'passed'}));
 const failed=await trackedRun(process.execPath,['-e',"console.error('deliberate regression');process.exit(7)"],{statusPath});
 assert.equal(failed.status,'failed');assert.equal(failed.exit_code,7);assert.match(failed.stderr,/deliberate regression/);
 assert.equal(JSON.parse(await readFile(statusPath)).id,failed.id);
 const passed=await trackedRun(process.execPath,['-e',"console.log('recovered')"],{statusPath});assert.equal(passed.status,'passed');
 assert.equal(JSON.parse(await readFile(statusPath)).id,passed.id);
 const files=await readdir(join(dir,'pipeline-failures'));assert.deepEqual(files,[`${failed.id}.json`]);
 assert.deepEqual(JSON.parse(await readFile(join(dir,'pipeline-failures',files[0]))),failed);
});
test('launch failure is recorded without treating missing output as success',async t=>{
 const {dir,statusPath}=await fixture(t);const result=await trackedRun(join(dir,'missing-executable'),[],{statusPath});
 assert.equal(result.status,'failed');assert.equal(result.error.code,'ENOENT');assert.equal(result.exit_code,null);
});
test('timeout fails and preserves execution error',async t=>{
 const {statusPath}=await fixture(t);const result=await trackedRun(process.execPath,['-e','setInterval(()=>{},1000)'],{statusPath,timeout:100});
 assert.equal(result.status,'failed');assert.equal(result.error.code,'ETIMEDOUT');assert.equal(result.signal,'SIGTERM');
});
test('running status is persisted before starting the evaluated process',async t=>{
 const {statusPath}=await fixture(t);
 const result=await trackedRun(process.execPath,['-e',`const s=JSON.parse(require('fs').readFileSync(process.argv[1]));if(s.status!=='running')process.exit(9);`,statusPath],{statusPath});
 assert.equal(result.status,'passed');
});

test('overlapping pipeline processes cannot launch twice or replace the active status',async t=>{
 const {spawn}=await import('node:child_process');
 const {dir,statusPath}=await fixture(t),marker=join(dir,'launches.txt');
 const source=new URL('../scripts/tracked-run.mjs',import.meta.url).href;
 const child=`const fs=require('fs');fs.appendFileSync(process.argv[1],'launched\\n');for(let i=0;!fs.existsSync(process.argv[1]+'.release');i++){if(i>500)process.exit(8);Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,20);}`;
 const code=`import {trackedRun} from ${JSON.stringify(source)};try{const r=await trackedRun(process.execPath,['-e',${JSON.stringify(child)},${JSON.stringify(marker)}],{statusPath:${JSON.stringify(statusPath)}});process.exitCode=r.status==='passed'?0:2;}catch(e){console.error(e.message);process.exitCode=3;}`;
 const launch=()=>{const p=spawn(process.execPath,['--input-type=module','-e',code]);let stderr='';p.stderr.on('data',b=>stderr+=b);const done=new Promise((resolve,reject)=>{p.on('error',reject);p.on('close',status=>resolve({status,stderr}));});return {p,done};};
 const first=launch();t.after(()=>first.p.kill());
 for(let i=0;;i++){try{await readFile(marker);break;}catch(e){if(e.code!=='ENOENT'||i>=200)throw e;await new Promise(r=>setTimeout(r,10));}}
 const active=await readFile(statusPath,'utf8');
 const second=launch();t.after(()=>second.p.kill());const rejected=await second.done;
 await writeFile(marker+'.release','release');
 assert.equal(rejected.status,3);assert.match(rejected.stderr,/already locked/);
 assert.equal(await readFile(statusPath,'utf8'),active,'contender must not change the running status');
 assert.equal((await first.done).status,0);
 assert.equal(await readFile(marker,'utf8'),'launched\n');
 assert.equal(JSON.parse(await readFile(statusPath)).status,'passed');
 assert(!((await readdir(dir)).includes('.status.json.lock')));
});

test('an existing lock fails closed without deleting evidence or replacing previous status',async t=>{
 const {mkdir}=await import('node:fs/promises');const {dir,statusPath}=await fixture(t);
 await writeFile(statusPath,'previous status');await mkdir(join(dir,'.status.json.lock'));
 await writeFile(join(join(dir,'.status.json.lock'),'owner.json'),'retained owner');
 await assert.rejects(trackedRun(process.execPath,['-e','process.exit(0)'],{statusPath}),/already locked/);
 assert.equal(await readFile(statusPath,'utf8'),'previous status');
 assert.equal(await readFile(join(join(dir,'.status.json.lock'),'owner.json'),'utf8'),'retained owner');
});
