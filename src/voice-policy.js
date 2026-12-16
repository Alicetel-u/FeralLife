// Only audited supporting-character quotes. The full visual text stays a narration line.
const MOB_DIALOGUE_ACTORS = new Map([["男「……あ？」",["mob-stalker",2]],["男「なんだよ、お前。邪魔すんなよ。」",["mob-stalker",2]],["男「……っ！ わ、分かったよ！」",["mob-stalker",2]],["男「あっ！ ルナちゃん！」",["mob-stalker",2]],["男「やっと見つけたよ！ 急に連絡くれなくなるから、心配したんだよ？」",["mob-stalker",2]],["男「頑張って探したんだ。ルナちゃん、引っ越したんでしょ？」",["mob-stalker",2]],["男「うん、知ってるよ。でも、俺たちの関係は別じゃない？」",["mob-stalker",2]],["男「照れなくていいって。俺、ルナちゃんのこと本気なんだから。」",["mob-stalker",2]],["男「……誰？」",["mob-stalker",2]],["男「……大家？ へえ。」",["mob-stalker",2]],["男「ルナちゃん。この人とはどういう関係？」",["mob-stalker",2]],["男「ふうん……。」",["mob-stalker",2]],["男「……あんたには関係ないだろ。」",["mob-stalker",2]],["男「おい！ さっきから何をごちゃごちゃ話してんだよ！」",["mob-stalker",2]],["男「……は？ 彼氏？」",["mob-stalker",2]],["男「嘘だろ？ ルナちゃん、そんなこと一言も言ってなかったじゃん！」",["mob-stalker",2]],["男「……ふざけんなよ。俺はずっとルナちゃんのこと待ってたんだぞ！」",["mob-stalker",2]],["男「……そいつのせいか？」",["mob-stalker",2]],["男「そいつがいるから、俺に会ってくれないのかよ！」",["mob-stalker",2]],["男「うるせぇ！ お前には関係ねぇんだよ！」",["mob-stalker",2]],["男「……なんだよ、今度は！」",["mob-stalker",2]],["男「だから何だよ！」",["mob-stalker",2]],["男「……っ！ な、なんだよお前！」",["mob-stalker",2]],["男「……くそっ！ 覚えてろよ！」",["mob-stalker",2]],["男「あんたには関係ないだろ。」",["mob-stalker",2]],["男「……は？」",["mob-stalker",2]],["男「……彼氏？ 嘘だろ？」",["mob-stalker",2]],["男「ルナちゃん！ どういうことだよ！？」",["mob-stalker",2]],["男「……俺は？ 俺はどうなるんだよ！」",["mob-stalker",2]],["男「……っ！ 俺の方がずっと前からルナちゃんを好きだったんだぞ！」",["mob-stalker",2]],["男「……くそっ。ふざけんなよ……。」",["mob-stalker",2]],["男「……覚えてろよ。」",["mob-stalker",2]],["男「いや、俺一人ですけど。」",["mob-stalker",2]],["男「……何カッコつけてんだよ、おっさん。」",["mob-stalker",2]],["男「……チッ。ふざけんなよ……！」",["mob-stalker",2]],["男「さっきから無視してんじゃねえよ！」",["mob-stalker",2]],["花束男「結婚するなら優しい人がいいって言ったよね？ 毎日おはようを送った！ つまり婚約だ！」",["mob-fiance",2]],["買い物王「これだけ貢いだんだ！ 俺にはルナちゃんに会う権利がある！」",["mob-gifter",2]],["勧誘男「ルナさんは僕と夢を追うと！ まずは大家さんが最上位会員に……」",["mob-salesman",2]],["黒服「迎えに来た。ルナ、お前が『いつでも戻る』と言ったんだろう」",["mob-boss",2]],["配達員（外からの声）「郵便でーす！」",["mob-postal",1]],["花束男は「俺だって、そのくらい……！」と言いかけたが、大家に気圧され、花束を抱えて逃げ出した。",["mob-fiance",2]],["買い物王は抱き枕をぎゅっと抱え、「返品だ！」と叫びながら遠ざかった。",["mob-gifter",2]],["勧誘男は申込書を背中に隠し、「またの機会に」と言い残して早足で去った。",["mob-salesman",2]]]);
function mobDialogueVoice(line){
  if(line?.speaker!=='narrator'||line.silent||line.memoryVoice||line.duelVictoryResult)return null;
  const actor=MOB_DIALOGUE_ACTORS.get(line.text);
  return actor&&actor[1]===(line.voiceChapter||1)?actor[0]:null;
}
// Shared by extraction and playback; never infer anger from punctuation or sprite emotion.
export function voiceSpeaker(line) {
  if(line.voiceChapter===3&&line.speaker==='mystery')return 'rabbit';
  const mob=mobDialogueVoice(line);if(mob)return mob;
  // The one shared post-battle scene has a spoken neutral narration.
  // Keep the visible transcript speaker as narrator; borrow the existing
  // announcer voice only for its sound, not the ending dialogue.
  if(line.speaker==='narrator'&&line.duelVictoryResult&&line.duelDefeated)return 'announcer';
  return line.speaker==='大家（心の声）'?'manager':line.speaker;
}
export function voicePerformance(line) {
  if(line.voicePerformance)return line.voicePerformance;
  if(mobDialogueVoice(line))return 'mob-dialogue';
  // The voice-review catalog stores this voiced narration under its audio actor
  // (announcer) while the game still displays it as narrator. Keep its key stable.
  if(['narrator','announcer'].includes(line.speaker)&&line.duelVictoryResult&&line.duelDefeated)return 'act2-victory-narration';
  if(line.voiceChapter===3)return actThreeVoicePerformance(line);
  if(line.innerVoice||line.speaker==='大家（心の声）')return 'inner';
  if(Number.isInteger(line.duelRound)&&!line.duelEnding){
    const speaker=voiceSpeaker(line);
    if(speaker==='manager')return line.duelAttack?'duel-manager-attack':'duel-manager';
    if(speaker==='cat')return line.duelAttack?'duel-moku-attack':'duel-moku';
    if(speaker==='hostess')return 'duel-luna';
  }
  if(line.voiceChapter===2)return actTwoVoicePerformance(line);
  if(voiceSpeaker(line)==='manager'&&/なんで俺が決める|結局、俺が決める|誰のせいだと思って/.test(line.text))return 'weary';
  if(voiceSpeaker(line)==='manager'&&/火を消せよ|誰のせいだよ|箱のせい|換気扇より先|煙だらけ/.test(line.text))return 'retort';
  if(voiceSpeaker(line)==='cat')return line.emotion==='happy'?'moku-happy':line.emotion==='surprised'?'moku-surprised':'moku';
  return 'normal';
}
export function voiceLineKey(line) {
  return JSON.stringify([voiceSpeaker(line),line.text,voicePerformance(line),Boolean(line.memoryVoice)]);
}

