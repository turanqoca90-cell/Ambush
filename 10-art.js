// ---- art ----
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function sprite(rows,colors){const c=mk(rows[0].length,rows.length),g=c.getContext('2d');rows.forEach((row,y)=>[...row].forEach((ch,x)=>{if(colors[ch]){g.fillStyle=colors[ch];g.fillRect(x,y,1,1)}}));return c}
const palNow=()=>MAPS[Math.max(0,CURMAP)].pal;
const rand=seed=>()=>(seed=seed*16807%2147483647)/2147483647;
function buildGround(){const P=palNow(),c=mk(MAP_W/4,MAP_H/4),g=c.getContext('2d'),r=rand(7);
  for(let y=0;y<c.height;y+=8)for(let x=0;x<c.width;x+=8){g.fillStyle=(x+y)%16?P.g1:P.g2;g.fillRect(x,y,8,8)}
  for(let i=0;i<MAP_W*MAP_H/2200;i++){g.fillStyle=r()<.9?P.sp[0]:r()<.5?P.sp[1]:P.sp[2];g.fillRect(r()*c.width|0,r()*c.height|0,1,2)}
  for(const m of MUD){const x=m.x/4,y=m.y/4,w=m.w/4,h=m.h/4;g.fillStyle=P.mud[0];g.fillRect(x+1,y,w-2,h);g.fillRect(x,y+1,w,h-2);g.fillStyle=P.mud[1];for(let i=0;i<w*h/10;i++)g.fillRect(x+r()*(w-2)|0,y+r()*(h-2)|0,2,1);g.fillStyle=P.mud[2];for(let i=0;i<w*h/30;i++)g.fillRect(x+r()*(w-2)|0,y+r()*(h-2)|0,1,1)}
  for(const w of WALLS)if(w.ty===3){const x=w.x/4,y=w.y/4,ww=w.w/4,h=w.h/4;g.fillStyle=P.wa[0];g.fillRect(x-2,y-2,ww+4,h+4);g.fillStyle=P.wa[1];g.fillRect(x,y,ww,h);g.fillStyle=P.wa[2];for(let i=0;i<ww*h/18;i++)g.fillRect(x+r()*(ww-4)|0,y+r()*(h-1)|0,4,1)}
  return c}
function buildWalls(list){const P=palNow(),c=mk(MAP_W/4,MAP_H/4),g=c.getContext('2d');
  for(const w of list){if(w.ty)continue;const x=w.x/4,y=w.y/4,ww=w.w/4,h=w.h/4;g.fillStyle=P.wo;g.fillRect(x,y,ww,h);g.fillStyle=P.wf;g.fillRect(x+1,y+1,ww-2,h-5);g.fillStyle=P.ws;g.fillRect(x+1,y+h-4,ww-2,3);g.fillStyle=P.wb;
    for(let by=y+2;by<y+h-7;by+=6)for(let bx=x+2+(by%12?4:0);bx<x+ww-5;bx+=9)g.fillRect(bx,by,5,1)}
  return c}
let fuseIds=new Set();
function drawProps(g,list,now){for(const w of list){
  if(w.ty===3){g.fillStyle='rgba(255,255,255,.28)';for(let i=0;i<7;i++){const px=w.x+10+((now/45+i*71)%(w.w-40)),py=w.y+14+Math.abs((i*43+Math.sin(now/700+i)*6)%(w.h-28));g.fillRect(px,py,22,3)}}
  else if(w.ty===1){g.fillStyle='#120d20';g.fillRect(w.x-2,w.y-2,w.w+4,w.h+4);g.fillStyle='#c48a4c';g.fillRect(w.x,w.y,w.w,w.h);g.fillStyle='#8f5f2d';g.fillRect(w.x,w.y+w.h-5,w.w,5);g.strokeStyle='#8f5f2d';g.lineWidth=3;g.beginPath();g.moveTo(w.x+6,w.y+6);g.lineTo(w.x+w.w-6,w.y+w.h-8);g.moveTo(w.x+w.w-6,w.y+6);g.lineTo(w.x+6,w.y+w.h-8);g.stroke()}
  else if(w.ty===2){const cx=w.x+w.w/2,cy=w.y+w.h/2,r=w.w/2,lit=fuseIds.has(w.id)&&Math.floor(now/90)%2===0;g.fillStyle='#120d20';g.beginPath();g.arc(cx,cy,r+2,0,7);g.fill();g.fillStyle=lit?'#fff3c4':'#d2402f';g.beginPath();g.arc(cx,cy,r,0,7);g.fill();g.strokeStyle=lit?'#ffcf4a':'#7d1d16';g.lineWidth=3;g.beginPath();g.arc(cx,cy,r*.62,0,7);g.stroke();g.fillStyle='#ffd447';g.fillRect(cx-3,cy-9,6,5);g.fillRect(cx-5,cy+4,10,3)}}}
function buildBushes(){const P=palNow(),c=mk(MAP_W/4,MAP_H/4),g=c.getContext('2d'),r=rand(99);
  for(const b of BUSHES){const x=b.x/4,y=b.y/4,w=b.w/4,h=b.h/4;g.fillStyle=P.bu;g.fillRect(x,y,w,h);
    for(let i=0;i<w*h/12;i++){g.fillStyle=P.bs[r()*3|0];g.fillRect(x+r()*(w-3)|0,y+r()*(h-3)|0,3,2)}}
  return c}
