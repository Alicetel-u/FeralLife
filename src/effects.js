// キャラクター周りのエフェクト（煙・Zzz・怒りマーク・湯気・汗・酔いのハート・もやもや・ため息・ハエ・食べかす・掃除の埃・おしゃべり線）。
// すべてアニメ時刻 t から計算し、内部状態を持たない。一時停止・速度変更・セーブ復元でも破綻しない。
// 座標の単位は「スプライトの1ドット」（u）。足元 (x, y) を原点に、上がマイナス。dir は左右の向き。

const frac = v => v - Math.floor(v);
const OUTLINE = '#262a23';

// ドット絵の小さな記号。'#' が1ドット。
const GLYPHS = {
  Z: ['#####', '...#.', '..#..', '.#...', '#####'],
  heart: ['.#.#.', '#####', '#####', '.###.', '..#..'],
  vein: ['.#...#.', '##...##', '.......', '.......', '.......', '##...##', '.#...#.'],
  drop: ['..#..', '.###.', '#####', '#####', '.###.'],
  bubble: ['.##.', '#..#', '#..#', '.##.'],
  sparkle: ['..#..', '..#..', '#####', '..#..', '..#..']
};

function glyph(ctx, name, cx, cy, s, color, alpha = 1, outline = true) {
  const rows = GLYPHS[name], w = rows[0].length, h = rows.length;
  const x0 = cx - w * s / 2, y0 = cy - h * s / 2, size = Math.max(1, Math.round(s));
  ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  const paint = (dx, dy, col) => {
    ctx.fillStyle = col;
    rows.forEach((row, j) => { for (let i = 0; i < w; i++) if (row[i] === '#') ctx.fillRect(Math.round(x0 + i * s + dx), Math.round(y0 + j * s + dy), size, size); });
  };
  if (outline) for (const [dx, dy] of [[-size, 0], [size, 0], [0, -size], [0, size]]) paint(dx, dy, OUTLINE);
  paint(0, 0, color);
  ctx.restore();
}
function dot(ctx, x, y, s, color, alpha = 1) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, alpha); ctx.fillStyle = color;
  const size = Math.max(1, Math.round(s));
  ctx.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size);
  ctx.restore();
}
function inkCurve(ctx,x,y,u,points,color,alpha,width=2,dir=1){
  ctx.save();ctx.translate(x,y);ctx.scale(u*dir,u);ctx.globalAlpha=alpha;
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(...points[0]);
  for(const segment of points.slice(1)) {
    if(segment.length===4)ctx.quadraticCurveTo(...segment);
    else if(segment.length===6)ctx.bezierCurveTo(...segment);
    else ctx.lineTo(...segment);
  }
  ctx.stroke();ctx.restore();
}
function smokeInk(ctx,P,t,u,tip,native,reduced,dir){
  // The native standing Moku sprite already has smoke painted up to its tip.
  // Only feather the end of that trail; never draw a second smoke origin.
  const drift=reduced?0:Math.sin(t*1.55)*3;
  for(let i=0;i<(native?1:2);i++){
    const p=reduced?.28:frac(t*.28+i*.5);
    const [x,y]=P(tip[0]+(native?0:p*9),tip[1]-(native?0:p*16));
    const curve=[[0,0],[4,-5,9+drift,-5,6+drift,-11],[2+drift,-18,13+drift,-18,12+drift,-27]];
    const factor=native?.64:1;
    const alpha=native?.18+.11*Math.sin(p*Math.PI):.45*Math.sin(p*Math.PI);
    inkCurve(ctx,x,y,u*factor,curve,'#66788d',alpha*.75,5.3,dir);
    inkCurve(ctx,x,y,u*factor,curve,'#e0e9f3',alpha,2.45,dir);
  }
}

/**
 * 住人の周囲にエフェクトを描く。
 * o = { x, y, u, dir, t, action, pose, moving, needs, trash, seed, speaking, tip }
 *   tip … タバコの火の位置（足元からの相対ドット）。省略時は既定値。
 */
