import {mkdtemp,writeFile,link,rm} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
// A same-filesystem hard link publishes complete bytes without replacing a case.
export async function writeNewFile(destination,content,{write=writeFile}={}){
 const target=resolve(destination),temporary=await mkdtemp(join(dirname(target),'.canopy-replay-'));
 try{const staged=join(temporary,'capsule');await write(staged,content);await link(staged,target);}
 finally{await rm(temporary,{recursive:true,force:true});}
}
