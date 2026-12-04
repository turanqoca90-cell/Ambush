// ---- client state: everything below is a VIEW of the Match (local Practice) or of server snapshots (rooms) ----
let queuedDraw=false,drawStart=0,mouseDraw=false,clone=null,ult=0,queuedUlt=false,projs=[],abCd=0,queuedAbility=null,score=[0,0],vf=0,vlast=0,lunge=null,me=null,prevMe=null,bots=[],cooldown=0,effects=[],queuedAttack=null,bannerUntil=0,running=false,roundFx=null;
let lm=null,net=false,seq=0,pend=[],traps=[],javs=[],gasList=[],abCd2=0,jv=1,queuedAb2=false,pred2=0,predAb2At=0;const U=new Map();
let webTo=null,predSpinAt=0,dashHold=0,dashMax=0,predSwing=0,predThrow=0,predDash=0,predCdAt=0,predAbAt=0; // own attacks are shown the moment you press (client prediction), the server's copy of the event is skipped
const units=()=>[me,...bots].filter(u=>u&&u.hp>0);
// apply one snapshot (dur>0: slide other units to their new spot over dur ms; 0: exact)
function setView(s,now,dur){const seen=new Set();if(s.mp!=null){setMap(s.mp);if(s.mp!==shownMap){shownMap=s.mp;showMapName(s.mp)}}LIVE=s.bw&&s.bw.length?WALLS.filter(w=>!s.bw.includes(w.id)):WALLS;fuseIds=new Set(s.fz||[]);
  for(const o of s.u){seen.add(o.i);let u=U.get(o.i);
    if(!u){u={id:o.i,hero:'ninja',col:'#2e3358',stepAcc:0,lunge:null,x:o.x,y:o.y,f:o.f,d:0};U.set(o.i,u)}
    u.n=o.n;u.jh=o.jh;u.burn=o.bn;u.drawAt=o.dr?now-o.dr:0;u.hero=o.he||'ninja';u.team=o.tm;u.hp=o.h;u.revealUntil=now+o.r;u.windAt=o.w?now+o.w:0;u.clone=o.c?1:0;u.until=now+o.c;u.own=o.o;u.mhp=o.mh;u.isSelf=o.i===myId;u.rootEnd=o.rt?now+o.rt:0;u.slow=o.sl?1:0;u.chaosAt=o.ch?now+o.ch:0;u.chaosA=o.ca||0;if(u.isSelf&&!o.sn&&u.spinAt&&now-predSpinAt<250){}else u.spinAt=o.sn?now+o.sn:0; // Thor spin / web slow come from the snapshot; own spin starts locally at once
    
    if(u.isSelf&&net){u.sx=o.x;u.sy=o.y;if(o.ds&&now>=dashHold&&now<dashMax)dashHold=now+80;if(now>=dashHold){if(o.ds&&!u.ds)u.dsn=2;u.ds=o.ds}u.sf=o.f;continue} // own position: predicted locally, corrected below
    u.m=o.m;u.ds=o.ds;if(dur>0&&!u.isSelf){u.ax=u.x;u.ay=u.y;u.af=u.f;u.bx=o.x;u.by=o.y;u.bf=o.f;u.t0=now;u.d=Math.max(dur,100)}else{u.x=o.x;u.y=o.y;u.f=o.f;u.d=0}}
  for(const k of[...U.keys()])if(!seen.has(k))U.delete(k);
  me=U.get(myId)||null;bots=[...U.values()].filter(u=>u!==me);clone=bots.find(c=>c.clone&&c.own===myId)||null;
  if(net&&me&&me.sx!==undefined&&now<dashHold&&me.hp>0){pend=pend.filter(p=>p.s>(s.you?s.you.a:0))}
  else if(net&&me&&me.sx!==undefined){pend=pend.filter(p=>p.s>(s.you?s.you.a:0));me.x=me.sx;me.y=me.sy;me.rooted=me.rootEnd>now;
    if(me.hp>0){if(!me.ds){selfSlow();for(const p of pend){me.sp=spOf(me);stepMovement(me,p.x,p.y)}}}else pend=[]}
  traps=(s.tr||[]).map(o=>({id:o[0],x:o[1],y:o[2],arm:o[3]}));javs=(s.jv||[]).map(o=>({id:o[0],x:o[1],y:o[2],a:o[3],own:o[4],h:o[5]}));gasList=(s.gs||[]).map(o=>({id:o[0],x:o[1],y:o[2],end:now+o[3],heal:o[4]===1,smoke:o[4]===2,web:o[4]===3,team:o[5],r:o[6]}));
  score=s.sc;projs=s.p.map(o=>({id:o[0],bx:o[1],by:o[2],a:o[3],kind:o[4]||0,rt:now,x:o[1],y:o[2]}));
  if(s.you){const pc=net&&now-predCdAt<350,pa=net&&now-predAbAt<350,pb=net&&now-predAb2At<350;cooldown=pc?Math.max(s.you.cd,cooldown):s.you.cd;abCd=pa?Math.max(s.you.ab,abCd):s.you.ab;abCd2=pb?Math.max(s.you.b2||0,abCd2):(s.you.b2||0);jv=s.you.jv===undefined?1:s.you.jv;const pu=ult;ult=s.you.ul;if(ult>=100&&pu<100)snd('ready')}}