let ground=buildGround(),bushes=buildBushes(),wallBase=buildWalls(WALLS),wallLayer=wallBase,wallLen=WALLS.length;mapHook=()=>{ground=buildGround();bushes=buildBushes();wallBase=buildWalls(WALLS);wallLayer=wallBase;wallLen=WALLS.length};
let shownMap=-1;const mapBanner=document.createElement('div');mapBanner.style.cssText='position:fixed;top:12%;left:50%;transform:translateX(-50%);padding:6px 18px;background:rgba(20,20,40,.78);color:#fff;font:700 18px system-ui,sans-serif;border-radius:20px;pointer-events:none;opacity:0;transition:opacity .4s;z-index:20;letter-spacing:1px';document.body.appendChild(mapBanner);
function showMapName(i){mapBanner.textContent='MAP: '+MAPS[i].name.toUpperCase();mapBanner.style.opacity=1;clearTimeout(showMapName.t);showMapName.t=setTimeout(()=>{mapBanner.style.opacity=0},2800)}
function refreshWalls(){if(LIVE.length!==wallLen){wallLen=LIVE.length;wallLayer=LIVE.length===WALLS.length?wallBase:buildWalls(LIVE)}}
// Brute body, drawn at (0,0) facing +x (used in the game and in the Characters panel)
// ---- THOR hammer (Mjolnir, God of War style): dark steel head, glowing blue runes, leather-wrapped haft, wrist-strap pommel. Drawn pointing along +x from the grip h.
function oct(g,x0,y0,x1,y1,c){g.beginPath();g.moveTo(x0+c,y0);g.lineTo(x1-c,y0);g.lineTo(x1,y0+c);g.lineTo(x1,y1-c);g.lineTo(x1-c,y1);g.lineTo(x0+c,y1);g.lineTo(x0,y1-c);g.lineTo(x0,y0+c);g.closePath()}
function hammerArt(g,h,f,glow){
  glow=glow===undefined?.55:glow;const gl=Math.min(1,glow*(.78+.22*Math.sin(performance.now()/260))+.1);
  g.save();g.translate(h.x,h.y);g.rotate(f);g.scale(.82,.82);g.lineCap='round';g.lineJoin='round';
  g.strokeStyle='#120d20';g.lineWidth=8;g.beginPath();g.moveTo(-15,0);g.lineTo(34,0);g.stroke(); // haft
  g.strokeStyle='#5e3b1c';g.lineWidth=5;g.beginPath();g.moveTo(-14,0);g.lineTo(33,0);g.stroke();
  g.strokeStyle='#b08650';g.lineWidth=1.5;for(let x=-11;x<27;x+=4.5){g.beginPath();g.moveTo(x,-2.3);g.lineTo(x+2.6,2.3);g.stroke()} // leather wrap
  g.strokeStyle='#120d20';g.lineWidth=4.2;g.beginPath();g.arc(-18,0,4.6,0,7);g.stroke();g.strokeStyle='#c5cadb';g.lineWidth=1.6;g.beginPath();g.arc(-18,0,4.6,0,7);g.stroke(); // strap ring
  for(const x of[-7,10]){g.fillStyle='#120d20';g.fillRect(x-2,-5,6,10);g.fillStyle='#6f7898';g.fillRect(x-.8,-3.8,3.6,7.6);g.fillStyle=`rgba(120,190,255,${.4+.5*gl})`;g.fillRect(x+.2,-1,1.6,2)} // rune collars
  g.fillStyle='#120d20';g.fillRect(29,-8,7,16);g.fillStyle='#4c5578';g.fillRect(30,-6.6,5,13.2); // socket where the haft enters the head
  oct(g,33,-23,61,23,3);g.fillStyle='#120d20';g.fill(); // head: a wide rectangular block, long across the haft
  oct(g,34.5,-21.5,59.5,21.5,2.5);g.fillStyle='#454d6c';g.fill();
  oct(g,37,-19,57,19,2);g.fillStyle='#7d86a8';g.fill();
  g.fillStyle='#c3cae0';g.fillRect(38.5,-18,17,2.6);g.fillStyle='#e9eefc';g.fillRect(39.5,-17.7,8,1.2); // highlight
  g.fillStyle='#4f5878';g.fillRect(38.5,15.4,17,2.6);
  for(const y of[-21.5,14.5]){oct(g,34.5,y,59.5,y+7,1.5);g.fillStyle='#2b304c';g.fill();g.strokeStyle='#1a1d33';g.lineWidth=1;for(let x=38;x<=56;x+=4.5){g.beginPath();g.moveTo(x,y+.8);g.lineTo(x,y+6.2);g.stroke()}} // ridged striking faces at both ends
  oct(g,39.5,-12.5,54.5,12.5,1.5);g.strokeStyle=`rgba(80,160,255,${.35+.55*gl})`;g.lineWidth=1.4;g.stroke(); // blue inlay
  const rune=(y,k)=>{g.save();g.translate(47,y);g.beginPath();if(k===0){g.moveTo(0,-3.5);g.lineTo(0,3.5);g.moveTo(0,-1.5);g.lineTo(3,-3.5);g.moveTo(0,1);g.lineTo(3,-1)}else if(k===1){g.moveTo(-2.5,-3.5);g.lineTo(2.5,0);g.lineTo(-2.5,3.5);g.moveTo(2.5,-3.5);g.lineTo(2.5,3.5)}else{g.moveTo(0,3.5);g.lineTo(0,-3.5);g.moveTo(-3,-1.5);g.lineTo(0,-3.5);g.lineTo(3,-1.5);g.moveTo(0,.5);g.lineTo(3,2.5)}g.stroke();g.restore()};
  g.strokeStyle=`rgba(50,130,255,${.30*gl})`;g.lineWidth=4.5;rune(-8.5,0);rune(0,1);rune(8.5,2);
  g.strokeStyle=`rgba(175,228,255,${.55+.45*gl})`;g.lineWidth=1.4;rune(-8.5,0);rune(0,1);rune(8.5,2);
  g.strokeStyle=`rgba(150,215,255,${.25+.5*gl})`;g.lineWidth=1.1;g.beginPath();g.moveTo(52,-18);g.lineTo(49.5,-15);g.lineTo(52,-13);g.stroke(); // lightning crack
  g.restore()}
function zig(x1,y1,x2,y2,n,j){ctx.beginPath();ctx.moveTo(x1,y1);for(let i=1;i<n;i++){const t=i/n;ctx.lineTo(x1+(x2-x1)*t+(Math.random()-.5)*j,y1+(y2-y1)*t+(Math.random()-.5)*j)}ctx.lineTo(x2,y2);ctx.stroke()}
// hammer swing pose: wind back (slow), sweep across the arc (fast), follow through, settle. p = 0..1 over the swing; the blow lands at p=.82 (server windup 280 of 340 ms)
function thorTheta(a,H,p,f){const back=a-H-.35,fwd=a+H+.1;
  if(p<.5){const q=1-Math.pow(1-p/.5,2);return a+(back-a)*q}
  if(p<.82){const q=Math.pow((p-.5)/.32,1.6);return back+(fwd-back)*q}
  const q=(p-.82)/.18,k=q*q*(3-2*q),dd=Math.atan2(Math.sin(f-fwd),Math.cos(f-fwd));return fwd+dd*k}
function thorHold(e,now,f,hands){ // draws the hammer in Thor's hands: idle hold, overhead while charging the ultimate, or the swing
  const L=e.lunge,hd=heroOf(e),sp=hd.swingMs||340,p=L&&L.sw?(now-L.born)/sp:-1,sw=p>=0&&p<1,chg=e.chgUntil>now,spn=e.spinAt>now;
  if(!sw&&!chg&&!spn){hammerArt(ctx,hands[1],f,.55);return}
  let th,d=22,sc=1,gl=1;
  if(spn){ // THOR spin: the hammer circles him (plain white swoosh, no lightning), faster as the 1 s runs out
    const ph=1-(e.spinAt-now)/THOR.spin;th=f+now/(75-35*ph);d=36;sc=1.25;gl=.6;ctx.lineCap='round';
    for(const[w,col]of[[16,'rgba(255,255,255,.16)'],[7,'rgba(225,228,236,.4)'],[3,'rgba(255,255,255,.85)']]){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.arc(e.x,e.y,d+6,th-2.1,th-.15);ctx.stroke()}ctx.lineCap='butt'}
  else if(sw){th=thorTheta(L.a,hd.halfArc,p,f);d=p<.5?14+8*p/.5:22;sc=1+.3*Math.sin(Math.PI*Math.min(1,p/.85));gl=.55}
  else{th=f-.9+Math.sin(now/80)*.05;d=16;sc=1.38}
  const ux=Math.cos(th),uy=Math.sin(th),gx=e.x+ux*d,gy=e.y+uy*d;
  ctx.save();ctx.translate(gx,gy);ctx.scale(sc,sc);hammerArt(ctx,{x:0,y:0},th,gl);ctx.restore();
  hands[1]={x:gx+ux*4,y:gy+uy*4};hands[0]={x:gx-ux*8,y:gy-uy*8}}
function thorSwingFx(f,now,p){const o=f.o;if(!o||p<.5)return;if(o.team!==me.team&&!seenByMe(o,now))return;
  const hd=heroOf(o),H=hd.halfArc,a=f.a,head=p<.82?thorTheta(a,H,p,o.f):a+H+.1,al=p<.82?1:1-(p-.82)/.18,R=78,t0=Math.max(a-H-.35,head-1.7);
  ctx.lineCap='round'; // plain air swoosh: no lightning on the basic attack
  for(const[w,col]of[[18,`rgba(255,255,255,${.18*al})`],[8,`rgba(225,228,236,${.45*al})`],[3,`rgba(255,255,255,${.85*al})`]]){ctx.strokeStyle=col;ctx.lineWidth=w*(.5+.5*al);ctx.beginPath();ctx.arc(o.x,o.y,R,t0,head);ctx.stroke()}
  if(p>=.78){const q=Math.min(1,(p-.78)/.22);wedge(o.x,o.y,a,hd.range+14,`rgba(255,255,255,${.2*(1-q)})`)}
  ctx.lineCap='butt'}
const trails=new Map();
function thorFlight(p,now){ // the flying hammer (kind 4 thrown, kind 5 recalled): glow, spin, crackle; its trail is stored and drawn by drawThorTrails
  let tr=trails.get(p.id);if(!tr){tr={pts:[],k:p.kind};trails.set(p.id,tr)}tr.k=p.kind;const l=tr.pts[tr.pts.length-1];if(!l||Math.hypot(l.x-p.x,l.y-p.y)>1.5)tr.pts.push({x:p.x,y:p.y,t:now});if(tr.pts.length>48)tr.pts.shift();
  const pu=.8+.2*Math.sin(now/40);
  ctx.fillStyle=`rgba(70,140,255,${.2*pu})`;ctx.beginPath();ctx.arc(p.x,p.y,38,0,7);ctx.fill();ctx.fillStyle=`rgba(175,225,255,${.26*pu})`;ctx.beginPath();ctx.arc(p.x,p.y,22,0,7);ctx.fill();
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(now/50*(p.kind===5?-1:1));hammerArt(ctx,{x:-22,y:0},0,1);ctx.restore();
  ctx.lineCap='round';for(let i=0;i<3;i++){const an=Math.random()*6.283,r2=28+Math.random()*18;ctx.strokeStyle=`rgba(205,236,255,${.5+Math.random()*.5})`;ctx.lineWidth=1.8;zig(p.x+Math.cos(an)*14,p.y+Math.sin(an)*14,p.x+Math.cos(an)*r2,p.y+Math.sin(an)*r2,4,9)}ctx.lineCap='butt'}
