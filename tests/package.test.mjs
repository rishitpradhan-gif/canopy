import {test} from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,mkdir,writeFile,copyFile,rm,symlink,readFile,chmod,utimes} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {spawnSync} from 'node:child_process';
test('release package excludes local diagnostics and hidden files while retaining reproducible evidence',async t=>{
 const root=await mkdtemp(join(tmpdir(),'canopy-package-'));t.after(()=>rm(root,{recursive:true,force:true}));
 for(const dir of ['scripts','dist','docs/pipeline-failures','tests','research'])await mkdir(join(root,dir),{recursive:true});
 for(const name of ['package.json','server.mjs','cli.mjs','README.md','DEVELOPMENT.md','LICENSE','dist/index.html','docs/benchmark-full.json','docs/pipeline-status.json','docs/pipeline-failures/local.json','research/.env.local'])await writeFile(join(root,name),'fixture');
 await copyFile(new URL('../scripts/package.py',import.meta.url),join(root,'scripts/package.py'));
 await symlink(join(root,'docs/pipeline-failures/local.json'),join(root,'docs/aliased-diagnostic.json'));
 await symlink(join(root,'docs/pipeline-failures'),join(root,'research/aliased-directory'));
 const run=spawnSync('python3',[join(root,'scripts/package.py')],{encoding:'utf8'});assert.equal(run.status,0,run.stderr);
 const listing=spawnSync('python3',['-c','import json,sys,zipfile;print(json.dumps(zipfile.ZipFile(sys.argv[1]).namelist()))',join(root,'dist/downloads/canopy-local.zip')],{encoding:'utf8'});assert.equal(listing.status,0,listing.stderr);const names=JSON.parse(listing.stdout);
 assert(names.includes('canopy/docs/benchmark-full.json'));assert(names.includes('canopy/dist/index.html'));assert(!names.includes('canopy/docs/pipeline-status.json'));assert(!names.some(n=>n.includes('pipeline-failures')));assert(!names.some(n=>n.includes('.env')));assert(!names.some(n=>n.includes('aliased-')),'symbolic links must not reintroduce excluded files');
 const archive=join(root,'dist/downloads/canopy-local.zip'),before=await readFile(archive);
 const checksum=await readFile(join(root,'dist/downloads/SHA256SUMS.txt'));
 const readme=join(root,'README.md');
 await chmod(readme,0o755);
 await utimes(readme,new Date('2002-02-03T04:05:06Z'),new Date('2002-02-03T04:05:06Z'));
 const rebuilt=spawnSync('python3',[join(root,'scripts/package.py')],{encoding:'utf8',env:{...process.env,TZ:'UTC'}});
 assert.equal(rebuilt.status,0,rebuilt.stderr);
 assert.equal(Buffer.compare(await readFile(archive),before),0,'checkout mode and timestamps must not alter ZIP bytes');
 assert.deepEqual(await readFile(join(root,'dist/downloads/SHA256SUMS.txt')),checksum);
 const interrupted=spawnSync('python3',['-c',`import runpy,sys,zipfile
original=zipfile.ZipFile.open
count=0
def fail(self,*args,**kwargs):
 global count
 count+=1
 if count==2: raise OSError('synthetic archive write failure')
 return original(self,*args,**kwargs)
zipfile.ZipFile.open=fail
runpy.run_path(sys.argv[1],run_name='__main__')`,join(root,'scripts/package.py')],{encoding:'utf8'});
 assert.notEqual(interrupted.status,0);assert.match(interrupted.stderr,/synthetic archive write failure/);assert.deepEqual(await readFile(archive),before);assert.deepEqual(await readFile(join(root,'dist/downloads/SHA256SUMS.txt')),checksum);
 const temporaryFiles=spawnSync('python3',['-c',`import pathlib,sys;print(len(list(pathlib.Path(sys.argv[1]).glob('.canopy-*'))))`,join(root,'dist/downloads')],{encoding:'utf8'});assert.equal(temporaryFiles.stdout.trim(),'0');
await rm(join(root,'README.md'));await symlink(join(root,'docs/pipeline-failures/local.json'),join(root,'README.md'));const rejected=spawnSync('python3',[join(root,'scripts/package.py')],{encoding:'utf8'});assert.notEqual(rejected.status,0);assert.match(rejected.stderr,/regular file/);assert.deepEqual(await readFile(archive),before,'invalid required input must not truncate the last archive');
});

test('download verification rejects stale or malformed checksums before opening archive bytes',async t=>{
 const root=await mkdtemp(join(tmpdir(),'canopy-checksum-'));t.after(()=>rm(root,{recursive:true,force:true}));
 await copyFile(new URL('../scripts/verify_download.py',import.meta.url),join(root,'verify_download.py'));
 const run=spawnSync('python3',['-c',`from pathlib import Path
import hashlib, io, zipfile
from verify_download import verified_archive
p=Path('canopy-local.zip'); sums=Path('SHA256SUMS.txt')
with zipfile.ZipFile(p,'w') as z: z.writestr('canopy/README.md','synthetic')
original=p.read_bytes(); digest=hashlib.sha256(original).hexdigest()
sums.write_text(digest+'  canopy-local.zip\\n')
assert verified_archive(p,sums)==original
# A ZIP with trailing bytes still passes CRC, but is not the advertised download.
p.write_bytes(original+b'changed')
assert zipfile.ZipFile(p).testzip() is None
try: verified_archive(p,sums)
except ValueError as e: assert 'checksum mismatch' in str(e)
else: raise AssertionError('stale checksum accepted')
p.write_bytes(original)
for text in [digest+'  other.zip\\n', digest+'  canopy-local.zip\\n'+digest+'  canopy-local.zip\\n','not a checksum',digest.upper()+'  canopy-local.zip\\n']:
 sums.write_text(text)
 try: verified_archive(p,sums)
 except ValueError: pass
 else: raise AssertionError('malformed checksum accepted')
sums.unlink()
try: verified_archive(p,sums)
except FileNotFoundError: pass
else: raise AssertionError('missing checksum accepted')
print('checksum guards passed')`],{cwd:root,encoding:'utf8'});
 assert.equal(run.status,0,run.stderr);assert.match(run.stdout,/checksum guards passed/);
});
