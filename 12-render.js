// ---- rendering ----
function resize(){const d=Math.min(devicePixelRatio||1,2);canvas.width=innerWidth*d;canvas.height=innerHeight*d}
addEventListener('resize',resize);
let cam={x:0,y:0,scale:1};const worldScale=()=>Math.max(innerWidth/900,innerHeight/500);
const mouseAngle=()=>Math.atan2(mouse.y/cam.scale+cam.y-me.y,mouse.x/cam.scale+cam.x-me.x);
function drawEntity(e,now,mine,dm){
  const hid=e.hp>0&&inBush(e)&&!(e.revealUntil>now);
  if(!mine&&!seenByMe(e,now))return;
  ctx.globalAlpha=hid?.6:1;drawEntityRaw(e,now,mine,dm);ctx.globalAlpha=1}
function drawEntityRaw(e,now,mine,dm){
  if(e.hp<=0)return;
  if(!mine&&gasList.some(g=>g.smoke&&Math.hypot(e.x-g.x,e.y-g.y)<(g.r||GAS.radius))){ctx.save();ctx.globalAlpha=.9;ctx.fillStyle=e.team?'#2f6fd0':'#c92c3c';ctx.beginPath();ctx.arc(e.x,e.y,18,0,7);ctx.fill();ctx.beginPath();ctx.arc(e.x+Math.cos(e.f)*17,e.y+Math.sin(e.f)*17,7,0,7);ctx.fill();ctx.restore();return} // silhouette inside smoke (team coloured)
  const f=e.chaosAt>now?e.chaosA+(1-(e.chaosAt-now)/CHAOS.spin)*4*Math.PI:e.f,c=Math.cos(f),sn=Math.sin(f); // Webber ult: he spins twice
  ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(e.x+2,e.y+4,21,18,0,0,7);ctx.fill();
  ctx.strokeStyle=TEAMCOL[e.team];ctx.lineWidth=4;ctx.beginPath();ctx.arc(e.x,e.y,23,0,7);ctx.stroke(); // team ring (red / blue)
  if(e.isSelf||e.clone){ctx.strokeStyle=e.clone?'#7df9ff':'#ffd447';ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,28,0,7);ctx.stroke()} // you = gold outer ring, clone = cyan
  const sw=e.m==='idle'?0:Math.sin(now/(e.m==='run'?70:130))*6;
  const hands=[-1,1].map(side=>{
    let d=19,fw=side*sw,a=f+side*1.15;
    const L=e.lunge;if(L&&side===1&&e.hero!=='ninja'&&!(e.hero==='thor'&&L.sw)){const p=(now-L.born)/(heroOf(e).swingMs||180);if(p>=0&&p<1){a+=Math.atan2(Math.sin(L.a-a),Math.cos(L.a-a))*Math.min(1,p*5);d=19+46*heroOf(e).range/74*Math.sin(Math.PI*p);fw=0}}
    return{x:e.x+Math.cos(a)*d+c*fw,y:e.y+Math.sin(a)*d+sn*fw}});
  const orb=(h,col,k=1)=>{ctx.fillStyle='#120d20';ctx.beginPath();ctx.arc(h.x,h.y,8*k,0,7);ctx.fill();ctx.fillStyle=col;ctx.beginPath();ctx.arc(h.x,h.y,5.5*k,0,7);ctx.fill();ctx.fillStyle='rgba(255,255,255,.55)';ctx.fillRect(h.x-3,h.y-3,2,2)};
  const ninja=e.hero==='ninja',brute=e.hero==='brute',trapper=e.hero==='trapper',webber=e.hero==='webber',support=e.hero==='support',thor=e.hero==='thor',arch=e.hero==='archeon',dms=arch?drawMs(e,now):0;
  if(webber&&e.chaosAt>now)chaosRaysFx(e,now);
  if(ninja){const L=e.lunge,p=L?(now-L.born)/(heroOf(e).swingMs||180):2;
    ctx.fillStyle='#ff4b5e';const wob=Math.sin(now/90)*3;ctx.save();ctx.translate(e.x,e.y);ctx.rotate(f);ctx.fillRect(-27,-6+wob,14,4);ctx.fillRect(-23,2-wob,10,4);ctx.restore();
    hands.forEach(h=>{ctx.fillStyle='#120d20';ctx.beginPath();ctx.arc(h.x,h.y,8,0,7);ctx.fill();ctx.fillStyle='#3d4478';ctx.beginPath();ctx.arc(h.x,h.y,5.5,0,7);ctx.fill();ctx.fillStyle='rgba(255,255,255,.55)';ctx.fillRect(h.x-3,h.y-3,2,2)});
    if(p>=0&&p<1){ // KICK: the leg swings out from the hip with a bent knee, boot snaps forward
      const ext=Math.sin(Math.PI*p),reach=16+(HERO.range-8)*ext,px=-sn,py=c,hx=e.x+px*7,hy=e.y+py*7,fx=e.x+c*reach+px*3,fy=e.y+sn*reach+py*3,bend=(1-ext)*16+4,kx=(hx+fx)/2+px*bend,ky=(hy+fy)/2+py*bend;
      ctx.lineCap='round';ctx.lineJoin='round';
      for(const[w,col]of[[13,'#120d20'],[8,'#2e3358']]){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(kx,ky);ctx.lineTo(fx,fy);ctx.stroke()}
      ctx.lineCap='butt';ctx.save();ctx.translate(fx,fy);ctx.rotate(f);
      ctx.fillStyle='#120d20';ctx.beginPath();ctx.roundRect(-6,-9,21,18,4);ctx.fill();ctx.fillStyle='#ff4b5e';ctx.beginPath();ctx.roundRect(-4,-7,17,14,3);ctx.fill();
      ctx.fillStyle='#fff';ctx.fillRect(9,-7,3,14);ctx.fillStyle='rgba(255,255,255,.5)';ctx.fillRect(-2,-5,6,2);ctx.restore()}}
  else{if(thor&&e.jh)thorHold(e,now,f,hands);if(trapper)spear(ctx,hands[1],f);if(support)staff(ctx,hands[1],f);if(webber)hands.forEach(h=>spoolHand(ctx,h));else if(!arch)hands.forEach(h=>orb(h,brute?'#8a90ab':trapper?'#c9a15a':support?'#f2e6ee':dm?'#9a6a3a':'#f2c199',brute?1.3:1))}
  if(brute){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(f);bruteBody(ctx);ctx.restore()}else if(thor){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(f);thorBody(ctx);ctx.restore()}else if(trapper){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(f);trapperBody(ctx);ctx.restore()}else if(webber){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(f);webberBody(ctx);ctx.restore()}else if(arch){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(f);archeonBody(ctx);ctx.restore()}else if(support){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(f);supportBody(ctx);ctx.restore()}else{ctx.fillStyle='#120d20';ctx.beginPath();ctx.arc(e.x,e.y,17,0,7);ctx.fill();
  ctx.fillStyle=dm?'#e0b15a':(e.col||'#4cc9ff');ctx.beginPath();ctx.arc(e.x,e.y,14,0,7);ctx.fill();
  ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();ctx.arc(e.x,e.y,14,Math.PI*.15,Math.PI*.85);ctx.arc(e.x,e.y,9,Math.PI*.85,Math.PI*.15,true);ctx.fill();
  if(dm){ctx.strokeStyle='#d94b4b';ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.x,e.y,9,0,7);ctx.stroke();ctx.fillStyle='#d94b4b';ctx.beginPath();ctx.arc(e.x,e.y,3.5,0,7);ctx.fill()}
  else if(ninja){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(f);
    ctx.fillStyle='#f2c199';ctx.fillRect(4,-6,9,12);ctx.fillStyle='#120d20';ctx.fillRect(9,-4.5,2.5,3);ctx.fillRect(9,1.5,2.5,3);
    ctx.fillStyle='#ff4b5e';ctx.fillRect(-3,-13.5,5,27);ctx.restore()}
  else{
    ctx.fillStyle='#4b3a7a';ctx.beginPath();ctx.arc(e.x+c*2,e.y+sn*2,10,0,7);ctx.fill();
    ctx.fillStyle='#2b2145';ctx.beginPath();ctx.arc(e.x+c*5,e.y+sn*5,6.5,0,7);ctx.fill();
    ctx.fillStyle='#fff';for(const o of[-.55,.55]){ctx.beginPath();ctx.arc(e.x+Math.cos(f+o)*8,e.y+Math.sin(f+o)*8,1.8,0,7);ctx.fill()}}
  }
  if(arch){archeonGear(ctx,e.x,e.y,f,dms);drawMeterFx(e,dms)}if(e.burn)burnFx(e,now);if(e.slow)slowMark(e,now);
  if(e.rootEnd>now){ctx.strokeStyle='#8be05a';ctx.lineWidth=4;ctx.setLineDash([6,5]);ctx.beginPath();ctx.arc(e.x,e.y,26+Math.sin(now/60)*1.5,0,7);ctx.stroke();ctx.setLineDash([]);ctx.font='bold 11px ui-monospace,monospace';ctx.textAlign='center';ctx.fillStyle='#8be05a';ctx.fillText('ROOTED',e.x,e.y+42)}
  ctx.fillStyle='#120d20';ctx.fillRect(e.x-22,e.y-40,44,7);ctx.fillStyle=e.clone?'#7df9ff':e.team===me.team?'#6dff8a':'#ff6b5e';ctx.fillRect(e.x-21,e.y-39,42*e.hp/(e.mhp||100),5);
  ctx.font='bold 12px ui-monospace,monospace';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#120d20';ctx.fillStyle='#fff';ctx.strokeText(e.n,e.x,e.y-45);ctx.fillText(e.n,e.x,e.y-45)}