function drawThorTrails(now){const LIFE=320;ctx.lineCap='round';ctx.lineJoin='round';
  for(const[id,tr]of trails){tr.pts=tr.pts.filter(q=>now-q.t<LIFE);const P=tr.pts;if(!P.length){trails.delete(id);continue}if(P.length<2)continue;
    for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],al=1-(now-b.t)/LIFE,w=(.35+.65*i/P.length)*al;
      ctx.strokeStyle=`rgba(40,110,255,${.28*al})`;ctx.lineWidth=26*w;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      ctx.strokeStyle=`rgba(120,195,255,${.7*al})`;ctx.lineWidth=12*w;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      ctx.strokeStyle=`rgba(255,255,255,${.95*al})`;ctx.lineWidth=4.5*w;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      if(i%3===0){const an=Math.random()*6.283,r=14+Math.random()*22;ctx.strokeStyle=`rgba(190,230,255,${.8*al})`;ctx.lineWidth=1.6;zig(b.x,b.y,b.x+Math.cos(an)*r,b.y+Math.sin(an)*r,3,7)}}}
  ctx.lineCap='butt';ctx.lineJoin='miter'}
// lightning bolt from the sky: jagged blue path with white core. f.big = Thor himself (huge, with a ground shockwave over the whole circle)
function boltFx(f,p){const big=f.big,H=big?760:480,n=11,al=Math.max(0,1-p);
  if(!f.pts){f.pts=[[f.x,f.y-H]];for(let i=1;i<n;i++)f.pts.push([f.x+(Math.random()-.5)*(big?70:46)*(1-i/n),f.y-H+i*H/n]);f.pts.push([f.x,f.y]);f.br=[];for(let k=0;k<(big?5:3);k++){const i=2+Math.random()*(n-4)|0,sd=Math.random()<.5?-1:1;f.br.push([f.pts[i],[f.pts[i][0]+sd*(50+Math.random()*80),f.pts[i][1]+40+Math.random()*90]])}}
  ctx.lineCap='round';ctx.lineJoin='round';const fl=p<.12?1:.85+.15*Math.random();
  for(const[w,col]of[[big?30:20,`rgba(40,110,255,${.3*al*fl})`],[big?14:9,`rgba(110,180,255,${.85*al*fl})`],[big?5:3,`rgba(255,255,255,${al*fl})`]]){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();f.pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();
    if(w<12)for(const b of f.br){ctx.lineWidth=w*.5;ctx.beginPath();ctx.moveTo(b[0][0],b[0][1]);ctx.lineTo(b[1][0],b[1][1]);ctx.stroke()}}
  ctx.lineCap='butt';ctx.lineJoin='miter';
  ctx.fillStyle=`rgba(20,30,70,${.35*al})`;ctx.beginPath();ctx.arc(f.x,f.y,(big?34:22),0,7);ctx.fill(); // scorch
  ctx.fillStyle=`rgba(170,220,255,${.7*al})`;ctx.beginPath();ctx.arc(f.x,f.y,(big?60:34)*(.4+p),0,7);ctx.fill();
  ctx.strokeStyle=`rgba(190,230,255,${.9*al})`;ctx.lineWidth=5*al+1;ctx.beginPath();ctx.arc(f.x,f.y,(big?90:55)*(.3+p*1.3),0,7);ctx.stroke();
  if(big&&f.r){const q=Math.min(1,p*2.2);ctx.fillStyle=`rgba(190,230,255,${.34*Math.max(0,1-p*1.4)})`;ctx.beginPath();ctx.arc(f.x,f.y,f.r*q,0,7);ctx.fill();ctx.strokeStyle=`rgba(200,236,255,${Math.max(0,1-q)*.95})`;ctx.lineWidth=9*(1-q)+2;ctx.beginPath();ctx.arc(f.x,f.y,f.r*q,0,7);ctx.stroke()}}
// the ultimate charge: a circle on Thor (radius = strike radius) that fills and lightens from deep blue to pale blue-white, crackling, until the lightning lands
function ultChargeFx(f,now,p){const o=f.o,cx=o?o.x:f.x,cy=o?o.y:f.y;if(o&&o.hp<=0)return;if(o&&o.team!==me.team&&!seenByMe(o,now))return;
  const R=f.r,e=p*p*(3-2*p),rr=35+175*e|0,gg=85+150*e|0,bb=210+45*e|0,col=(a)=>`rgba(${rr},${gg},${bb},${a})`;
  ctx.fillStyle=col(.1+.2*e);ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.fill();
  const ri=R*(.12+.88*(1-Math.pow(1-p,2.2)));ctx.fillStyle=col(.14+.3*e);ctx.beginPath();ctx.arc(cx,cy,ri,0,7);ctx.fill();
  ctx.strokeStyle=col(.5+.45*e);ctx.lineWidth=5+3*e;ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.stroke();
  ctx.strokeStyle=col(.35+.5*e);ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy,ri,0,7);ctx.stroke();
  ctx.lineCap='round';ctx.strokeStyle=col(.55+.4*e);ctx.lineWidth=3;const rot=now/650*(1+2.5*p);for(let i=0;i<30;i++){const an=i/30*6.2832+rot,r1=R-(i%2?4:12),r2=R+(i%2?8:2);ctx.beginPath();ctx.moveTo(cx+Math.cos(an)*r1,cy+Math.sin(an)*r1);ctx.lineTo(cx+Math.cos(an)*r2,cy+Math.sin(an)*r2);ctx.stroke()}
  ctx.strokeStyle=`rgba(200,236,255,${.5+.5*p})`;ctx.lineWidth=2;const nz=2+Math.round(7*p);for(let i=0;i<nz;i++){const an=Math.random()*6.283,r1=20,r2=40+Math.random()*(40+130*p);zig(cx+Math.cos(an)*r1,cy+Math.sin(an)*r1,cx+Math.cos(an)*r2,cy+Math.sin(an)*r2,4,14)}
  if(p>.88){const q=(p-.88)/.12;ctx.strokeStyle=`rgba(255,255,255,${q})`;ctx.lineWidth=6;ctx.beginPath();ctx.arc(cx,cy,R*(1-.08*q),0,7);ctx.stroke()}
  ctx.lineCap='butt'}
function thunderFx(f,p){const al=1-p;ctx.lineCap='round';ctx.strokeStyle=`rgba(190,230,255,${al})`;ctx.lineWidth=2.5;if(!f.an){f.an=[];for(let i=0;i<7;i++)f.an.push(f.a+(Math.random()-.5)*3.2)}
  for(const an of f.an){const r=26+60*p;ctx.strokeStyle=`rgba(120,190,255,${.5*al})`;ctx.lineWidth=6;zig(f.x,f.y,f.x+Math.cos(an)*r,f.y+Math.sin(an)*r,3,10);ctx.strokeStyle=`rgba(235,248,255,${al})`;ctx.lineWidth=2;zig(f.x,f.y,f.x+Math.cos(an)*r,f.y+Math.sin(an)*r,3,10)}
  ctx.strokeStyle=`rgba(150,210,255,${al})`;ctx.lineWidth=6*al+1;ctx.beginPath();ctx.arc(f.x,f.y,14+62*p,0,7);ctx.stroke();ctx.fillStyle=`rgba(215,240,255,${.7*al})`;ctx.beginPath();ctx.arc(f.x,f.y,24*(1-p*.5),0,7);ctx.fill();ctx.lineCap='butt'}
function zapFx(f,p){const al=1-p;ctx.lineCap='round';if(!f.an){f.an=[];for(let i=0;i<5;i++)f.an.push(Math.random()*6.283)}
  for(const an of f.an){const r=14+34*p;ctx.strokeStyle=`rgba(210,238,255,${al})`;ctx.lineWidth=2;zig(f.x,f.y,f.x+Math.cos(an)*r,f.y+Math.sin(an)*r,3,8)}
  ctx.fillStyle=`rgba(160,215,255,${.6*al})`;ctx.beginPath();ctx.arc(f.x,f.y,18*(1-p*.4),0,7);ctx.fill();ctx.lineCap='butt'}