function onEv(evs,now){for(const e of evs){const u=e.u!==undefined?U.get(e.u):null;
  if(net&&e.u===myId){if(e.k==='swing'&&predSwing&&now-predSwing<700){predSwing=0;continue}
    if((e.k==='throw'||e.k==='webthrow')&&predThrow&&now-predThrow<700){predThrow=0;continue}
    if(e.k==='dash'&&predDash&&now-predDash<700){predDash=0;continue}
    if((e.k==='trapset'||e.k==='rc'||e.k==='gas'||e.k==='stomp'||e.k==='mend')&&pred2&&now-pred2<700){pred2=0;continue}}
  if(e.k==='swing'){if(u){u.lunge={a:e.a,born:now,sw:e.sw};if(u===me)lunge=u.lunge;effects.push({e:'swing',a:e.a,born:now,life:heroOf(u).swingMs||180,o:u,sw:e.sw});if(u===me)snd('swoosh');else snd('swoosh',e.x,e.y)}}
  else if(e.k==='hit'){effects.push({e:'hit',x:e.x,y:e.y,dmg:e.d,born:now,life:600},{e:'spark',x:e.x-Math.cos(e.a)*10,y:e.y-Math.sin(e.a)*10,a:e.a,born:now,life:320});if(e.t===myId)snd('hurt');else snd('hit',e.x,e.y)}
  else if(e.k==='throw')snd('throw',e.x,e.y);
  else if(e.k==='trapset')snd('trapset',e.x,e.y);
  else if(e.k==='rc'){snd('dash',e.x,e.y)}else if(e.k==='bolt'){effects.push({e:'bolt',x:e.x,y:e.y,big:e.big,r:e.r,born:now,life:e.big?800:460});snd('boom',e.x,e.y);if(e.big)snd('boom')}
  else if(e.k==='uc'){if(u)u.chgUntil=now+e.ms;effects.push({e:'ultch',o:u,x:e.x,y:e.y,r:e.r,born:now,life:e.ms});snd('charge',e.x,e.y)}
  else if(e.k==='zap'){effects.push({e:'zap',x:e.x,y:e.y,born:now,life:280});snd('zap',e.x,e.y)}
  else if(e.k==='gas'){effects.push({e:'gasburst',x:e.x,y:e.y,born:now,life:600});snd('gas',e.x,e.y)}
  else if(e.k==='stomp'){effects.push({e:'stomp',x:e.x,y:e.y,r:e.r,born:now,life:520});snd('quake',e.x,e.y)}
  else if(e.k==='boom'){effects.push({e:'boom',x:e.x,y:e.y,r:e.r,born:now,life:620});snd('boom',e.x,e.y)}
  else if(e.k==='brk'){effects.push({e:'brk',x:e.x+e.w/2,y:e.y+e.h/2,ty:e.ty,born:now,life:520});snd('crack',e.x,e.y)}
  else if(e.k==='fuse')snd('tick',e.x,e.y);
  else if(e.k==='pick')snd('pick',e.x,e.y);
  else if(e.k==='heal'){effects.push({e:'healnum',x:e.x,y:e.y,dmg:e.d,born:now,life:700});snd('heal',e.x,e.y)}
  else if(e.k==='mend'){effects.push({e:'mendburst',x:e.x,y:e.y,born:now,life:600});snd('heal',e.x,e.y)}
  else if(e.k==='revive'){effects.push({e:'mendburst',x:e.x,y:e.y,born:now,life:900},{e:'smoke',x:e.x,y:e.y,born:now,life:500});snd('revive',e.x,e.y)}
  else if(e.k==='snare'){effects.push({e:'snare',x:e.x,y:e.y,born:now,life:500});snd('snap',e.x,e.y)}
  else if(e.k==='wall'){snd('tick',e.x,e.y);effects.push({e:'spark',x:e.x,y:e.y,a:e.a,born:now,life:320});if(e.h){effects.push({e:'thunder',x:e.x,y:e.y,a:e.a,born:now,life:520});snd('boom',e.x,e.y)}}
  else if(e.k==='smoke')effects.push({e:'smoke',x:e.x,y:e.y,born:now,life:500});
  else if(e.k==='webthrow')snd('webShot',e.x,e.y);
  else if(e.k==='webpull'){effects.push({e:'webpull',o:u,tid:e.t,x:e.x,y:e.y,born:now,life:1600});if(e.u===myId)webTo={x:e.x,y:e.y,t:e.t};snd('webPull',e.x,e.y)}
  else if(e.k==='webkick'){effects.push({e:'webkick',o:u,a:e.a,x:e.x,y:e.y,born:now,life:380});snd('webKick',e.x,e.y)}
  else if(e.k==='webzone'){effects.push({e:'webshot',fx:e.fx,fy:e.fy,x:e.x,y:e.y,r:e.r,born:now,life:700});snd('webGround',e.x,e.y)}
  else if(e.k==='chaos'){snd('webChaos',e.x,e.y)}
  else if(e.k==='webhit'){effects.push({e:'webhit',x:e.x,y:e.y,born:now,life:500});snd('webHit',e.x,e.y)}
  else if(e.k==='ult'){if(e.u===myId)snd('ult')}
  else if(e.k==='poof')snd('poof',e.x,e.y);
  else if(e.k==='deny'){if(e.u===myId)snd('deny')}
  else if(e.k==='dash'){effects.push({e:'dash',x:e.x,y:e.y,a:e.a,born:now,life:320});snd('dash',e.x,e.y)}
  else if(e.k==='quake'){effects.push({e:'quake',x:e.x,y:e.y,r:e.r,born:now,life:600});snd('quake',e.x,e.y)}
  else if(e.k==='round'){score=e.sc;roundFx={t:now,w:e.w,ro:e.ro,sc:e.sc,over:e.over};if(e.w>=0&&me)snd(e.w===me.team?'win':'lose')}}}