export function drawCharacterEffects(ctx, o) {
  const { x, y, u, dir = 1, t, action, pose, moving, needs = {}, trash = 0, seed = 0, speaking, reduced=false } = o;
  const P = (dx, dy) => [x + dx * u * dir, y + dy * u];   // 向きに合わせた相対座標
  const A = (dx, dy) => [x + dx * u, y + dy * u];         // 向きに関係ない相対座標
  const sleeping = action === 'sleep' && !moving;
  const head = sleeping ? (pose === 'sleep' ? (o.type === 'hostess' ? [-42, -42] : [40, -62]) : [-70, -14]) : pose === 'sit' ? [0, -78] : [0, -84];
  const angry = !sleeping && (action === 'fight' || (needs.stress ?? 0) >= 88);
  const t0 = (reduced?.63:t) + seed * 1.37;

  // アンの連絡待ちと、封筒を手にした買い物の小さな喜び。
  if (o.type === 'ann' && !sleeping && !moving) {
    if (pose === 'phone') for (let i = 0; i < 3; i++) {
      const p = frac(t0 * .65 + i / 3);
      dot(ctx, ...P(24 + i * 4, -68 - p * 5), 1.6 * u, '#d8afbd', .3 + .7 * Math.sin(p * Math.PI));
    }
    if (action === 'shop' || action === 'chat') {
      const p = frac(t0 * .35);
      glyph(ctx, 'heart', ...P(25, -82 - p * 28), .8 * u, '#dca1b4', 1 - p);
    }
  }

  // ルナの無料相談と買い物。共通の生活エフェクトに重ねる。
  if (o.type === 'hostess' && !sleeping && !moving) {
    if (action === 'counsel') for (let i = 0; i < 3; i++) {
      const s = frac(t0 * .32 + i / 3);
      glyph(ctx, 'heart', ...P(24 + Math.sin(s * 7 + i) * 5, -76 - s * 38), .7 * u, '#efabc4', Math.sin(s * Math.PI) * .85);
    }
    if (['idle', 'shop', 'counsel', 'chat'].includes(action)) for (let i = 0; i < 3; i++) {
      const s = frac(t0 * .45 + i / 3);
      glyph(ctx, 'sparkle', ...P((i % 2 ? -1 : 1) * (30 + i * 4), -38 - i * 23), .6 * u, '#efc773', Math.sin(s * Math.PI) * .8, false);
    }
  }
  // ネムの通知待ち。スマホを見る時だけ、ピンクの通知がふわりと浮く。
  if (o.type === 'sister' && pose === 'phone' && !moving && !sleeping) {
    const p = frac(t0 * .55);
    glyph(ctx, 'heart', ...P(22, -66 - p * 22), .8 * u, '#ed83b3', 1 - p);
  }
  // ペコは食事中に幸せハート。空腹時は青い汗でお腹の切実さを表す。
  if (o.type === 'peko' && !moving && !sleeping) {
    const p = frac(t0 * .6);
    if (action === 'eat') glyph(ctx, 'heart', ...P(24, -86 - p * 26), u, '#ed9bb8', 1 - p);
    else if ((needs.hunger ?? 0) > 70) glyph(ctx, 'drop', ...P(26, -82 + p * 12), .8 * u, '#87b8ee', 1 - p);
  }

  if(action==='smoke'&&!moving&&!speaking&&o.tip)smokeInk(ctx,P,t0,u,o.tip,o.bakedSmoke,reduced,dir);

  // 2. 寝息：ふわふわ昇る Z
  if (sleeping) {
    for (let i = 0; i < 2; i++) {
      const s = frac(t0 * .29 + i * .5), alpha=.88*Math.sin(s*Math.PI);
      const [zx, zy] = A(head[0] + 10 + s * 16, head[1] - 14 - s * 27);
      const z=[[-4,-3],[4,-3],[-3,4],[5,4]], scale=(.63+s*.34)*u;
      inkCurve(ctx,zx,zy,scale,z,'#281f31',alpha,4.2);
      inkCurve(ctx,zx,zy,scale,z,'#fff3cf',alpha,2.1);
    }
  }

  // Two ink strokes on one side are clearer than a pulse plus drifting debris.
  if (angry) {
    const hit=frac(t0*.57);
    if(reduced||hit<.55){
      const [xx,yy] = P(head[0]+33,head[1]-23);
      for(const mark of [[[-8,-4],[-1,-3,-2,-9]],[[3,-9],[1,-2,8,-2]],[[8,3],[1,2,3,9]],[[-3,9],[-1,3,-8,3]]]){
        inkCurve(ctx,xx,yy,u,mark,'#221722',.8,5.5);
        inkCurve(ctx,xx,yy,u,mark,'#fb6679',.92,2.6);
      }
    }
  }

  // 4. 汗：掃除中、不潔、または怒っている時
  if (!sleeping&&!angry&&!speaking&&action!=='clean'&&(needs.hygiene??100)<25) {
    const s=frac(t0*.48);
    if(s<.45)glyph(ctx,'drop',...P(31,-76+s*15),.86*u,'#a4d6ec',1-s);
  }

  // 5. 酔い：ほろ酔いハート
  if (!sleeping&&!speaking&&!angry&&action==='drink') {
    const s=frac(t0*.42);
    const [hx,hy]=P(32+s*15,-73-s*23);
    glyph(ctx,'heart',hx,hy,(.75+s*.35)*u,'#ea8ea4',.9*Math.sin(s*Math.PI));
  }

  // 6. もやもや＋ため息：ストレスが高い時
  if (!sleeping&&!angry&&!speaking&&!moving&&action==='idle'&&(needs.stress??0)>=70) {
    const p=frac(t0*.28);
    if(p<.45){
      const [sx,sy]=P(25+p*19,-61-p*7);
      inkCurve(ctx,sx,sy,u,[[0,0],[4,-4,9,-1],[16,5,20,-1]],'#e4dff0',.65*Math.sin(p/.45*Math.PI),2.3);
    }
  }

  // 7. ハエ：部屋が散らかっている時
  if (trash >= 40 && !moving) {
    for (let i = 0; i < 3; i++) {
      const a = t0 * (2.6 + i * .7) + i * 2.1;
      const [fx, fy] = A(Math.cos(a) * (24 + i * 4), -34 + Math.sin(a * 2) * 12 - i * 6);
      dot(ctx, fx, fy, 1.4 * u, '#1b1d19');
      if (frac(t0 * 14 + i * .3) < .5) dot(ctx, fx, fy - 1.2 * u, 1.2 * u, '#c9d0d4', .8);
    }
  }

  // 8. 食べかす：もぐもぐ中にこぼれて床へ落ちる
  if (action === 'eat' && !moving) {
    for (let i = 0; i < 4; i++) {
      const s = frac(t0 * .9 + i / 4);
      const [cx, cy] = P(-2 + i * 3 + Math.sin(i * 3) * 2, -62 + s * s * 62);
      dot(ctx, cx, cy, 1.4 * u, i % 2 ? '#efe2c0' : '#e2c788', 1 - s * .4);
    }
  }

  // 9. 掃除の埃：足元から舞い上がる
  if (action === 'clean' && !moving) {
    for (let i = 0; i < 2; i++) {
      const s=reduced?.22+i*.15:frac(t0*.75+i*.24);
      if(s>.52)continue;
      const [px,py]=P(20+s*39,-4-s*12-i*4);
      inkCurve(ctx,px,py,u,[[0,2],[6,-2,13,-1]],'#e8cfaf',.62*Math.sin(s/.52*Math.PI),2.4-i*.5,dir);
    }
  }

  // 10. おしゃべり線：吹き出しが出ていない会話中
  if (['chat', 'counsel'].includes(action) && !moving && !speaking && frac(t0 * 1.6) < .6) {
    for (let i = -1; i <= 1; i++) for (let k = 0; k < 3; k++) {
      const [lx, ly] = P(head[0] + 26 + k * 2.2, head[1] + 14 + i * (5 + k * 1.6));
      dot(ctx, lx, ly, 1.3 * u, '#f3ead2');
    }
  }
}

// スプライト本体に掛ける動き・色味（呼吸、千鳥足、怒りの震え、テレビの照り返し、酔いの赤み）
export function spriteMotion(action, moving, needs = {}, t = 0, pose = 'base') {
  const m = { dx: 0, sy: 1, rotate: 0, tint: null };
  if (moving) return m;
  if (action === 'sleep') { m.sy = 1 + Math.sin(t * 1.4) * .025; return m; }
  m.sy = 1 + Math.sin(t * 1.8) * .012;                                   // 呼吸
  if (action === 'clean') { m.dx = Math.sin(t * 8) * 2.3; m.sy = 1 + Math.sin(t * 11) * .035; }
  if (action === 'fight') m.dx = Math.sin(t * 45) * .7;                  // 怒りで震える
  if ((needs.alcohol ?? 0) >= 70 || action === 'drink') {
    if ((needs.alcohol ?? 0) >= 70 && pose !== 'sit') m.rotate = Math.sin(t * 1.2) * .045; // 千鳥足
    m.tint = 'rgba(232,96,96,.10)';
  }
  if (action === 'tv') m.tint = Math.sin(t * 3) > 0 ? 'rgba(120,196,196,.18)' : 'rgba(150,160,220,.15)';
  return m;
}