function thorBody(g){g.fillStyle='#120d20';g.beginPath();g.moveTo(-8,-19);g.lineTo(-31,-12);g.lineTo(-31,12);g.lineTo(-8,19);g.closePath();g.fill();g.fillStyle='#d8353f';g.beginPath();g.moveTo(-8,-16);g.lineTo(-28,-10);g.lineTo(-28,10);g.lineTo(-8,16);g.closePath();g.fill();
  g.fillStyle='#120d20';g.beginPath();g.arc(0,0,18,0,7);g.fill();g.fillStyle='#3b6fc8';g.beginPath();g.arc(0,0,15.5,0,7);g.fill();g.fillStyle='#c9ccd8';g.fillRect(-7,-14,5,28);
  g.fillStyle='#120d20';g.beginPath();g.arc(3,0,10.5,0,7);g.fill();g.fillStyle='#f2c199';g.beginPath();g.arc(3,0,8.5,0,7);g.fill();g.fillStyle='#f5d04a';g.beginPath();g.moveTo(3,0);g.arc(3,0,8.5,Math.PI*.55,Math.PI*1.45);g.closePath();g.fill();g.fillStyle='#120d20';g.fillRect(8,-5,2.5,3);g.fillRect(8,2,2.5,3)}
function thorPortrait(g){g.save();g.beginPath();g.arc(17,18,13,0,7);g.clip();g.fillStyle='#3b6fc8';g.fillRect(0,0,34,34);g.fillStyle='#f5d04a';g.fillRect(0,2,34,9);g.fillStyle='#f2c199';g.fillRect(8,12,18,10);g.fillStyle='#120d20';g.fillRect(11,15,4,3);g.fillRect(20,15,4,3);g.fillStyle='#d8353f';g.fillRect(0,26,34,5);g.restore();g.strokeStyle='#120d20';g.lineWidth=2;g.beginPath();g.arc(17,18,13,0,7);g.stroke()}
function iconHammer(h,br,col,rot){ctx.save();ctx.translate(h.x,h.y);ctx.rotate(rot);ctx.fillStyle=col;ctx.fillRect(-br*.05,-br*.1,br*.1,br*.6);const x0=-br*.34,y0=-br*.5,x1=br*.34,y1=-br*.12,c=br*.07;ctx.beginPath();ctx.moveTo(x0+c,y0);ctx.lineTo(x1-c,y0);ctx.lineTo(x1,y0+c);ctx.lineTo(x1,y1-c);ctx.lineTo(x1-c,y1);ctx.lineTo(x0+c,y1);ctx.lineTo(x0,y1-c);ctx.lineTo(x0,y0+c);ctx.closePath();ctx.fill();ctx.fillRect(-br*.09,br*.46,br*.18,br*.07);ctx.restore()}
function iconRecall(h,br,col){iconHammer(h,br*.8,col,-.5);ctx.strokeStyle=col;ctx.lineWidth=3;ctx.beginPath();ctx.arc(h.x,h.y,br*.55,.5,Math.PI*1.6);ctx.stroke();ctx.beginPath();ctx.moveTo(h.x+br*.5,h.y+br*.3);ctx.lineTo(h.x+br*.62,h.y+br*.05);ctx.lineTo(h.x+br*.3,h.y+br*.12);ctx.fillStyle=col;ctx.fill()}
function bruteBody(g){
  for(const sd of[-1,1]){g.fillStyle='#120d20';g.beginPath();g.arc(-1,sd*15,8.5,0,7);g.fill();g.fillStyle='#6b6f8a';g.beginPath();g.arc(-1,sd*15,6.5,0,7);g.fill();
    g.fillStyle='#d9dcec';g.beginPath();g.moveTo(-4,sd*20);g.lineTo(2,sd*20);g.lineTo(-1,sd*25);g.closePath();g.fill()} // spiked shoulder pads
  g.fillStyle='#120d20';g.beginPath();g.arc(0,0,19,0,7);g.fill();g.fillStyle='#c8672c';g.beginPath();g.arc(0,0,16.5,0,7);g.fill();
  g.fillStyle='rgba(0,0,0,.18)';g.beginPath();g.arc(0,0,16.5,Math.PI*.15,Math.PI*.85);g.arc(0,0,11,Math.PI*.85,Math.PI*.15,true);g.fill();
  g.fillStyle='#120d20';g.beginPath();g.arc(4,0,11,0,7);g.fill();g.fillStyle='#9aa0b8';g.beginPath();g.arc(4,0,9,0,7);g.fill();   // helmet
  g.fillStyle='#e0463f';g.fillRect(-4,-2.5,12,5);                                                                              // crest
  g.fillStyle='#120d20';g.fillRect(8.5,-6,4,12);g.fillStyle='#ffd447';g.fillRect(9.5,-4.5,2,2.2);g.fillRect(9.5,2.3,2,2.2)}      // visor + eyes
// Nurse body, drawn at (0,0) facing +x
function supportBody(g){
  g.fillStyle='#120d20';g.beginPath();g.arc(0,0,19,0,7);g.fill();g.fillStyle='#f2e6ee';g.beginPath();g.arc(0,0,16.5,0,7);g.fill();
  g.fillStyle='rgba(0,0,0,.14)';g.beginPath();g.arc(0,0,16.5,Math.PI*.15,Math.PI*.85);g.arc(0,0,11,Math.PI*.85,Math.PI*.15,true);g.fill();
  g.fillStyle='#d9558f';g.fillRect(-12,-3,10,6);g.fillRect(-9,-6,4,12);                                                              // cross on the back
  g.fillStyle='#120d20';g.beginPath();g.arc(3,0,11.5,0,7);g.fill();g.fillStyle='#ff9ac8';g.beginPath();g.arc(3,0,9.5,0,7);g.fill();   // pink hood
  g.fillStyle='#fff';g.fillRect(-2,-1.5,8,3);g.fillRect(1,-4.5,2.6,9);                                                               // plus on the hood
  g.fillStyle='#120d20';g.fillRect(7,-6.5,5,13);g.fillStyle='#f2c199';g.fillRect(8,-5.2,3,10.4);g.fillStyle='#120d20';g.fillRect(8.4,-3.6,2,2.2);g.fillRect(8.4,1.4,2,2.2)}
function staff(g,h,f){const c=Math.cos(f),s=Math.sin(f);g.save();g.lineCap='round';g.strokeStyle='#120d20';g.lineWidth=5.5;g.beginPath();g.moveTo(h.x-c*14,h.y-s*14);g.lineTo(h.x+c*22,h.y+s*22);g.stroke();g.strokeStyle='#e8d7a8';g.lineWidth=3;g.stroke();
  g.fillStyle='#120d20';g.beginPath();g.arc(h.x+c*26,h.y+s*26,7.5,0,7);g.fill();g.fillStyle='#8dffb0';g.beginPath();g.arc(h.x+c*26,h.y+s*26,5.5,0,7);g.fill();g.fillStyle='#fff';g.fillRect(h.x+c*26-1,h.y+s*26-3,2,6);g.fillRect(h.x+c*26-3,h.y+s*26-1,6,2);g.restore()}
function supportPortrait(g){g.save();g.beginPath();g.arc(17,18,13,0,7);g.clip();g.fillStyle='#ff9ac8';g.fillRect(0,0,34,34);g.fillStyle='#f2c199';g.fillRect(8,14,18,9);g.fillStyle='#120d20';g.fillRect(11,16,4,4);g.fillRect(20,16,4,4);g.fillStyle='#fff';g.fillRect(14,4,6,3);g.fillRect(15.5,2.5,3,6);g.fillStyle='#f2e6ee';g.fillRect(0,26,34,4);g.restore();g.strokeStyle='#120d20';g.lineWidth=2;g.beginPath();g.arc(17,18,13,0,7);g.stroke()}
// Trapper body, drawn at (0,0) facing +x
function trapperBody(g){
  g.fillStyle='#120d20';g.beginPath();g.arc(0,0,19,0,7);g.fill();g.fillStyle='#6b8f3e';g.beginPath();g.arc(0,0,16.5,0,7);g.fill();
  g.fillStyle='rgba(0,0,0,.18)';g.beginPath();g.arc(0,0,16.5,Math.PI*.15,Math.PI*.85);g.arc(0,0,11,Math.PI*.85,Math.PI*.15,true);g.fill();
  g.save();g.rotate(.7);g.fillStyle='#120d20';g.fillRect(-4,-17,7,34);g.fillStyle='#a0703a';g.fillRect(-3,-16,5,32);g.fillStyle='#e8c46a';for(const k of[-9,-2,5])g.fillRect(-3,k,5,3);g.restore(); // bandolier
  g.fillStyle='#120d20';g.beginPath();g.arc(3,0,11.5,0,7);g.fill();g.fillStyle='#4e6b2c';g.beginPath();g.arc(3,0,9.5,0,7);g.fill();   // hood
  g.fillStyle='#a0703a';g.fillRect(-6,-2,8,4);                                                                                         // feather / tail
  g.fillStyle='#120d20';g.fillRect(7,-6.5,5,13);g.fillStyle='#f2c199';g.fillRect(8,-5.2,3,10.4);g.fillStyle='#120d20';g.fillRect(8.4,-3.6,2,2.2);g.fillRect(8.4,1.4,2,2.2)} // face