function wedge(x,y,a,r,c){const ha=heroOf(me||{}).halfArc;ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r,a-ha,a+ha);ctx.closePath();ctx.fill()}

function iconJavelin(h,br,col){ctx.save();ctx.translate(h.x,h.y);ctx.rotate(-.75);ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=br*.11;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-br*.55,0);ctx.lineTo(br*.3,0);ctx.stroke();ctx.beginPath();ctx.moveTo(br*.66,0);ctx.lineTo(br*.28,-br*.17);ctx.lineTo(br*.28,br*.17);ctx.closePath();ctx.fill();ctx.restore();ctx.lineCap='butt'}
function iconPlus(h,br,col,ring){ctx.fillStyle=col;if(ring){ctx.strokeStyle=col;ctx.lineWidth=3;ctx.beginPath();ctx.arc(h.x,h.y,br*.5,0,7);ctx.stroke()}ctx.fillRect(h.x-br*.09,h.y-br*.32,br*.18,br*.64);ctx.fillRect(h.x-br*.32,h.y-br*.09,br*.64,br*.18)}
function iconTrap(h,br){ctx.beginPath();for(let i=0;i<16;i++){const an=i*Math.PI/8,rr=i%2?br*.3:br*.46;ctx.lineTo(h.x+Math.cos(an)*rr,h.y+Math.sin(an)*rr)}ctx.closePath();ctx.fill();ctx.fillStyle='rgba(20,15,40,.7)';ctx.beginPath();ctx.arc(h.x,h.y,br*.17,0,7);ctx.fill()}
function iconBomb(h,br){ctx.fillStyle='#2e3358';ctx.strokeStyle='#e8eefc';ctx.lineWidth=2;ctx.beginPath();ctx.arc(h.x-br*.06,h.y+br*.12,br*.3,0,7);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(h.x+br*.1,h.y-br*.12);ctx.quadraticCurveTo(h.x+br*.22,h.y-br*.34,h.x+br*.36,h.y-br*.3);ctx.stroke();
  ctx.fillStyle='#d6d9e3';for(const[dx,dy,r]of[[.3,-.4,.13],[.48,-.22,.1],[.18,-.55,.1]]){ctx.beginPath();ctx.arc(h.x+dx*br,h.y+dy*br,r*br,0,7);ctx.fill()}}
