import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,readFile,writeFile,readdir,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {writeNewFile} from '../scripts/write-new-file.mjs';
test('partial replay writes never publish a destination or leave staging files',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'canopy-atomic-'));t.after(()=>rm(dir,{recursive:true,force:true}));const target=join(dir,'case.json');
 await assert.rejects(writeNewFile(target,'complete',{write:async path=>{await writeFile(path,'partial');throw Error('injected disk failure');}}),/disk failure/);
 assert.deepEqual(await readdir(dir),[]);await writeNewFile(target,'complete');assert.equal(await readFile(target,'utf8'),'complete');
});
test('concurrent replay publication preserves exactly one complete case',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'canopy-race-'));t.after(()=>rm(dir,{recursive:true,force:true}));const target=join(dir,'case.json');
 const results=await Promise.allSettled([writeNewFile(target,'first'),writeNewFile(target,'second')]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(results.find(r=>r.status==='rejected').reason.code,'EEXIST');assert(['first','second'].includes(await readFile(target,'utf8')));assert.deepEqual(await readdir(dir),['case.json']);
});