function spear(g,h,f){const c=Math.cos(f),s=Math.sin(f);g.save();g.lineCap='round';g.strokeStyle='#120d20';g.lineWidth=5.5;g.beginPath();g.moveTo(h.x-c*16,h.y-s*16);g.lineTo(h.x+c*24,h.y+s*24);g.stroke();
  g.strokeStyle='#a0703a';g.lineWidth=3;g.stroke();g.translate(h.x+c*24,h.y+s*24);g.rotate(f);g.fillStyle='#120d20';g.beginPath();g.moveTo(12,0);g.lineTo(-1,-6.5);g.lineTo(-1,6.5);g.closePath();g.fill();
  g.fillStyle='#dfe4f2';g.beginPath();g.moveTo(9,0);g.lineTo(1,-3.6);g.lineTo(1,3.6);g.closePath();g.fill();g.restore()}
function trapShape(g,x,y,r,col){g.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8,rr=i%2?r*.7:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}g.closePath();g.fillStyle=col;g.fill();g.lineWidth=2;g.strokeStyle='#120d20';g.stroke();
  g.fillStyle='#3a3350';g.beginPath();g.arc(x,y,r*.45,0,7);g.fill();g.fillStyle='#e8c46a';g.beginPath();g.arc(x,y,r*.2,0,7);g.fill()}
// standalone hero picture for menus: id, centre x,y, scale (1 = in game), facing angle f, time t (ms)
function heroArt(g,id,x,y,sc,f,t){g.save();g.translate(x,y);g.scale(sc,sc);const c=Math.cos(f),sn=Math.sin(f),sw=Math.sin(t/130)*5;
  g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(2,4,21,18,0,0,7);g.fill();
  g.strokeStyle='#4cc9ff';g.lineWidth=4;g.beginPath();g.arc(0,0,23,0,7);g.stroke();
  const hands=[-1,1].map(sd=>{const a=f+sd*1.15;return{x:Math.cos(a)*19+c*sd*sw,y:Math.sin(a)*19+sn*sd*sw}});
  const orb=(h,col,k)=>{g.fillStyle='#120d20';g.beginPath();g.arc(h.x,h.y,8*k,0,7);g.fill();g.fillStyle=col;g.beginPath();g.arc(h.x,h.y,5.5*k,0,7);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.fillRect(h.x-3,h.y-3,2,2)};
  if(id==='brute'){hands.forEach(h=>orb(h,'#8a90ab',1.3));g.save();g.rotate(f);bruteBody(g);g.restore()}
  else if(id==='support'){staff(g,hands[1],f);hands.forEach(h=>orb(h,'#f2e6ee',1));g.save();g.rotate(f);supportBody(g);g.restore()}
  else if(id==='thor'){hammerArt(g,hands[1],f);hands.forEach(h=>orb(h,'#f2c199',1));g.save();g.rotate(f);thorBody(g);g.restore()}
  else if(id==='trapper'){spear(g,hands[1],f);hands.forEach(h=>orb(h,'#c9a15a',1));g.save();g.rotate(f);trapperBody(g);g.restore()}
  else if(id==='webber'){hands.forEach(h=>spoolHand(g,h));g.save();g.rotate(f);webberBody(g);g.restore()}
  else if(id==='archeon'){g.save();g.rotate(f);archeonBody(g);g.restore();archeonGear(g,0,0,f,t?Math.min(1100,t%2400):0)}
  else{g.save();g.rotate(f);g.fillStyle='#ff4b5e';const wob=Math.sin(t/90)*3;g.fillRect(-27,-6+wob,14,4);g.fillRect(-23,2-wob,10,4);g.restore();
    hands.forEach(h=>orb(h,'#3d4478',1));
    g.fillStyle='#120d20';g.beginPath();g.arc(0,0,17,0,7);g.fill();g.fillStyle='#2e3358';g.beginPath();g.arc(0,0,14,0,7);g.fill();
    g.fillStyle='rgba(0,0,0,.18)';g.beginPath();g.arc(0,0,14,Math.PI*.15,Math.PI*.85);g.arc(0,0,9,Math.PI*.85,Math.PI*.15,true);g.fill();
    g.save();g.rotate(f);g.fillStyle='#f2c199';g.fillRect(4,-6,9,12);g.fillStyle='#120d20';g.fillRect(9,-4.5,2.5,3);g.fillRect(9,1.5,2.5,3);g.fillStyle='#ff4b5e';g.fillRect(-3,-13.5,5,27);g.restore()}
  g.restore()}
// ---- ARCHEON art: body, bow (pulls back while drawing), draw meter, aim line, burn flames, arrows, button icons ----
const drawMs=(e,now)=>Math.max(0,e.isSelf&&drawStart?now-drawStart:e.drawAt?now-e.drawAt:0);
const drawLv=ms=>ms>=ARCH.draw[1]?2:ms>=ARCH.draw[0]?1:0,LVCOL=['#e8eefc','#ffd447','#ff7a3d'];
function archeonBody(g){g.fillStyle='#120d20';g.beginPath();g.arc(0,0,19,0,7);g.fill();g.fillStyle='#2f8f7a';g.beginPath();g.arc(0,0,16.5,0,7);g.fill();
  g.fillStyle='rgba(0,0,0,.18)';g.beginPath();g.arc(0,0,16.5,Math.PI*.15,Math.PI*.85);g.arc(0,0,11,Math.PI*.85,Math.PI*.15,true);g.fill();
  g.fillStyle='#120d20';g.fillRect(-21,-8,10,16);g.fillStyle='#7a4e2a';g.fillRect(-20,-7,8,14);g.fillStyle='#e8eefc';for(const k of[-5,0,5])g.fillRect(-23,k-1,3,2); // quiver
  g.fillStyle='#120d20';g.beginPath();g.arc(3,0,11.5,0,7);g.fill();g.fillStyle='#1f6a5a';g.beginPath();g.arc(3,0,9.5,0,7);g.fill();g.fillStyle='#ff9f43';g.fillRect(-5,-8,7,3); // hood + feather
  g.fillStyle='#120d20';g.fillRect(7,-6.5,5,13);g.fillStyle='#f2c199';g.fillRect(8,-5.2,3,10.4);g.fillStyle='#120d20';g.fillRect(8.4,-3.6,2,2.2);g.fillRect(8.4,1.4,2,2.2)}
function archeonGear(g,x,y,f,ms){const lv=drawLv(ms),pull=Math.min(1,ms/ARCH.draw[1])*13,nx=21-pull;g.save();g.translate(x,y);g.rotate(f);g.lineCap='round';
  g.strokeStyle='#120d20';g.lineWidth=7;g.beginPath();g.moveTo(21,-19);g.quadraticCurveTo(38,0,21,19);g.stroke();g.strokeStyle='#a0703a';g.lineWidth=4;g.beginPath();g.moveTo(21,-19);g.quadraticCurveTo(38,0,21,19);g.stroke();
  g.strokeStyle='rgba(240,240,250,.9)';g.lineWidth=1.5;g.beginPath();g.moveTo(21,-19);g.lineTo(nx,0);g.lineTo(21,19);g.stroke();
  if(ms>0){g.strokeStyle='#120d20';g.lineWidth=4.5;g.beginPath();g.moveTo(nx,0);g.lineTo(nx+30,0);g.stroke();g.strokeStyle=LVCOL[lv];g.lineWidth=2.5;g.beginPath();g.moveTo(nx,0);g.lineTo(nx+30,0);g.stroke();
    g.fillStyle='#120d20';g.beginPath();g.moveTo(nx+38,0);g.lineTo(nx+27,-5.5);g.lineTo(nx+27,5.5);g.closePath();g.fill();g.fillStyle=LVCOL[lv];g.beginPath();g.moveTo(nx+35,0);g.lineTo(nx+29,-3.2);g.lineTo(nx+29,3.2);g.closePath();g.fill()}
  for(const hx of[29.5,nx]){g.fillStyle='#120d20';g.beginPath();g.arc(hx,0,8,0,7);g.fill();g.fillStyle='#f2c199';g.beginPath();g.arc(hx,0,5.5,0,7);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.fillRect(hx-3,-3,2,2)}
  g.restore()}