// Chapter-scoped delivery keeps already approved act-one recordings unchanged.
export function actTwoVoicePerformance(line){
 const {speaker,text='',emotion='neutral'}=line;
 if(speaker==='hostess'){
  if(emotion==='sad'||/悪いこと|やり直さなきゃ|怖かった|お願い。もう帰って/.test(text))return 'luna-serious';
  if(emotion==='angry')return 'luna-firm';
  if(emotion==='surprised')return 'luna-surprised';
  if(emotion==='tired')return /はぁ/.test(text)?'luna-breathless':'luna-quiet';
  if(emotion==='shy'||/二人きり|二人だけ|あたしの彼氏|俺の彼女|お礼したい|行こ、大家|モクちゃん、それ毎日/.test(text))return 'luna-flirt';
  return emotion==='happy'?'luna-happy':'luna-normal';
 }
 if(speaker==='cat'){
  if(emotion==='sad')return 'act2-moku-sad';
  if(emotion==='angry'||/ルナが嫌が|ルナが帰れ|聞こえなかった|次はこんな/.test(text))return 'act2-moku-firm';
  if(emotion==='surprised')return 'act2-moku-surprised';
  return emotion==='happy'?'act2-moku-happy':'act2-moku';
 }
 if(/うるせ|黙って|違うんだ|ちげぇ|ニヤけて|今いいところ|真っ先に寝|見張る相手|バケモノ|わああ/.test(text))return 'act2-retort';
 if(/嘘だろ|分からねぇ|募集しない|帰ってくる|ルナが戻|知らないやつ|夢.*だった|生きてる/.test(text))return 'act2-manager-serious';
 if(/帰れ|近づくな|守る|守れ|あんな目|追い回して/.test(text))return 'act2-manager-firm';
 return 'act2-manager';
}

export function actThreeVoicePerformance(line){
 if(line.collapse||/^[…\s]*[えは]？$/.test(line.text))return 'act3-shocked';
 if(/^[…\s]+$/.test(line.text))return 'act3-silence';
 if(line.aftermath&&line.emotion==='surprised'||line.emotion==='surprised'&&line.horde)return 'act3-panic';
 if(line.emotion==='surprised')return 'act3-startled';
 if(line.speaker==='rabbit'||line.speaker==='mystery')return line.emotion==='happy'?'act3-mimi-bright':line.emotion==='sad'||line.speaker==='mystery'?'act3-mimi-afraid':'act3-mimi';
 if(line.speaker==='manager')return /離れるな|動くな|止まれ|生き残らせる|危険/.test(line.text)?'act3-resolute':'act3-manager';
 if(line.emotion==='sad'||line.emotion==='tired')return 'act3-tense';
 return line.emotion==='happy'?'act3-relieved':'act3-alert';
}