function localAim(range){let bd=range,a=me.f;for(const t of bots){if(t.hp<=0||t.team===me.team)continue;const d=Math.hypot(t.x-me.x,t.y-me.y);if(d<bd&&lineOfSight(me,t)){bd=d;a=Math.atan2(t.y-me.y,t.x-me.x)}}return a}
function selfSlow(){if(drawStart&&me.hero==='archeon')me.drawAt=drawStart} // own bow draw slows at once (spOf reads drawAt); the Thor spin is set in predictAct
function predictAct(k,a,now){if(!net||!me||me.hp<=0||roundFx)return;const hd=heroOf(me);
  if(k==='a'&&me.hero==='archeon'){if(cooldown>.02||me.chaosAt>now)return;me.drawAt=0;snd('throw');cooldown=ARCH.cd;predCdAt=now;predThrow=now}
  else if(k==='a'){if(cooldown>.02||me.spinAt||me.chaosAt>now)return;const an=a==='auto'?localAim(hd.autoAim):a;lunge={a:an,born:now,sw:me.hero==='thor'&&jv?1:0};me.lunge=lunge;effects.push({e:'swing',a:an,born:now,life:hd.swingMs||180,o:me,sw:lunge.sw});snd(me.hero==='webber'?'webPunch':'swoosh');cooldown=(me.hero==='thor'&&!jv)?THOR.punchCd:hd.cooldown;predCdAt=now;predSwing=now}
  else if(k==='b'){if(abCd>.02)return;
    if(me.hero==='brute'){if(me.ds||me.rooted)return;const an=a==='auto'?localAim(CHARGE.dist):a;effects.push({e:'dash',x:me.x,y:me.y,a:an,born:now,life:320});snd('dash');predDash=now;me.ds=1;me.dsn=0;me.sf=an;dashHold=now+600;dashMax=now+1500}
    else if(me.hero==='thor'){if(!jv||me.spinAt)return;me.spinAt=now+THOR.spin;predSpinAt=now;snd('hamSwing')} // the throw is predicted only when the 1 s spin ends (tick)
    else if(me.hero==='trapper'){if(!jv)return;snd('throw');predThrow=now}
    else if(me.hero==='webber'){if(me.ds||me.rooted||me.chaosAt>now)return;snd('webShot');predThrow=now}
    else if(me.hero==='archeon'){snd('fire');predThrow=now}
    else{snd('throw');predThrow=now}
    abCd=hd.ab.cooldown;predAbAt=now}
  else if(k==='c'){if(abCd2>.02||(me.hero==='thor'&&jv)||me.chaosAt>now)return;if(me.hero==='archeon'){if(me.ds||me.rooted)return;drawStart=0;me.drawAt=0;me.ds=1;me.dsn=0;me.sf=me.f;dashHold=now+600;dashMax=now+1500;predDash=now}if(me.hero!=='webber')snd(me.hero==='thor'||me.hero==='archeon'?'dash':me.hero==='brute'?'quake':me.hero==='trapper'?'trapset':me.hero==='support'?'heal':'gas');pred2=now;abCd2=hd.ab2.cooldown;predAb2At=now}}