function drawMeterFx(e,ms){if(ms<=0)return;const p=Math.min(1,ms/ARCH.draw[1]),lv=drawLv(ms),t0=-Math.PI/2,tk=t0+2*Math.PI*ARCH.draw[0]/ARCH.draw[1];ctx.save();ctx.lineWidth=4;ctx.strokeStyle='rgba(20,15,40,.55)';ctx.beginPath();ctx.arc(e.x,e.y,31,0,7);ctx.stroke();
  ctx.strokeStyle=LVCOL[lv];ctx.beginPath();ctx.arc(e.x,e.y,31,t0,t0+2*Math.PI*p);ctx.stroke();ctx.strokeStyle='#120d20';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(e.x+Math.cos(tk)*27,e.y+Math.sin(tk)*27);ctx.lineTo(e.x+Math.cos(tk)*35,e.y+Math.sin(tk)*35);ctx.stroke();
  if(lv===2){ctx.globalAlpha=.4+.3*Math.sin(performance.now()/90);ctx.strokeStyle=LVCOL[2];ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,36,0,7);ctx.stroke()}ctx.restore()}
function archeonAim(s,a,now){const lv=drawLv(drawMs(s,now)),R=ARCH.lv[lv].range;ctx.save();ctx.strokeStyle=LVCOL[lv];ctx.globalAlpha=.75;ctx.lineWidth=3;ctx.setLineDash([10,8]);ctx.beginPath();ctx.moveTo(s.x+Math.cos(a)*24,s.y+Math.sin(a)*24);ctx.lineTo(s.x+Math.cos(a)*R,s.y+Math.sin(a)*R);ctx.stroke();ctx.restore()}
function burnFx(e,now){ctx.save();for(let i=0;i<3;i++){const an=i*2.1+now/300,x=e.x+Math.cos(an)*14,y=e.y+Math.sin(an)*10-8,z=5+3*Math.sin(now/80+i*2);
  ctx.fillStyle='#ff7a1f';ctx.beginPath();ctx.moveTo(x,y-z*2);ctx.quadraticCurveTo(x+z*1.2,y,x,y+z);ctx.quadraticCurveTo(x-z*1.2,y,x,y-z*2);ctx.fill();
  ctx.fillStyle='#ffe066';ctx.beginPath();ctx.moveTo(x,y-z);ctx.quadraticCurveTo(x+z*.55,y+z*.2,x,y+z*.6);ctx.quadraticCurveTo(x-z*.55,y+z*.2,x,y-z);ctx.fill()}ctx.restore()}
function arrowFx(p,now){const k=p.kind,lv=k-6,fire=k===9,tit=k===10,L=tit?80:fire?40:30+lv*6,w=tit?7:fire?3.5:2.5+lv*.6;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.lineCap='round';
  if(tit){ctx.fillStyle='rgba(255,190,60,.22)';ctx.beginPath();ctx.arc(0,0,28+3*Math.sin(now/60),0,7);ctx.fill()}
  if(fire){ctx.fillStyle='rgba(255,140,40,.45)';ctx.beginPath();ctx.arc(8,0,9+2*Math.sin(now/50),0,7);ctx.fill()}
  ctx.strokeStyle=tit?'rgba(255,200,90,.45)':fire?'rgba(255,120,40,.5)':'rgba(220,240,255,.4)';ctx.lineWidth=tit?14:5;ctx.beginPath();ctx.moveTo(-L-(tit?70:26),0);ctx.lineTo(-L,0);ctx.stroke();
  ctx.strokeStyle='#120d20';ctx.lineWidth=w+3;ctx.beginPath();ctx.moveTo(-L,0);ctx.lineTo(8,0);ctx.stroke();ctx.strokeStyle=tit?'#ffd447':fire?'#d9a15a':LVCOL[lv];ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(-L,0);ctx.lineTo(8,0);ctx.stroke();
  ctx.strokeStyle='#e8eefc';ctx.lineWidth=tit?3:2;for(const o of[-1,1]){ctx.beginPath();ctx.moveTo(-L,0);ctx.lineTo(-L-5,o*(tit?9:5));ctx.stroke()}
  const hs=tit?16:6+lv*1.5;ctx.fillStyle='#120d20';ctx.beginPath();ctx.moveTo(8+hs+5,0);ctx.lineTo(6,-hs*.75-2);ctx.lineTo(6,hs*.75+2);ctx.closePath();ctx.fill();ctx.fillStyle=fire?'#ff9d3a':tit?'#fff2b0':'#e8eefc';ctx.beginPath();ctx.moveTo(8+hs+1,0);ctx.lineTo(8,-hs*.75);ctx.lineTo(8,hs*.75);ctx.closePath();ctx.fill();ctx.restore();ctx.lineCap='butt'}
function archeonPortrait(g){g.save();g.beginPath();g.arc(17,18,13,0,7);g.clip();g.fillStyle='#2f8f7a';g.fillRect(0,0,34,34);g.fillStyle='#1f6a5a';g.fillRect(0,3,34,15);g.fillStyle='#f2c199';g.fillRect(8,14,18,9);g.fillStyle='#120d20';g.fillRect(11,16,4,4);g.fillRect(20,16,4,4);g.fillStyle='#ff9f43';g.fillRect(22,3,4,8);g.restore();g.strokeStyle='#120d20';g.lineWidth=2;g.beginPath();g.arc(17,18,13,0,7);g.stroke()}
function iconFire(h,br,col){ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(h.x,h.y-br*.5);ctx.quadraticCurveTo(h.x+br*.42,h.y-br*.02,h.x+br*.2,h.y+br*.3);ctx.quadraticCurveTo(h.x,h.y+br*.5,h.x-br*.2,h.y+br*.3);ctx.quadraticCurveTo(h.x-br*.42,h.y-br*.02,h.x,h.y-br*.5);ctx.fill();ctx.fillStyle='rgba(20,15,40,.55)';ctx.beginPath();ctx.moveTo(h.x,h.y-br*.05);ctx.quadraticCurveTo(h.x+br*.17,h.y+br*.15,h.x,h.y+br*.34);ctx.quadraticCurveTo(h.x-br*.17,h.y+br*.15,h.x,h.y-br*.05);ctx.fill()}
function iconDash(h,br,col){ctx.strokeStyle=col;ctx.lineWidth=br*.14;ctx.lineCap='round';ctx.lineJoin='round';for(const o of[-.22,.12]){ctx.beginPath();ctx.moveTo(h.x+br*(o-.12),h.y-br*.32);ctx.lineTo(h.x+br*(o+.18),h.y);ctx.lineTo(h.x+br*(o-.12),h.y+br*.32);ctx.stroke()}ctx.lineCap='butt';ctx.lineJoin='miter'}
function iconTitan(h,br){ctx.save();ctx.translate(h.x,h.y);ctx.rotate(-.6);ctx.fillStyle='#ffb347';ctx.strokeStyle='#ffb347';ctx.lineWidth=br*.16;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-br*.6,0);ctx.lineTo(br*.25,0);ctx.stroke();ctx.beginPath();ctx.moveTo(br*.68,0);ctx.lineTo(br*.2,-br*.3);ctx.lineTo(br*.2,br*.3);ctx.closePath();ctx.fill();ctx.restore();ctx.lineCap='butt'}