function iconStomp(h,br,col){ctx.fillStyle=col;ctx.fillRect(h.x-br*.09,h.y-br*.46,br*.18,br*.4);ctx.beginPath();ctx.moveTo(h.x-br*.3,h.y-br*.08);ctx.lineTo(h.x+br*.3,h.y-br*.08);ctx.lineTo(h.x,h.y+br*.26);ctx.closePath();ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(h.x-br*.46,h.y+br*.38);ctx.lineTo(h.x+br*.46,h.y+br*.38);ctx.moveTo(h.x-br*.4,h.y+br*.22);ctx.lineTo(h.x-br*.5,h.y+br*.32);ctx.moveTo(h.x+br*.4,h.y+br*.22);ctx.lineTo(h.x+br*.5,h.y+br*.32);ctx.stroke()}
function drawSpear(p,now){if(p.kind===11){webLineFx(p,now);return}if(p.kind>=6){arrowFx(p,now);return}if(p.kind>=4){thorFlight(p,now);return}if(p.kind===3){ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='rgba(120,255,160,.3)';ctx.beginPath();ctx.arc(0,0,16+2*Math.sin(now/70),0,7);ctx.fill();ctx.fillStyle='#120d20';ctx.beginPath();ctx.arc(0,0,10,0,7);ctx.fill();ctx.fillStyle='#8dffb0';ctx.beginPath();ctx.arc(0,0,8,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(-1.5,-5,3,10);ctx.fillRect(-5,-1.5,10,3);ctx.restore();return}const big=p.kind===1,L=big?46:34;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.lineCap='round';
  ctx.strokeStyle='rgba(220,240,255,.35)';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-L-18,0);ctx.lineTo(-L,0);ctx.stroke();
  ctx.strokeStyle='#120d20';ctx.lineWidth=big?8:6;ctx.beginPath();ctx.moveTo(-L,0);ctx.lineTo(8,0);ctx.stroke();ctx.strokeStyle=big?'#c9a15a':'#b7c27a';ctx.lineWidth=big?4:3;ctx.beginPath();ctx.moveTo(-L,0);ctx.lineTo(8,0);ctx.stroke();
  ctx.fillStyle='#120d20';ctx.beginPath();ctx.moveTo(big?24:20,0);ctx.lineTo(4,big?-8:-6);ctx.lineTo(4,big?8:6);ctx.closePath();ctx.fill();ctx.fillStyle='#e8eefc';ctx.beginPath();ctx.moveTo(big?20:17,0);ctx.lineTo(7,big?-5:-4);ctx.lineTo(7,big?5:4);ctx.closePath();ctx.fill();ctx.restore();ctx.lineCap='butt'}
