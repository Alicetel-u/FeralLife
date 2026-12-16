import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {VOICE_MANIFEST} from '../src/voice-manifest.js';
import {VOICE_REVIEW_CATALOG} from '../src/voice-review-catalog.js';
import {tracePlayableVoiceLines} from '../tools/voice-reachability.mjs';

test('the 34 accepted recordings and all three announcer clips keep their exact bytes',async()=>{
 const kept=JSON.parse(await readFile(new URL('./fixtures/protected-voice-clips.json',import.meta.url),'utf8'));
 assert.equal(kept.length,37);
 assert.equal(kept.filter(row=>VOICE_MANIFEST[row.key]?.speaker==='announcer').length,3);
 assert.equal(new Set(kept.map(row=>row.key)).size,37);
 for(const {key,file,sha256} of kept){
  const clip=VOICE_MANIFEST[key];assert.ok(clip);
  assert.equal(clip.fastFile||clip.file,file);
  const bytes=await readFile(new URL('../'+file,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sha256);
 }
});

test('all transferred retakes keep their audio and review annotations',async()=>{
 const traces=tracePlayableVoiceLines(VOICE_MANIFEST);
 const revisions=Object.values(VOICE_MANIFEST).filter(clip=>clip.reviewRevision?.startsWith('stage5'));
 assert.equal(new Set(revisions.map(clip=>clip.file)).size,11);
 for(const clip of revisions){
  assert.ok(clip.repairComment);
  assert.ok((await readFile(new URL('../'+(clip.fastFile||clip.file),import.meta.url))).length>128);
 }
 for(const [key,clip] of Object.entries(VOICE_MANIFEST)){
  if(!clip.repairReview||!clip.reviewRevision?.startsWith('stage5')||!traces.lines.get(key)?.recorded)continue;
  assert.ok(VOICE_REVIEW_CATALOG.some(row=>row.id===key&&row.repairReview),key);
 }
});