// ---- WEBBER art: mustard hooded jacket, charcoal trousers, round brass goggles, silk spool backpack, spool gauntlets, pale mint silk ----
const WMUST='#d9a21b',WMUST2='#a87810',WCHAR='#3b3f48',WBRASS='#c9973a',WBRASS2='#f0cf7a',WMINT='#b8f0d2',WMINT2='#e8fff3',WMINT3='#6fcfa3';
function webberBody(g){ // drawn at (0,0) facing +x
  g.fillStyle='#120d20';for(const s of[-1,1]){g.beginPath();g.ellipse(-15,s*7.5,8.5,5.5,0,0,7);g.fill()}
  g.fillStyle=WCHAR;for(const s of[-1,1]){g.beginPath();g.ellipse(-15,s*7.5,7,4,0,0,7);g.fill()}            // charcoal trousers
  g.fillStyle='#120d20';g.beginPath();g.arc(0,0,19,0,7);g.fill();g.fillStyle=WMUST;g.beginPath();g.arc(0,0,16.5,0,7);g.fill();
  g.fillStyle='rgba(0,0,0,.18)';g.beginPath();g.arc(0,0,16.5,Math.PI*.15,Math.PI*.85);g.arc(0,0,11,Math.PI*.85,Math.PI*.15,true);g.fill();
  g.strokeStyle=WMUST2;g.lineWidth=1.6;g.beginPath();g.moveTo(-14,0);g.lineTo(-2,0);g.stroke();                  // zip
  g.fillStyle='#120d20';g.fillRect(-12,-7.5,9,13);g.fillStyle=WMINT;g.fillRect(-11,-6.5,7,11);                    // silk spool backpack: flanges + wound silk
  g.fillStyle=WBRASS;g.fillRect(-12.5,-10,10,3);g.fillRect(-12.5,5.5,10,3);g.fillStyle=WBRASS2;g.fillRect(-11.5,-9.4,3,1.2);g.fillRect(-11.5,6.1,3,1.2);
  g.strokeStyle=WMINT3;g.lineWidth=1;for(let k=-4;k<=4;k+=2){g.beginPath();g.moveTo(-10.5,k*.9);g.lineTo(-4.5,k*.9);g.stroke()}
  g.fillStyle='#120d20';g.beginPath();g.arc(3,0,11.5,0,7);g.fill();g.fillStyle=WMUST2;g.beginPath();g.arc(3,0,9.5,0,7);g.fill(); // hood
  g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;g.beginPath();g.arc(3,0,6,-1.2,1.2);g.stroke();
  g.fillStyle='#120d20';g.fillRect(7,-6.5,5.5,13);g.fillStyle='#f2c199';g.fillRect(8,-5.2,3.5,10.4);                // face
  for(const s of[-1,1]){const y=s*4.3;g.fillStyle='#120d20';g.beginPath();g.arc(9.6,y,4.2,0,7);g.fill();g.fillStyle=WBRASS;g.beginPath();g.arc(9.6,y,3.4,0,7);g.fill();g.fillStyle='#d6f3e6';g.beginPath();g.arc(9.6,y,2,0,7);g.fill();g.fillStyle='#fff';g.fillRect(9,y-1.6,1,1)} // round brass goggles
  g.strokeStyle=WBRASS;g.lineWidth=1.4;g.beginPath();g.arc(3,0,8.2,-1.55,1.55,true);g.stroke()}                    // goggle strap
function spoolHand(g,h,k=1){g.fillStyle='#120d20';g.beginPath();g.arc(h.x,h.y,8.8*k,0,7);g.fill();g.fillStyle=WBRASS;g.beginPath();g.arc(h.x,h.y,7.2*k,0,7);g.fill();
  g.fillStyle=WMINT;g.beginPath();g.arc(h.x,h.y,5*k,0,7);g.fill();g.strokeStyle=WMINT3;g.lineWidth=1;g.beginPath();g.arc(h.x,h.y,3.4*k,0,7);g.stroke();
  g.fillStyle=WBRASS2;g.beginPath();g.arc(h.x,h.y,1.6*k,0,7);g.fill();g.fillStyle='rgba(255,255,255,.6)';g.fillRect(h.x-4*k,h.y-4*k,2,2)}
function webberPortrait(g){g.save();g.beginPath();g.arc(17,18,13,0,7);g.clip();g.fillStyle=WMINT;g.fillRect(0,0,34,34);
  g.fillStyle=WMUST;g.beginPath();g.arc(17,17,12,0,7);g.fill();g.fillStyle=WMUST2;g.beginPath();g.arc(17,16,9.5,Math.PI*.95,Math.PI*2.05);g.fill();
  g.fillStyle='#f2c199';g.fillRect(9,15,16,10);g.fillStyle='#120d20';g.fillRect(14,21,6,1.6);
  for(const x of[13,21]){g.fillStyle='#120d20';g.beginPath();g.arc(x,16,4,0,7);g.fill();g.fillStyle=WBRASS;g.beginPath();g.arc(x,16,3.1,0,7);g.fill();g.fillStyle='#d6f3e6';g.beginPath();g.arc(x,16,1.8,0,7);g.fill()}
  g.fillStyle=WCHAR;g.fillRect(0,28,34,6);g.fillStyle=WBRASS;g.beginPath();g.arc(28,7,4,0,7);g.fill();g.fillStyle=WMINT2;g.beginPath();g.arc(28,7,2.4,0,7);g.fill();g.restore();
  g.strokeStyle='#120d20';g.lineWidth=2;g.beginPath();g.arc(17,18,13,0,7);g.stroke()}
function iconWebLine(h,br,col){ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineCap='round';ctx.lineWidth=br*.1;ctx.beginPath();ctx.moveTo(h.x-br*.3,h.y+br*.3);ctx.lineTo(h.x+br*.24,h.y-br*.24);ctx.stroke();
  ctx.beginPath();ctx.arc(h.x+br*.34,h.y-br*.34,br*.13,0,7);ctx.stroke();ctx.beginPath();ctx.arc(h.x-br*.34,h.y+br*.34,br*.15,0,7);ctx.fill();ctx.lineCap='butt'}
function iconWebZone(h,br,col){ctx.strokeStyle=col;ctx.lineWidth=br*.07;ctx.lineCap='round';for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.beginPath();ctx.moveTo(h.x,h.y);ctx.lineTo(h.x+Math.cos(a)*br*.5,h.y+Math.sin(a)*br*.5);ctx.stroke()}
  for(const r of[.2,.36,.5]){ctx.beginPath();for(let i=0;i<=6;i++){const a=i*Math.PI/3;ctx.lineTo(h.x+Math.cos(a)*br*r,h.y+Math.sin(a)*br*r)}ctx.stroke()}ctx.lineCap='butt'}
function iconChaos(h,br){ctx.strokeStyle=WMINT;ctx.lineCap='round';ctx.lineWidth=br*.1;for(let i=0;i<4;i++){const a=i*Math.PI/2;ctx.beginPath();ctx.moveTo(h.x,h.y);ctx.quadraticCurveTo(h.x+Math.cos(a+.5)*br*.3,h.y+Math.sin(a+.5)*br*.3,h.x+Math.cos(a+.9)*br*.52,h.y+Math.sin(a+.9)*br*.52);ctx.stroke()}
  ctx.lineCap='butt';ctx.fillStyle=WBRASS;ctx.beginPath();ctx.arc(h.x,h.y,br*.12,0,7);ctx.fill()}
