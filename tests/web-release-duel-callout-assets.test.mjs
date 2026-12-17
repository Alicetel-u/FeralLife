import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const root=new URL('../',import.meta.url);
const source=readFileSync(new URL('web-release/src/game-bundle.js',root),'utf8');
const manifest=new Set(JSON.parse(readFileSync(new URL('web-release/manifest.json',root),'utf8')).assets);
const slice=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)+a.length));
const {duelCalloutArt,duelChoices,duelReplyLines}=vm.runInNewContext([
 slice('const duelLine=', '// This deterioration'),
 slice('function duelCalloutArt(', 'function duelManagerFacesMoku('),
 '({duelCalloutArt,duelChoices,duelReplyLines})'
].join('\n'));
const expected=[['high','medium','moku'],['high','medium','moku'],['high','medium','moku'],['ultimate','medium','moku']];
for(let round=0;round<expected.length;round++){
 test('all three battle callouts are packaged for opponent '+(round+1),()=>{
  const choices=duelChoices(round);
  assert.equal(choices.length,3);
  for(const [index,choice] of choices.entries()){
   const attacks=duelReplyLines(round,choice).filter(line=>line.duelAttack);
   assert.equal(attacks.length,1);
   const kind=duelCalloutArt(attacks[0]);
   assert.equal(kind,expected[round][index]);
   const path='assets/comic-inserts/duel-callout-'+kind+'.svg';
   assert.ok(manifest.has(path),path+' referenced at runtime but missing from Pages package');
   assert.match(readFileSync(new URL(path,root),'utf8'),/^<svg[\s\S]*<\/svg>\s*$/);
   if(choice.id==='future')assert.equal(attacks[0].duelAttack,'こいつの未来に、勝手な値札をつけるな！');
  }
 });
}