const netAct=(k,a)=>{wsSend({t:'act',k,a});predictAct(k,a,performance.now())};
const flushNow=()=>{if(net&&running&&me)sendActions(netAct)}; // send a press right away instead of waiting for the next tick
function sendActions(put){if(queuedDraw){put('d',0);queuedDraw=false}if(queuedAttack!==null){put('a',queuedAttack);queuedAttack=null}if(queuedAbility!==null){put('b',queuedAbility);queuedAbility=null}if(queuedAb2){put('c','auto');queuedAb2=false}if(queuedUlt){put('u',0);queuedUlt=false}}
function tick(now){if(!me)return;const[mx,my]=moveVector();
  if(net){prevMe={x:me.x,y:me.y};cooldown=Math.max(0,cooldown-DT);abCd=Math.max(0,abCd-DT);abCd2=Math.max(0,abCd2-DT);me.rooted=me.rootEnd>now;
    if(me.hp>0){if(me.ds&&me.hero==='webber'){me.m='run';if(webTo){const t=webTo.t!=null?U.get(webTo.t):null,dx=(t?t.x:webTo.x)-me.x,dy=(t?t.y:webTo.y)-me.y;if(Math.hypot(dx,dy)>20)me.f=Math.atan2(dy,dx)}} // web pull: the server moves him, no prediction
      else if(me.ds){if(me.dsn<CHARGE.ticks){const ar=me.hero==='archeon',st=(ar?ARCH.dash:CHARGE.dist)/CHARGE.ticks,nx=me.x+Math.cos(me.sf)*st,ny=me.y+Math.sin(me.sf)*st;me.dsn++;const stop=!ar&&bots.some(t=>t.hp>0&&t.team!==me.team&&Math.hypot(t.x-nx,t.y-ny)<RADIUS*2);if(stop||(ar?blocked:hardBlocked)(nx,ny,RADIUS))me.dsn=CHARGE.ticks;else{me.x=nx;me.y=ny}}me.m='run';me.f=me.sf;if(me.dsn>=CHARGE.ticks)me.ds=0}
      else{selfSlow();if(me.spinAt&&now>=me.spinAt){me.spinAt=0;snd('throw');predThrow=now;jv=0}me.sp=spOf(me);me.m=stepMovement(me,mx,my);if(me.m!=='idle')me.f=Math.atan2(my,mx)}}else me.m='idle';
    seq++;pend.push({s:seq,x:mx,y:my});if(pend.length>90)pend.shift();wsSend({t:'in',s:seq,x:+mx.toFixed(2),y:+my.toFixed(2)});
    sendActions(netAct)}
  else{const u=lm.byId(myId);u.in={x:mx,y:my};sendActions((k,a)=>{if(u.q.length<4)u.q.push([k,a])});
    prevMe={x:me.x,y:me.y};lm.tick();const s=lm.snap(me.team,myId);lm.ev=[];setView(s,now,0);onEv(s.ev,now);
    if(lm.done){endLocal();return}}
  if(!me)return;footsteps(me,now,false);bots.forEach(b=>footsteps(b,now,true));updateSquad()}
