import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {compactArtFor,COMPACT_ART} from '../tools/compact-images.mjs';

test('compact artwork uses known variants only when present and never changes voice or unrelated paths',()=>{
 const dir=mkdtempSync(join(tmpdir(),'feral-compact-test-'));
 try{
  mkdirSync(join(dir,'assets'));
  const png='assets/apartments.png';
  const input=`<img src="${png}"><audio src="assets/voices/abc.mp3"></audio> assets/other.png`;
  assert.equal(compactArtFor(dir)(input),input);
  writeFileSync(join(dir,COMPACT_ART[png]),'test');
  assert.equal(compactArtFor(dir)(input),input.replace(png,COMPACT_ART[png]));
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('Pages version rewrite targets the HTML tag, not the app code that detects it',()=>{
 const build=readFileSync(new URL('../build-pages.mjs',import.meta.url),'utf8');
 assert.match(build,/\^\(\[ \\t\]\*<meta name="app-version" content="\)/);
});
