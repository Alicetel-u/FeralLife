// Restore immutable release media into the normal source asset layout.
// These parts are source storage only; Pages and local builds still serve
// individual media files, so existing browser caching and preload order apply.
import {access,mkdir,readFile,writeFile,rename,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const store=join(root,'asset-packs');
const hash=b=>createHash('sha256').update(b).digest('hex');
const exists=async p=>access(p).then(()=>true,e=>{if(e.code==='ENOENT')return false;throw e;});
export async function restoreReleaseAssets(){
 if(!await exists(store))return;
 for(const packDir of (await readdir(store,{withFileTypes:true})).filter(e=>e.isDirectory()).sort((a,b)=>a.name.localeCompare(b.name))){
  const dir=join(store,packDir.name),packs=JSON.parse(await readFile(join(dir,'manifest.json'),'utf8'));
  const pending=new Map(),alreadyPresent=new Set();
  for(const pack of packs){
   if(!/^\d+\.bin$/.test(pack.name))throw new Error('Invalid release asset part');
   const additions=[];
   for(const row of pack.files){
    if(!/^assets\/(?:[\w-]+\/)*[\w.-]+\.(?:mp3|wav|webp|png|svg)$/.test(row.path)||row.path.split('/').some(s=>s==='..'))throw new Error('Invalid release asset path: '+row.path);
    const file=resolve(root,row.path);
    if(alreadyPresent.has(file))continue;
    if(!pending.has(file)&&await exists(file)){alreadyPresent.add(file);continue;}
    additions.push([file,row]);
   }
   if(!additions.length)continue;
   const bytes=await readFile(join(dir,pack.name));
   if(hash(bytes)!==pack.sha256)throw new Error('Damaged release asset part: '+pack.name);
   for(const [file,row] of additions){
    const {offset,length,fileOffset,fileSize,fileSha256}=row;
    if(![offset,length,fileOffset,fileSize].every(n=>Number.isSafeInteger(n)&&n>=0)||offset+length>bytes.length||fileOffset+length>fileSize)throw new Error('Invalid release asset offset');
    const saved=pending.get(file)||{data:Buffer.alloc(fileSize),written:0};
    if(fileOffset!==saved.written||saved.data.length!==fileSize)throw new Error('Noncontiguous release asset: '+row.path);
    bytes.copy(saved.data,fileOffset,offset,offset+length);saved.written+=length;
    if(saved.written===fileSize){
     if(hash(saved.data)!==fileSha256)throw new Error('Damaged release asset: '+row.path);
     await mkdir(dirname(file),{recursive:true});
     const temporary=file+'.restoring-'+process.pid;
     await writeFile(temporary,saved.data);
     await rename(temporary,file);
     pending.delete(file);alreadyPresent.add(file);
    }else pending.set(file,saved);
   }
  }
  if(pending.size)throw new Error('Incomplete release assets');
 }
}
await restoreReleaseAssets();