function drawSticks(){const r=stickRadius(),dpr=canvas.width/innerWidth;ctx.setTransform(dpr,0,0,dpr,0,0);
  {const h=abilHome(),br=abilR(),s=sticks.abil,on=s.id!==null,hd=heroOf(me||{}),cd=abCd/hd.ab.cooldown;
    ctx.lineWidth=3;ctx.fillStyle=on?'rgba(120,220,255,.35)':'rgba(20,15,40,.28)';ctx.strokeStyle='rgba(255,255,255,.55)';ctx.beginPath();ctx.arc(h.x,h.y,br,0,7);ctx.fill();ctx.stroke();
    if(cd>0){ctx.fillStyle='rgba(20,15,40,.6)';ctx.beginPath();ctx.moveTo(h.x,h.y);ctx.arc(h.x,h.y,br-2,-Math.PI/2,-Math.PI/2+2*Math.PI*cd);ctx.closePath();ctx.fill()}
    ctx.fillStyle=cd>0?'rgba(200,200,210,.7)':'#e8eefc';if(me&&me.hero==='brute'){ctx.save();ctx.translate(h.x,h.y);for(const o of[-.28,.12]){ctx.beginPath();ctx.moveTo(br*(o-.15),-br*.35);ctx.lineTo(br*(o+.2),0);ctx.lineTo(br*(o-.15),br*.35);ctx.lineTo(br*(o-.02),0);ctx.closePath();ctx.fill()}ctx.restore()}
    else if(me&&me.hero==='thor'){iconHammer(h,br,ctx.fillStyle,-.6)}
    else if(me&&me.hero==='trapper'){iconJavelin(h,br,ctx.fillStyle)}
    else if(me&&me.hero==='archeon'){iconFire(h,br,ctx.fillStyle)}
    else if(me&&me.hero==='webber'){iconWebLine(h,br,ctx.fillStyle)}
    else if(me&&me.hero==='support'){const col=ctx.fillStyle;ctx.beginPath();ctx.arc(h.x,h.y,br*.46,0,7);ctx.fill();iconPlus(h,br*.9,'rgba(20,15,40,.8)',false)}
    else{ctx.save();ctx.translate(h.x,h.y);ctx.rotate(.4);ctx.beginPath();for(let i=0;i<8;i++){const r=i%2?br*.13:br*.42,an=i*Math.PI/4;ctx.lineTo(Math.cos(an)*r,Math.sin(an)*r)}ctx.closePath();ctx.fill();ctx.restore()}
    const nojav=me&&(me.hero==='trapper'||me.hero==='thor')&&!jv;if(nojav){ctx.fillStyle='rgba(20,15,40,.55)';ctx.beginPath();ctx.arc(h.x,h.y,br-2,0,7);ctx.fill();ctx.strokeStyle='rgba(255,120,100,.9)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(h.x-br*.5,h.y+br*.5);ctx.lineTo(h.x+br*.5,h.y-br*.5);ctx.stroke()}
    ctx.fillStyle=nojav?'#ffb0a0':'#fff';ctx.font='bold 11px ui-monospace,monospace';ctx.textAlign='center';ctx.fillText(nojav?(me.hero==='thor'?'NO HAMMER':'PICK UP'):cd>0?abCd.toFixed(1):hd.ab.label,h.x,h.y-br-8);
    if(on){ctx.lineWidth=3;ctx.strokeStyle='rgba(120,220,255,.8)';ctx.beginPath();ctx.arc(s.ox,s.oy,r,0,7);ctx.stroke();ctx.fillStyle='rgba(120,220,255,.85)';ctx.beginPath();ctx.arc(s.ox+s.x*r,s.oy+s.y*r,r*.3,0,7);ctx.fill()}}
  {const h=ab2Home(),br=ab2R(),hd=heroOf(me||{}),a2=hd.ab2||{cooldown:1,label:''},cd=abCd2/a2.cooldown;
    ctx.lineWidth=3;ctx.fillStyle='rgba(20,15,40,.28)';ctx.strokeStyle='rgba(255,255,255,.55)';ctx.beginPath();ctx.arc(h.x,h.y,br,0,7);ctx.fill();ctx.stroke();
    if(cd>0){ctx.fillStyle='rgba(20,15,40,.6)';ctx.beginPath();ctx.moveTo(h.x,h.y);ctx.arc(h.x,h.y,br-2,-Math.PI/2,-Math.PI/2+2*Math.PI*cd);ctx.closePath();ctx.fill()}
    ctx.fillStyle=cd>0?'rgba(200,200,210,.7)':'#e8eefc';if(me&&me.hero==='brute')iconStomp(h,br,ctx.fillStyle);else if(me&&me.hero==='thor')iconRecall(h,br,ctx.fillStyle);else if(me&&me.hero==='trapper')iconTrap(h,br);else if(me&&me.hero==='archeon')iconDash(h,br,ctx.fillStyle);else if(me&&me.hero==='webber')iconWebZone(h,br,ctx.fillStyle);else if(me&&me.hero==='support')iconPlus(h,br,ctx.fillStyle,true);else iconBomb(h,br);
    ctx.fillStyle='#fff';ctx.font='bold 11px ui-monospace,monospace';ctx.textAlign='center';ctx.fillText(cd>0?abCd2.toFixed(1):a2.label,h.x,h.y-br-8)}
  {const h=ultHome(),br=ultR(),ready=ult>=100&&!clone,pulse=ready?.5+.5*Math.sin(performance.now()/180):0;
    ctx.lineWidth=3;ctx.fillStyle=ready?`rgba(255,212,71,${.35+.25*pulse})`:'rgba(20,15,40,.4)';ctx.strokeStyle=ready?'#ffd447':'rgba(255,255,255,.55)';ctx.beginPath();ctx.arc(h.x,h.y,br,0,7);ctx.fill();ctx.stroke();
    if(!ready){ctx.strokeStyle=clone?'#7df9ff':'#c9a93a';ctx.lineWidth=5;ctx.beginPath();ctx.arc(h.x,h.y,br-4,-Math.PI/2,-Math.PI/2+2*Math.PI*(clone?clamp((clone.until-performance.now())/ULT.duration,0,1):ult/100));ctx.stroke()}
    if(me&&me.hero==='brute'){ctx.strokeStyle='#ffe0b0';ctx.lineWidth=3;for(const k of[.2,.37,.54]){ctx.beginPath();ctx.arc(h.x,h.y,br*k,0,7);ctx.stroke()}ctx.fillStyle='#c8672c';ctx.beginPath();ctx.arc(h.x,h.y,br*.1,0,7);ctx.fill()}
    else if(me&&me.hero==='thor'){ctx.fillStyle='#ffe55c';ctx.beginPath();ctx.moveTo(h.x+br*.1,h.y-br*.55);ctx.lineTo(h.x-br*.3,h.y+br*.05);ctx.lineTo(h.x-br*.02,h.y+br*.05);ctx.lineTo(h.x-br*.15,h.y+br*.55);ctx.lineTo(h.x+br*.32,h.y-br*.1);ctx.lineTo(h.x+br*.04,h.y-br*.1);ctx.closePath();ctx.fill()}
    else if(me&&me.hero==='trapper'){ctx.save();ctx.translate(h.x,h.y+br*.32);ctx.strokeStyle='#9ec45a';ctx.fillStyle='#9ec45a';ctx.lineWidth=br*.07;ctx.lineCap='round';for(let i=0;i<5;i++){const an=-Math.PI/2+(i-2)*.3;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(an)*br*.62,Math.sin(an)*br*.62);ctx.stroke();ctx.beginPath();ctx.moveTo(Math.cos(an)*br*.84,Math.sin(an)*br*.84);ctx.lineTo(Math.cos(an-.16)*br*.55,Math.sin(an-.16)*br*.55);ctx.lineTo(Math.cos(an+.16)*br*.55,Math.sin(an+.16)*br*.55);ctx.closePath();ctx.fill()}ctx.restore();ctx.lineCap='butt'}
    else if(me&&me.hero==='archeon'){iconTitan(h,br)}
    else if(me&&me.hero==='webber'){iconChaos(h,br)}
    else if(me&&me.hero==='support'){ctx.fillStyle='#ff9ac8';ctx.beginPath();ctx.moveTo(h.x,h.y+br*.5);ctx.bezierCurveTo(h.x-br*.8,h.y-br*.05,h.x-br*.35,h.y-br*.6,h.x,h.y-br*.2);ctx.bezierCurveTo(h.x+br*.35,h.y-br*.6,h.x+br*.8,h.y-br*.05,h.x,h.y+br*.5);ctx.fill();iconPlus({x:h.x,y:h.y+br*.02},br*.7,'#fff',false)}
    else for(const[dx,a]of[[-br*.2,1],[br*.2,.55]]){ctx.globalAlpha=a;ctx.fillStyle='#2e3358';ctx.strokeStyle='#120d20';ctx.lineWidth=2;ctx.beginPath();ctx.arc(h.x+dx,h.y,br*.34,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#ff4b5e';ctx.fillRect(h.x+dx-br*.3,h.y-br*.13,br*.6,br*.1);ctx.fillStyle='#f2c199';ctx.fillRect(h.x+dx-br*.2,h.y-br*.03,br*.4,br*.1)}ctx.globalAlpha=1;
    ctx.fillStyle='#fff';ctx.font='bold 11px ui-monospace,monospace';ctx.textAlign='center';ctx.fillText(clone?Math.max(0,(clone.until-performance.now())/1000).toFixed(1)+'s':ready?heroOf(me||{}).ult.label:Math.floor(ult)+'%',h.x,h.y-br-8)}
  for(const[name,home]of[['move',moveHome()],['aim',aimHome()]]){const s=sticks[name],on=s.id!==null,x=on?s.ox:home.x,y=on?s.oy:home.y;
    ctx.lineWidth=3;ctx.fillStyle='rgba(20,15,40,.28)';ctx.strokeStyle='rgba(255,255,255,.55)';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.stroke();
    if(name==='move'){ctx.setLineDash([4,6]);ctx.beginPath();ctx.arc(x,y,r*WALK_THRESHOLD,0,7);ctx.stroke();ctx.setLineDash([])}
    ctx.fillStyle=name==='aim'?(cooldown?'rgba(150,140,160,.8)':'rgba(255,93,143,.85)'):'rgba(255,255,255,.8)';ctx.beginPath();ctx.arc(x+s.x*r,y+s.y*r,r*.4,0,7);ctx.fill();
    ctx.fillStyle='#fff';ctx.font='bold 11px ui-monospace,monospace';ctx.textAlign='center';const m=Math.hypot(s.x,s.y);
    ctx.fillText(name==='aim'?'ATTACK':m>=WALK_THRESHOLD?'RUN':m>=DEADZONE?'WALK':'MOVE',x,y-r-8)}}
let last=performance.now(),acc=0;
function frame(now){requestAnimationFrame(frame);acc=Math.min(acc+(now-last)/1000,DT*5);last=now;
  if(!running)return;while(acc>=DT){acc-=DT;tick(now);if(!running)return}if(!me||!prevMe)return;
  for(const b of bots)if(b.d){const k=Math.min(1,(now-b.t0)/b.d);b.x=b.ax+(b.bx-b.ax)*k;b.y=b.ay+(b.by-b.ay)*k;b.f=b.af+Math.atan2(Math.sin(b.bf-b.af),Math.cos(b.bf-b.af))*k}
  for(const p of projs){const k=clamp((now-p.rt)/1000,0,.07)*(p.kind===4?THOR.speed:p.kind===5?THOR.rspeed:p.kind===1?JAV.speed:p.kind===2?VOLLEY.speed:p.kind===3?HEAL.speed:p.kind>=6&&p.kind<=8?ARCH.lv[p.kind-6].speed:p.kind===9?FIRE.speed:p.kind===10?BIG.speed:ABIL.speed);p.x=p.bx+Math.cos(p.a)*k;p.y=p.by+Math.sin(p.a)*k}
  if(bannerUntil&&now>bannerUntil){bannerUntil=0;$('banner').textContent=''}
  const a=acc/DT,self={...me,x:prevMe.x+(me.x-prevMe.x)*a,y:prevMe.y+(me.y-prevMe.y)*a};
  const[mvx,mvy]=moveVector(),mag=Math.hypot(mvx,mvy);self.m=mag>=WALK_THRESHOLD?'run':mag>=DEADZONE?'walk':'idle';
  {const tgt=(lunge&&now-lunge.born<(heroOf(me).swingMs||180)+80)?lunge.a:me.f,dd=Math.atan2(Math.sin(tgt-vf),Math.cos(tgt-vf));vf+=dd*(1-Math.exp(-Math.min(.05,(now-vlast)/1000)*20));vlast=now;self.f=vf}
  const sc=worldScale(),vw=innerWidth/sc,vh=innerHeight/sc,axis=(p,v,s)=>v>=s?(s-v)/2:Math.max(0,Math.min(s-v,p-v/2));
  const foc=me.hp>0?self:(bots.find(b=>b.team===me.team&&b.hp>0&&!b.clone)||self); // dead: spectate a teammate
  cam={x:axis(foc.x,vw,MAP_W),y:axis(foc.y,vh,MAP_H),scale:sc};
  const k=sc*canvas.width/innerWidth;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#171329';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.setTransform(k,0,0,k,-cam.x*k,-cam.y*k);ctx.imageSmoothingEnabled=false;ctx.drawImage(ground,0,0,MAP_W,MAP_H);ctx.drawImage(bushes,0,0,MAP_W,MAP_H);refreshWalls();ctx.drawImage(wallLayer,0,0,MAP_W,MAP_H);drawProps(ctx,LIVE,now);
  if(sticks.aim.id!==null&&Math.hypot(sticks.aim.x,sticks.aim.y)>.3){const aa=Math.atan2(sticks.aim.y,sticks.aim.x);if(me.hero==='archeon')archeonAim(self,aa,now);else wedge(self.x,self.y,aa,heroOf(me).range+RADIUS,'rgba(255,255,255,.28)')}
  if(sticks.abil.id!==null&&Math.hypot(sticks.abil.x,sticks.abil.y)>.3){const a=Math.atan2(sticks.abil.y,sticks.abil.x);ctx.strokeStyle='rgba(120,220,255,.6)';ctx.lineWidth=4;ctx.setLineDash([10,8]);ctx.beginPath();ctx.moveTo(self.x+Math.cos(a)*24,self.y+Math.sin(a)*24);ctx.lineTo(self.x+Math.cos(a)*heroOf(me).ab.range,self.y+Math.sin(a)*heroOf(me).ab.range);ctx.stroke();ctx.setLineDash([])}
  for(const g of gasList){if(g.web){drawWebZone(g,now);continue}if(g.smoke){drawSmoke(g,now);continue}const R=g.heal?MEND.radius:GAS.radius,LF=g.heal?MEND.life:GAS.life,life=clamp((g.end-now)/LF,0,1),al=Math.min(1,life*4),c1=g.heal?'#ff9ac8':'#8fe05a',c2=g.heal?'#ffd1e6':'#b6f08a',c3=g.heal?'#ff6fae':'#6fc23e';ctx.save();ctx.globalAlpha=.34*al;ctx.fillStyle=c1;ctx.beginPath();ctx.arc(g.x,g.y,R,0,7);ctx.fill();ctx.globalAlpha=.4*al;
    for(let i=0;i<7;i++){const an=i*.9+now/900*(i%2?1:-1),r=R*(.25+.5*((i*37)%10)/10);ctx.fillStyle=i%2?c2:c3;ctx.beginPath();ctx.arc(g.x+Math.cos(an)*r,g.y+Math.sin(an)*r,(g.heal?10:22)+6*Math.sin(now/300+i),0,7);ctx.fill()}
    if(g.heal){ctx.globalAlpha=.8*al;ctx.fillStyle='#fff';for(let i=0;i<4;i++){const an=i*1.57+now/1200,r=R*.55,x=g.x+Math.cos(an)*r,y=g.y+Math.sin(an)*r-((now/20+i*30)%24);ctx.fillRect(x-1.5,y-5,3,10);ctx.fillRect(x-5,y-1.5,10,3)}}
    ctx.globalAlpha=.75*al;ctx.strokeStyle=c3;ctx.lineWidth=3;ctx.setLineDash([8,8]);ctx.beginPath();ctx.arc(g.x,g.y,R,0,7);ctx.stroke();ctx.setLineDash([]);ctx.restore()}
  for(const j of javs){if(j.h){const gp=.75+.25*Math.sin(now/260);ctx.fillStyle=`rgba(80,150,255,${.16*gp})`;ctx.beginPath();ctx.arc(j.x,j.y,34,0,7);ctx.fill();ctx.strokeStyle=`rgba(150,210,255,${.5*gp})`;ctx.lineWidth=2;ctx.beginPath();ctx.arc(j.x,j.y,28+3*gp,0,7);ctx.stroke();ctx.save();ctx.translate(j.x,j.y);ctx.rotate(j.a);hammerArt(ctx,{x:-22,y:0},0,.8);ctx.restore();continue}ctx.save();ctx.translate(j.x,j.y);ctx.rotate(j.a);ctx.lineCap='round';ctx.strokeStyle='#120d20';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-32,0);ctx.lineTo(18,0);ctx.stroke();ctx.strokeStyle='#c9a15a';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-32,0);ctx.lineTo(18,0);ctx.stroke();
    ctx.fillStyle='#120d20';ctx.beginPath();ctx.moveTo(34,0);ctx.lineTo(14,-9);ctx.lineTo(14,9);ctx.closePath();ctx.fill();ctx.fillStyle='#e8eefc';ctx.beginPath();ctx.moveTo(30,0);ctx.lineTo(17,-5);ctx.lineTo(17,5);ctx.closePath();ctx.fill();ctx.restore();
    if(j.own===myId){ctx.strokeStyle=`rgba(158,196,90,${.55+.35*Math.sin(now/160)})`;ctx.lineWidth=3;ctx.setLineDash([6,6]);ctx.beginPath();ctx.arc(j.x,j.y,JAV.pick+RADIUS,0,7);ctx.stroke();ctx.setLineDash([])}}
  for(const t of traps){ctx.save();ctx.globalAlpha=t.arm?.4+.15*Math.sin(now/90):.95;trapShape(ctx,t.x,t.y,TRAP.radius*.62,'#aeb4cc');ctx.restore()}
  const ents=[[self,true,false],...bots.map(b=>[b,b.team===me.team,false])].sort((p,q)=>p[0].y-q[0].y);
  ents.forEach(([e,m,d])=>drawEntity(e,now,m,d));
  ctx.globalAlpha=.35;ctx.drawImage(bushes,0,0,MAP_W,MAP_H);ctx.globalAlpha=1;
  ents.forEach(([e,m,d])=>{if(e.hp>0&&inBush(e)&&e.revealUntil>now&&(m||seenByMe(e,now)))drawEntityRaw(e,now,m,d)});
  for(const c of bots)if(c.clone&&c.hp>0){const f=clamp((c.until-now)/ULT.duration,0,1);ctx.strokeStyle='rgba(125,249,255,.9)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(c.x,c.y,31,-Math.PI/2,-Math.PI/2+2*Math.PI*f);ctx.stroke()}
  for(const b of bots)if(b.hp>0&&b.windAt){const p=1-(b.windAt-now)/BOTK.wind;ctx.strokeStyle=`rgba(255,70,70,${.5+.5*p})`;ctx.lineWidth=3;ctx.beginPath();ctx.arc(b.x,b.y,28+10*p,0,7);ctx.stroke();ctx.font='bold 22px ui-monospace,monospace';ctx.textAlign='center';ctx.fillStyle='#ff5555';ctx.fillText('!',b.x,b.y-58)}
  for(const p of projs){if(p.kind){drawSpear(p,now);continue}ctx.strokeStyle='rgba(220,240,255,.45)';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(p.x-Math.cos(p.a)*22,p.y-Math.sin(p.a)*22);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.lineCap='butt';
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(now/45);ctx.beginPath();for(let i=0;i<8;i++){const r=i%2?3.5:10,an=i*Math.PI/4;ctx.lineTo(Math.cos(an)*r,Math.sin(an)*r)}ctx.closePath();ctx.fillStyle='#e8eefc';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#120d20';ctx.stroke();ctx.fillStyle='#120d20';ctx.beginPath();ctx.arc(0,0,2,0,7);ctx.fill();ctx.restore()}
  drawThorTrails(now);
  effects=effects.filter(f=>now-f.born<f.life);
  for(const f of effects){const p=(now-f.born)/f.life;
    if(f.e==='swing'&&f.sw){thorSwingFx(f,now,p)}else if(f.e==='swing'&&f.o&&f.o.hero==='webber'){if(f.o.team!==me.team&&!seenByMe(f.o,now))continue;webPunchFx(f,p)}else if(f.e==='swing'){if(f.o&&f.o.team!==me.team&&!seenByMe(f.o,now))continue;const o=f.o||self,hh=heroOf(o);const e=1-(1-p)*(1-p),H=hh.halfArc,RG=hh.range/74,head=f.a-H+2*H*e,r=(50+26*e)*RG;
      wedge(o.x,o.y,f.a,(45+30*p)*RG,`rgba(255,255,255,${.18*(1-p)})`);
      ctx.lineCap='round';ctx.strokeStyle=`rgba(255,255,255,${1-p})`;ctx.lineWidth=11*(1-p)+2;ctx.beginPath();ctx.arc(o.x,o.y,r,Math.max(f.a-H,head-1.1),head);ctx.stroke();
      ctx.strokeStyle=`rgba(120,220,255,${.8*(1-p)})`;ctx.lineWidth=4*(1-p)+1;ctx.beginPath();ctx.arc(o.x,o.y,r+7,Math.max(f.a-H,head-.8),head);ctx.stroke();ctx.lineCap='butt'}
    else if(f.e==='dash'){const q=Math.min(1,p*3+.2);ctx.lineCap='round';for(let i=-1;i<=1;i++){const px=-Math.sin(f.a)*i*10,py=Math.cos(f.a)*i*10;ctx.strokeStyle=`rgba(255,214,150,${.8*(1-p)})`;ctx.lineWidth=5*(1-p)+1;ctx.beginPath();ctx.moveTo(f.x+px,f.y+py);ctx.lineTo(f.x+px+Math.cos(f.a)*CHARGE.dist*q,f.y+py+Math.sin(f.a)*CHARGE.dist*q);ctx.stroke()}ctx.lineCap='butt'}
    else if(f.e==='quake'){for(let i=0;i<3;i++){const q=clamp(p*1.3-i*.12,0,1);if(q<=0)continue;ctx.strokeStyle=`rgba(255,190,100,${.9*(1-q)})`;ctx.lineWidth=8*(1-q)+2;ctx.beginPath();ctx.arc(f.x,f.y,f.r*q,0,7);ctx.stroke()}ctx.fillStyle=`rgba(200,140,70,${.22*(1-p)})`;ctx.beginPath();ctx.arc(f.x,f.y,f.r*Math.min(1,p*2),0,7);ctx.fill()}
    else if(f.e==='snare'){ctx.strokeStyle=`rgba(150,255,110,${.95*(1-p)})`;ctx.lineWidth=6*(1-p)+1;ctx.beginPath();ctx.arc(f.x,f.y,50*(1-p)+8,0,7);ctx.stroke();ctx.save();ctx.globalAlpha=1-p;trapShape(ctx,f.x,f.y,22,'#e0e4f4');ctx.restore()}
    else if(f.e==='bolt'){boltFx(f,p)}
    else if(f.e==='webpull'){webPullFx(f,now,p)}else if(f.e==='webkick'){webKickFx(f,now,p)}else if(f.e==='webshot'){webShotFx(f,p)}else if(f.e==='webhit'){webHitFx(f,p)}
    else if(f.e==='ultch'){ultChargeFx(f,now,p)}
    else if(f.e==='thunder'){thunderFx(f,p)}
    else if(f.e==='zap'){zapFx(f,p)}
    else if(f.e==='gasburst'){ctx.fillStyle=`rgba(200,203,214,${.5*(1-p)})`;ctx.beginPath();ctx.arc(f.x,f.y,GAS.radius*Math.min(1,p*2.2+.15),0,7);ctx.fill();ctx.strokeStyle=`rgba(160,164,178,${1-p})`;ctx.lineWidth=5*(1-p)+1;ctx.beginPath();ctx.arc(f.x,f.y,GAS.radius*Math.min(1,p*2.2+.15),0,7);ctx.stroke()}
    else if(f.e==='healnum'){ctx.font='bold 20px ui-monospace,monospace';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#120d20';ctx.fillStyle='#7dffa0';ctx.strokeText(`+${f.dmg}`,f.x,f.y-55-25*p);ctx.fillText(`+${f.dmg}`,f.x,f.y-55-25*p)}
    else if(f.e==='mendburst'){ctx.strokeStyle=`rgba(255,150,200,${1-p})`;ctx.lineWidth=6*(1-p)+1;ctx.beginPath();ctx.arc(f.x,f.y,12+MEND.radius*p,0,7);ctx.stroke();ctx.fillStyle=`rgba(255,200,225,${.35*(1-p)})`;ctx.fill()}
    else if(f.e==='stomp'){const q=Math.min(1,p*1.7);ctx.strokeStyle=`rgba(255,190,100,${1-p})`;ctx.lineWidth=8*(1-p)+2;ctx.beginPath();ctx.arc(f.x,f.y,f.r*q,0,7);ctx.stroke();ctx.fillStyle=`rgba(200,140,70,${.25*(1-p)})`;ctx.fill()}
    else if(f.e==='boom'){const q=Math.min(1,p*2);ctx.fillStyle=`rgba(255,${200-120*p|0},60,${.7*(1-p)})`;ctx.beginPath();ctx.arc(f.x,f.y,f.r*(.35+.65*q),0,7);ctx.fill();ctx.fillStyle=`rgba(255,250,220,${.9*(1-q)})`;ctx.beginPath();ctx.arc(f.x,f.y,f.r*.5*(1-p*.5),0,7);ctx.fill();ctx.strokeStyle=`rgba(60,40,30,${.8*(1-p)})`;ctx.lineWidth=6*(1-p)+1;ctx.beginPath();ctx.arc(f.x,f.y,f.r*q,0,7);ctx.stroke()}
    else if(f.e==='brk'){ctx.fillStyle=f.ty===1?'#c48a4c':'#9d99bd';ctx.globalAlpha=1-p;for(let i=0;i<9;i++){const an=i*.7+1,d=10+46*p*(.5+(i%3)*.3);ctx.fillRect(f.x+Math.cos(an)*d-3,f.y+Math.sin(an)*d-3-10*p,6,6)}ctx.globalAlpha=1}
    else if(f.e==='smoke'){for(let i=0;i<7;i++){const an=i*.9+1,r=8+34*p*(.6+(i%3)*.25),x=f.x+Math.cos(an)*r,y=f.y+Math.sin(an)*r-14*p;ctx.fillStyle=`rgba(${i%2?'210,205,235':'150,145,190'},${.55*(1-p)})`;ctx.beginPath();ctx.arc(x,y,10+12*p,0,7);ctx.fill()}}
    else if(f.e==='spark'){ctx.lineCap='round';ctx.strokeStyle=`rgba(255,235,120,${1-p})`;ctx.lineWidth=3*(1-p)+1;
      for(let i=0;i<8;i++){const an=f.a+(i-3.5)*.55,r0=8+18*p,r1=r0+8+10*(1-p);ctx.beginPath();ctx.moveTo(f.x+Math.cos(an)*r0,f.y+Math.sin(an)*r0);ctx.lineTo(f.x+Math.cos(an)*r1,f.y+Math.sin(an)*r1);ctx.stroke()}
      ctx.strokeStyle=`rgba(255,255,255,${.8*(1-p)})`;ctx.lineWidth=2;ctx.beginPath();ctx.arc(f.x,f.y,6+20*p,0,7);ctx.stroke();ctx.lineCap='butt'}
    else{ctx.font='bold 20px ui-monospace,monospace';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#120d20';ctx.fillStyle='#ffd447';ctx.strokeText(`-${f.dmg}`,f.x,f.y-55-25*p);ctx.fillText(`-${f.dmg}`,f.x,f.y-55-25*p)}}
  if(roundFx)drawRoundEnd(now);
  drawSticks();
  if(!bannerUntil)$('banner').textContent=`RED ${score[0]} - ${score[1]} BLUE · you: ${me.team?'BLUE':'RED'}`}
requestAnimationFrame(frame);