function webLineFx(p,now){ // flying web line: silk from the thrower to the sticky tip (thrower = nearest unit behind the tip on its line)
  const dx=Math.cos(p.a),dy=Math.sin(p.a);let o=null,bd=1e9;
  for(const u of units()){const rx=p.x-u.x,ry=p.y-u.y,dot=rx*dx+ry*dy,per=Math.abs(rx*dy-ry*dx);if(dot>=0&&dot<500&&per<28&&dot<bd){bd=dot;o=u}}
  const sx=o?o.x+dx*18:p.x-dx*40,sy=o?o.y+dy*18:p.y-dy*40;ctx.save();ctx.lineCap='round';
  ctx.strokeStyle='rgba(184,240,210,.3)';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(p.x,p.y);ctx.stroke();
  ctx.strokeStyle=WMINT2;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(p.x,p.y);ctx.stroke();
  ctx.fillStyle='#120d20';ctx.beginPath();ctx.arc(p.x,p.y,7,0,7);ctx.fill();ctx.fillStyle=WMINT;ctx.beginPath();ctx.arc(p.x,p.y,5.2,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(p.x-3,p.y-3,2,2);ctx.restore()}
function webPullFx(f,now,p){const o=f.o;if(!o||o.hp<=0||(p>.12&&!o.ds))return;const t=f.tid!=null?U.get(f.tid):null,tx=t?t.x:f.x,ty=t?t.y:f.y,mx=(o.x+tx)/2,my=(o.y+ty)/2,L=Math.hypot(tx-o.x,ty-o.y)||1,w=Math.sin(now/55)*3,nx=-(ty-o.y)/L*w,ny=(tx-o.x)/L*w;
  ctx.save();ctx.lineCap='round';for(const[lw,col]of[[6,'rgba(184,240,210,.3)'],[2,WMINT2]]){ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.quadraticCurveTo(mx+nx,my+ny,tx,ty);ctx.stroke()}
  ctx.fillStyle=WMINT;ctx.strokeStyle='#120d20';ctx.lineWidth=2;ctx.beginPath();ctx.arc(tx,ty,5,0,7);ctx.fill();ctx.stroke();ctx.restore()}
function webKickFx(f,now,p){const o=f.o;ctx.save();ctx.lineCap='round';
  if(o&&o.hp>0&&p<.7){const q=Math.sin(Math.PI*Math.min(1,p/.7)),c=Math.cos(f.a),s=Math.sin(f.a),px=-s,py=c,hx=o.x+px*7,hy=o.y+py*7,fx=o.x+c*(14+24*q),fy=o.y+s*(14+24*q),kx=(hx+fx)/2+px*(3+8*(1-q)),ky=(hy+fy)/2+py*(3+8*(1-q));
    for(const[w,col]of[[13,'#120d20'],[8,WCHAR]]){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(kx,ky);ctx.lineTo(fx,fy);ctx.stroke()}
    ctx.fillStyle='#120d20';ctx.beginPath();ctx.arc(fx,fy,8,0,7);ctx.fill();ctx.fillStyle=WBRASS;ctx.beginPath();ctx.arc(fx,fy,6,0,7);ctx.fill();ctx.fillStyle=WBRASS2;ctx.fillRect(fx-3,fy-3,3,2)}
  const al=1-p;ctx.strokeStyle=`rgba(232,255,243,${al})`;ctx.lineWidth=3*al+1;for(let i=0;i<8;i++){const a=i*Math.PI/4+.2,r1=10+6*p,r2=r1+14+16*p;ctx.beginPath();ctx.moveTo(f.x+Math.cos(a)*r1,f.y+Math.sin(a)*r1);ctx.lineTo(f.x+Math.cos(a)*r2,f.y+Math.sin(a)*r2);ctx.stroke()}ctx.restore()}
function webShotFx(f,p){ // ground web lobbed from the thrower to the target spot, then splats
  const q=Math.min(1,p/.35);ctx.save();if(p<.35){const x=f.fx+(f.x-f.fx)*q,y=f.fy+(f.y-f.fy)*q-34*Math.sin(Math.PI*q);ctx.fillStyle='#120d20';ctx.beginPath();ctx.arc(x,y,8,0,7);ctx.fill();ctx.fillStyle=WMINT;ctx.beginPath();ctx.arc(x,y,6,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(x-3,y-3,2,2)}
  else{const k=(p-.35)/.65,al=1-k;ctx.strokeStyle=`rgba(232,255,243,${al})`;ctx.lineWidth=3*al+1;ctx.lineCap='round';ctx.beginPath();ctx.arc(f.x,f.y,f.r*Math.min(1,k*2.2),0,7);ctx.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.lineTo(f.x+Math.cos(a)*f.r*Math.min(1,k*2.2),f.y+Math.sin(a)*f.r*Math.min(1,k*2.2));ctx.stroke()}}ctx.restore()}
function drawWebZone(g,now){const R=g.r||WEBZ.radius,life=clamp((g.end-now)/WEBZ.life,0,1),al=Math.min(1,life*4),sh=.75+.25*Math.sin(now/400+g.id);ctx.save();
  ctx.globalAlpha=.2*al;ctx.fillStyle=WMINT;ctx.beginPath();ctx.arc(g.x,g.y,R,0,7);ctx.fill();ctx.globalAlpha=.7*al*sh;ctx.strokeStyle=WMINT2;ctx.lineWidth=2;ctx.lineCap='round';
  for(let i=0;i<8;i++){const a=i*Math.PI/4+.2;ctx.beginPath();ctx.moveTo(g.x,g.y);ctx.lineTo(g.x+Math.cos(a)*R,g.y+Math.sin(a)*R);ctx.stroke()}
  for(const r of[.3,.55,.8,1]){ctx.beginPath();for(let i=0;i<=8;i++){const a=i*Math.PI/4+.2,rr=R*r*(i%2?.93:1);ctx.lineTo(g.x+Math.cos(a)*rr,g.y+Math.sin(a)*rr)}ctx.stroke()}
  ctx.globalAlpha=.9*al;ctx.fillStyle=WBRASS;ctx.beginPath();ctx.arc(g.x,g.y,4,0,7);ctx.fill();ctx.restore()}
function chaosRaysFx(e,now){const L=clamp((e.chaosAt-now)/CHAOS.spin,0,1),sw=(1-L)*Math.PI/2,al=Math.min(1,L*6,(1-L)*8+.3);ctx.save();ctx.lineCap='round';
  ctx.globalAlpha=.25*al;ctx.strokeStyle=WMINT;ctx.setLineDash([6,10]);ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,CHAOS.range,0,7);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=al;
  for(let k=0;k<CHAOS.rays;k++){const a=e.chaosA+sw+k*Math.PI/2,ex=e.x+Math.cos(a)*CHAOS.range,ey=e.y+Math.sin(a)*CHAOS.range,w=Math.sin(now/45+k)*2.5,nx=-Math.sin(a)*w,ny=Math.cos(a)*w;
    for(const[lw,col]of[[8,'rgba(184,240,210,.28)'],[2.4,WMINT2]]){ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.beginPath();ctx.moveTo(e.x+Math.cos(a)*22,e.y+Math.sin(a)*22);ctx.quadraticCurveTo((e.x+ex)/2+nx,(e.y+ey)/2+ny,ex,ey);ctx.stroke()}
    ctx.fillStyle='#120d20';ctx.beginPath();ctx.arc(ex,ey,7,0,7);ctx.fill();ctx.fillStyle=WBRASS;ctx.beginPath();ctx.arc(ex,ey,5,0,7);ctx.fill();ctx.fillStyle=WMINT;ctx.beginPath();ctx.arc(ex,ey,2.6,0,7);ctx.fill()}ctx.restore()}
function webHitFx(f,p){const al=1-p;ctx.save();ctx.lineCap='round';ctx.strokeStyle=`rgba(232,255,243,${al})`;ctx.lineWidth=2.5*al+1;for(let i=0;i<8;i++){const a=i*Math.PI/4+.4,r1=8+10*p,r2=r1+10+14*p;ctx.beginPath();ctx.moveTo(f.x+Math.cos(a)*r1,f.y+Math.sin(a)*r1);ctx.lineTo(f.x+Math.cos(a)*r2,f.y+Math.sin(a)*r2);ctx.stroke()}
  ctx.beginPath();ctx.arc(f.x,f.y,10+16*p,0,7);ctx.stroke();ctx.restore()}
function webPunchFx(f,p){const o=f.o;if(!o)return;const e=1-(1-p)*(1-p),al=1-p,c=Math.cos(f.a),s=Math.sin(f.a),d0=20,d1=20+46*e*heroOf(o).range/74;ctx.save();ctx.lineCap='round';
  for(const[off,lw,col]of[[-6,3,`rgba(184,240,210,${.6*al})`],[6,3,`rgba(184,240,210,${.6*al})`],[0,6,`rgba(232,255,243,${.9*al})`]]){const px=-s*off,py=c*off;ctx.strokeStyle=col;ctx.lineWidth=lw*(.5+.5*al);ctx.beginPath();ctx.moveTo(o.x+c*d0+px,o.y+s*d0+py);ctx.lineTo(o.x+c*d1+px,o.y+s*d1+py);ctx.stroke()}
  ctx.fillStyle=`rgba(255,255,255,${.8*al})`;ctx.beginPath();ctx.arc(o.x+c*(d1+8),o.y+s*(d1+8),5*al+1,0,7);ctx.fill();ctx.restore()}
function slowMark(e,now){ctx.save();ctx.strokeStyle='rgba(184,240,210,.85)';ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.lineDashOffset=-now/60;ctx.beginPath();for(let i=0;i<=6;i++){const a=i*Math.PI/3+.5;ctx.lineTo(e.x+Math.cos(a)*27,e.y+Math.sin(a)*27)}ctx.stroke();ctx.setLineDash([]);
  ctx.translate(e.x+22,e.y-30);ctx.strokeStyle=WMINT2;ctx.lineWidth=1.3;for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*7,Math.sin(a)*7);ctx.stroke()}ctx.beginPath();for(let i=0;i<=6;i++)ctx.lineTo(Math.cos(i*Math.PI/3)*4,Math.sin(i*Math.PI/3)*4);ctx.stroke();ctx.restore()}