// ---- round end: winners tower over the losers, everyone in their team colour ----
function chibi(g,x,y,r,tc,nm,hero){g.save();g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(x+r*.1,y+r*1.25,r*1.2,r*.35,0,0,7);g.fill();
  g.lineWidth=Math.max(2,r*.16);g.strokeStyle=tc;g.beginPath();g.arc(x,y,r*1.32,0,7);g.stroke();
  g.fillStyle='#120d20';g.beginPath();g.arc(x,y,r*1.14,0,7);g.fill();g.fillStyle='#2e3358';g.beginPath();g.arc(x,y,r,0,7);g.fill();
  g.beginPath();g.arc(x,y,r,0,7);g.clip();
  if(hero==='brute'){g.fillStyle='#c8672c';g.fillRect(x-r,y-r,r*2,r*2);g.fillStyle='#9aa0b8';g.fillRect(x-r,y-r*.6,r*2,r*.8);g.fillStyle='#e0463f';g.fillRect(x-r*.15,y-r,r*.3,r*.5);g.fillStyle='#120d20';g.fillRect(x-r*.6,y-r*.2,r*1.2,r*.22)}
  else if(hero==='support'){g.fillStyle='#ff9ac8';g.fillRect(x-r,y-r,r*2,r*2);g.fillStyle='#f2c199';g.fillRect(x-r*.6,y-r*.1,r*1.2,r*.55);g.fillStyle='#120d20';g.fillRect(x-r*.4,y,r*.22,r*.2);g.fillRect(x+r*.2,y,r*.22,r*.2);g.fillStyle='#fff';g.fillRect(x-r*.12,y-r*.85,r*.24,r*.6);g.fillRect(x-r*.3,y-r*.67,r*.6,r*.24)}
  else if(hero==='thor'){g.fillStyle='#3b6fc8';g.fillRect(x-r,y-r,r*2,r*2);g.fillStyle='#f5d04a';g.fillRect(x-r,y-r,r*2,r*.7);g.fillStyle='#f2c199';g.fillRect(x-r*.6,y-r*.1,r*1.2,r*.55);g.fillStyle='#120d20';g.fillRect(x-r*.4,y,r*.22,r*.2);g.fillRect(x+r*.2,y,r*.22,r*.2);g.fillStyle='#d8353f';g.fillRect(x-r,y+r*.6,r*2,r*.35)}
  else if(hero==='archeon'){g.fillStyle='#2f8f7a';g.fillRect(x-r,y-r,r*2,r*2);g.fillStyle='#f2c199';g.fillRect(x-r*.6,y-r*.1,r*1.2,r*.55);g.fillStyle='#120d20';g.fillRect(x-r*.4,y,r*.22,r*.2);g.fillRect(x+r*.2,y,r*.22,r*.2)}
  else if(hero==='webber'){g.fillStyle='#b8f0d2';g.fillRect(x-r,y-r,r*2,r*2);g.fillStyle='#d9a21b';g.fillRect(x-r,y-r,r*2,r*.95);g.fillStyle='#f2c199';g.fillRect(x-r*.6,y,r*1.2,r*.5);for(const dx of[-.3,.3]){g.fillStyle='#c9973a';g.beginPath();g.arc(x+r*dx,y-r*.05,r*.27,0,7);g.fill();g.fillStyle='#d6f3e6';g.beginPath();g.arc(x+r*dx,y-r*.05,r*.14,0,7);g.fill()}}
  else if(hero==='trapper'){g.fillStyle='#6b8f3e';g.fillRect(x-r,y-r,r*2,r*2);g.fillStyle='#4e6b2c';g.fillRect(x-r,y-r*.8,r*2,r*.8);g.fillStyle='#f2c199';g.fillRect(x-r*.6,y-r*.1,r*1.2,r*.55);g.fillStyle='#120d20';g.fillRect(x-r*.4,y,r*.22,r*.2);g.fillRect(x+r*.2,y,r*.22,r*.2);g.fillStyle='#a0703a';g.fillRect(x-r,y+r*.6,r*2,r*.3)}
  else{g.fillStyle='#ff4b5e';g.fillRect(x-r,y-r*.5,r*2,r*.28);g.fillStyle='#f2c199';g.fillRect(x-r,y-r*.12,r*2,r*.42);g.fillStyle='#120d20';g.fillRect(x-r*.55,y-r*.02,r*.28,r*.2);g.fillRect(x+r*.27,y-r*.02,r*.28,r*.2)}g.restore();
  g.font='bold '+(Math.max(9,r*.4)|0)+'px ui-monospace,monospace';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#120d20';g.fillStyle='#fff';g.strokeText(nm,x,y+r*1.95);g.fillText(nm,x,y+r*1.95)}
function drawSmoke(g,now){const R=g.r||GAS.radius,al=g.team===me.team?.8:.97,sd=g.id*17;ctx.save();ctx.globalAlpha=al*.6;ctx.fillStyle='#b9bcc6';ctx.beginPath();ctx.arc(g.x,g.y,R,0,7);ctx.fill();for(let i=0;i<14;i++){const an=i*.9+sd+now/1400*(i%2?1:-1),rr=R*(.1+.5*((i*37+sd)%10)/10),pr=R*(.27+.05*Math.sin(now/400+i));ctx.globalAlpha=al*.65;ctx.fillStyle=i%3?'#d8dae2':'#9da1ad';ctx.beginPath();ctx.arc(g.x+Math.cos(an)*rr,g.y+Math.sin(an)*rr,pr,0,7);ctx.fill()}ctx.globalAlpha=al*.9;ctx.strokeStyle='#8a8e9c';ctx.lineWidth=3;ctx.beginPath();ctx.arc(g.x,g.y,R,0,7);ctx.stroke();ctx.restore()}
function drawRoundEnd(now){const F=roundFx,p=(now-F.t)/4300;if(p>=1){roundFx=null;return}
  const W=canvas.width,H=canvas.height,g=ctx,e=1-Math.pow(1-Math.min(1,p*2.5),3),fade=Math.min(1,p*8,(1-p)*8),u=H/390;
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=fade;g.fillStyle='rgba(14,10,30,.9)';g.fillRect(0,0,W,H);
  for(const tm of[0,1]){const win=F.w===tm,mem=F.ro.filter(r=>r[1]===tm),n=mem.length||1,x0=tm?W/2:0,cw=W/2;
    g.globalAlpha=fade*(win?.25:.1);g.fillStyle=TEAMCOL[tm];g.fillRect(x0,0,cw,H);g.globalAlpha=fade;
    const r=F.w<0?Math.min(H*.09,cw/(n*3)):win?Math.min(H*.17,cw/(n*2.9)):Math.min(H*.05,cw/(n*3.4));
    if(F.w>=0&&!win){const gr=g.createLinearGradient(tm?W:0,0,tm?W/2:W/2,0);gr.addColorStop(0,'rgba(0,0,0,.5)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x0,0,cw,H)} // the winners' shadow falls over the losers
    mem.forEach((q,i)=>{const x=x0+cw*(i+.5)/n,base=F.w<0?H*.6:win?H*.5:H*.7,y=base+(1-e)*H*.7+(win?Math.sin(now/230+i)*4*u:0);chibi(g,x,y,r,TEAMCOL[tm],q[0],q[2])})}
  g.globalAlpha=fade;g.textAlign='center';g.lineWidth=5*u;g.strokeStyle='#120d20';g.font='bold '+(26*u|0)+'px ui-monospace,monospace';
  const t1=F.w<0?'DRAW':(F.w?'BLUE':'RED')+(F.over>=0?' WINS THE MATCH!':' WINS THE ROUND'),t2='RED '+F.sc[0]+'  -  '+F.sc[1]+' BLUE';
  g.fillStyle=F.w<0?'#fff':TEAMCOL[F.w];g.strokeText(t1,W/2,H*.14);g.fillText(t1,W/2,H*.14);
  g.font='bold '+(18*u|0)+'px ui-monospace,monospace';g.fillStyle='#fff';g.strokeText(t2,W/2,H*.22);g.fillText(t2,W/2,H*.22);g.globalAlpha=1}
function banner(t,ms){$('banner').textContent=t;bannerUntil=performance.now()+ms}
// ---- screens ----
function enterGame(){shownMap=-1;dashHold=0;resetInput();effects=[];projs=[];traps=[];javs=[];gasList=[];abCd2=0;jv=1;pred2=0;predSwing=predThrow=predDash=0;roundFx=null;ult=0;lunge=null;squadRows.length=0;squadEl.textContent='';U.clear();me=null;bots=[];clone=null;score=[0,0];showOnly('game');resize();running=true;
  if(matchMedia('(pointer:coarse)').matches)document.documentElement.requestFullscreen?.().then(()=>screen.orientation.lock?.('landscape')).catch(()=>{})}
function startLocalMatch(slots,id){sfx.init();net=false;myId=id;enterGame();pend=[];lm=new Match(slots);
  const s=lm.snap(slots.find(q=>q.id===id).team,id);lm.ev=[];setView(s,performance.now(),0);prevMe={x:me.x,y:me.y};vf=me.f}
function startPractice(){local=false;startLocalMatch([{id:'me',n:'You',team:0,ai:false,hero:selHero},{id:'b1',n:'Bot',team:1,ai:true}],'me')}
function endLocal(){running=false;resetInput();lm=null;if(local){showOnly('lobby');renderLobby()}else showOnly('title')}
$('play').onclick=()=>startPractice();
$('leave').onclick=()=>{if(net){wsSend({t:'leave'});try{ws.close()}catch{}toTitle();return}endLocal()};
