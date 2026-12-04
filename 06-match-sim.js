// ---- match simulation: used by server.js (rooms) and by the offline Practice button, so both play identically ----
const BOTK={cd:.8,wind:280},WIN_SCORE=5,END_MS=4500,SPAWNY=[576,396,756,316,836,246];
const inBush=e=>BUSHES.some(b=>e.x>=b.x&&e.x<=b.x+b.w&&e.y>=b.y&&e.y<=b.y+b.h);
const CELL=32,GW=MAP_W/CELL,GH=MAP_H/CELL;
function blocked(x,y,r){if(x<r||y<r||x>MAP_W-r||y>MAP_H-r)return true;for(const w of LIVE){const dx=x-clamp(x,w.x,w.x+w.w),dy=y-clamp(y,w.y,w.y+w.h);if(dx*dx+dy*dy<r*r)return true}return false}
function hardBlocked(x,y,r){if(x<r||y<r||x>MAP_W-r||y>MAP_H-r)return true;for(const w of LIVE){if(w.ty<2)continue;const dx=x-clamp(x,w.x,w.x+w.w),dy=y-clamp(y,w.y,w.y+w.h);if(dx*dx+dy*dy<r*r)return true}return false} // what the Charge cannot smash: border, water, barrels
const rectNear=(w,x,y,r)=>Math.hypot(x-clamp(x,w.x,w.x+w.w),y-clamp(y,w.y,w.y+w.h))<r;
setMap(0);
const cellOf=(x,y)=>clamp(x/CELL|0,0,GW-1)+clamp(y/CELL|0,0,GH-1)*GW;
function findPath(sx,sy,tx,ty){
  const s=cellOf(sx,sy),g=cellOf(tx,ty),gb=GRID[g],par=new Int16Array(GW*GH).fill(-2);par[s]=-1;const q=[s];
  const near=c=>gb?Math.abs(c%GW-g%GW)<=1&&Math.abs((c/GW|0)-(g/GW|0))<=1:c===g;let end=-1;
  for(let i=0;i<q.length;i++){const c=q[i];if(near(c)){end=c;break}const cx=c%GW,cy=c/GW|0;
    for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=GW||ny>=GH)continue;const n=nx+ny*GW;if(par[n]!==-2||GRID[n])continue;par[n]=c;q.push(n)}}
  if(end<0)return[];const pts=[];for(let c=end;c!==s;c=par[c])pts.push({x:(c%GW)*CELL+CELL/2,y:(c/GW|0)*CELL+CELL/2});return pts.reverse()}
function clearRay(a,b){const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.ceil(d/8);for(let i=1;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,RADIUS))return false;return true}
const turnTo=(b,a,k)=>{b.f+=Math.atan2(Math.sin(a-b.f),Math.cos(a-b.f))*k};
function goTo(b,tx,ty,spd,now){
  let t={x:tx,y:ty};
  if(!clearRay(b,t)){
    if(now>b.pathAt||!b.pgoal||Math.hypot(b.pgoal.x-tx,b.pgoal.y-ty)>40){b.path=findPath(b.x,b.y,tx,ty);b.pgoal={x:tx,y:ty};b.pathAt=now+350}
    while(b.path.length>1&&Math.hypot(b.path[0].x-b.x,b.path[0].y-b.y)<20)b.path.shift();
    if(b.path.length)t=b.path[0];
    for(let i=Math.min(b.path.length-1,8);i>0;i--)if(clearRay(b,b.path[i])){t=b.path[i];break}}
  const dx=t.x-b.x,dy=t.y-b.y,l=Math.hypot(dx,dy);if(l<4){b.m='idle';return l}
  b.m=stepMovement(b,dx/l*spd,dy/l*spd);turnTo(b,Math.atan2(dy,dx),.25);return l}

const spawnPt=(team,i)=>({x:team?MAP_W-112:112,y:SPAWNY[i%6],f:team?Math.PI:0});
// slots: [{id,n,team,ai}]. Humans send input (u.inq) and actions (u.q); AI units are Ninjas too (kick + shuriken + bush speed, no ultimate yet).
class Match{
  constructor(slots){this.t=0;this.units=[];this.proj=[];this.ev=[];this.score=[0,0];this.over=-1;this.done=false;this.pid=0;this.tid=0;this.gid=0;this.jid=0;this.traps=[];this.gas=[];this.javs=[];const si=[0,0];{const o=[...MAPS.keys()];for(let i=o.length;i>1;i--){const j=Math.random()*i|0;[o[i-1],o[j]]=[o[j],o[i-1]]}this.order=o;this.rn=0}
    for(const s of slots)this.units.push({id:s.id,n:s.n,team:s.team,si:si[s.team]++,ai:!!s.ai,hero:Object.hasOwn(HEROES,s.hero)?s.hero:'ninja',ult:0,q:[],inq:[],in:{x:0,y:0},ack:0});
    this.reset()}
  byId(id){return this.units.find(u=>u.id===id)}
  emit(...e){this.ev.push(...e)}
  reset(){this.units=this.units.filter(u=>!u.clone);this.mapI=this.order[this.rn++%this.order.length];setMap(this.mapI);this.walls=WALLS.slice();LIVE=this.walls;this.broken=[];this.fuse=[];this.proj=[];this.traps=[];this.gas=[];this.javs=[];this.resetAt=0;
    for(const u of this.units)Object.assign(u,spawnPt(u.team,u.si),{hp:heroOf(u).hp,mhp:heroOf(u).hp,dash:null,hit:null,rootUntil:0,rooted:false,spinAt:0,chaosAt:0,slowUntil:0,slow:false,m:'idle',cd:0,abCd:0,ab2Cd:0,ultAt:0,jav:1,hist:[],tok:0,drawAt:0,burn:null,hurtAt:-1e9,revealUntil:0,windAt:0,wt:null,seen:-1e9,react:0,lx:0,ly:0,path:[],pathAt:0,pgoal:null,wp:null,strafe:1,stAt:0,stepAcc:0,sp:heroOf(u),q:[],inq:[]})}
  foes(u){return this.units.filter(t=>t.hp>0&&t.team!==u.team)}
  smk(t,team){return this.gas.some(g=>g.smoke&&g.team!==team&&Math.hypot(t.x-g.x,t.y-g.y)<g.r)}
  near(t,x,y,r,src){if(Math.hypot(t.x-x,t.y-y)<r)return t;const h=src&&!src.ai&&src.lag&&t.hist;if(h&&h.length){const p=h[Math.max(0,h.length-1-Math.min(8,Math.round(src.lag*TICK_RATE/1000)))];if(Math.hypot(p.x-x,p.y-y)<r)return p}return null} // lag compensation: also test where the shooter saw the target
  vis(team,t,now){return!(inBush(t)||this.smk(t,team))||t.revealUntil>now||this.units.some(s=>s.hp>0&&s.team===team&&Math.hypot(t.x-s.x,t.y-s.y)<70&&lineOfSight(s,t))}
  inWeb(u){return this.gas.some(g=>g.web&&g.team!==u.team&&Math.hypot(u.x-g.x,u.y-g.y)<g.r)} // standing in an enemy ground web
  blind(u){return this.smk(u,u.team)} // standing in an enemy smoke cloud
  auto(u,range,now){let bd=range,a=u.f;for(const t of this.blind(u)?[]:this.foes(u)){const d=Math.hypot(t.x-u.x,t.y-u.y);if(d<bd&&lineOfSight(u,t)&&this.vis(u.team,t,now)){bd=d;a=Math.atan2(t.y-u.y,t.x-u.x)}}return a}
  kick(u,a,now,dmg=heroOf(u).damage,cd=heroOf(u).cooldown){if(u.cd>0||this.resetAt||u.ultAt||u.spinAt||u.chaosAt)return;const hd=heroOf(u),pun=u.hero==='thor'&&!u.jav;if(pun){dmg=THOR.punch;cd=THOR.punchCd}if(u.hero==='archeon'){this.shoot(u,a,now);return}if(a==='auto')a=this.auto(u,hd.autoAim,now);
    u.f=a;u.revealUntil=now+900;u.cd=cd;this.emit({k:'swing',u:u.id,a,x:u.x,y:u.y,sw:u.hero==='thor'&&!pun?1:0});
    if(hd.windup&&!u.clone&&!pun)u.hit={at:now+hd.windup,a,dmg}; // heavy hitters: the blow lands a moment after the swing starts
    else this.strike(u,a,dmg)}
  arrow(u,a,kind,now){u.f=a;u.revealUntil=now+900;this.proj.push({id:++this.pid,own:u.id,team:u.team,x:u.x+Math.cos(a)*20,y:u.y+Math.sin(a)*20,a,dist:0,kind});this.emit({k:'throw',u:u.id,x:u.x,y:u.y})}
  shoot(u,a,now,lv){if(lv===undefined){const h=u.drawAt?now-u.drawAt:0;lv=h>=ARCH.draw[1]?2:h>=ARCH.draw[0]?1:0}u.drawAt=0; // ARCHEON basic: kinds 6,7,8 = draw level 1,2,3
    if(a==='auto')a=this.auto(u,ARCH.lv[lv].range,now);u.cd=ARCH.cd;this.arrow(u,a,6+lv,now)}
  fireArrow(u,a,now){if(u.abCd>0||this.resetAt)return;if(a==='auto')a=this.auto(u,FIRE.range,now);u.abCd=FIRE.cooldown;this.arrow(u,a,9,now)}
  escape(u,now){if(u.ab2Cd>0||u.dash||u.rooted||this.resetAt)return;u.ab2Cd=DASHCD;u.drawAt=0;u.dash={a:u.f,n:CHARGE.ticks,esc:1};this.emit({k:'dash',u:u.id,x:u.x,y:u.y,a:u.f})}
  burnTick(now){if(this.resetAt)return;for(const u of this.units.slice()){const b=u.burn;if(!b||u.hp<=0||now<b.next)continue;b.next+=FIRE.every;if(--b.n<=0)u.burn=null;this.hurt(u,FIRE.burn,0,this.byId(b.src))}}
  strike(u,a,dmg){const hd=heroOf(u),RG=u.hero==='thor'&&!u.jav?THOR.punchRange:hd.range;
    for(const w of this.walls)if(w.ty===2){const cx=w.x+w.w/2-u.x,cy=w.y+w.h/2-u.y;let df=Math.abs(Math.atan2(cy,cx)-a);if(df>Math.PI)df=2*Math.PI-df;if(Math.hypot(cx,cy)<=RG+RADIUS+8&&df<=hd.halfArc)this.ignite(w,u,BARREL.fuse)} // hitting a barrel lights it
    for(const t of this.foes(u)){const q=this.near(t,u.x,u.y,RG+RADIUS+1e-3,u);if(!q)continue;const cur=Math.atan2(t.y-u.y,t.x-u.x),ok=p=>{let d=Math.abs(Math.atan2(p.y-u.y,p.x-u.x)-a)%(2*Math.PI);if(d>Math.PI)d=2*Math.PI-d;return Math.hypot(p.x-u.x,p.y-u.y)<=RG+RADIUS&&d<=hd.halfArc&&lineOfSight(u,p)};if(ok(t)||(q!==t&&ok(q)))this.hurt(t,dmg,a,u)}}
  throw(u,a,now){if(u.abCd>0||this.resetAt)return;if(a==='auto')a=this.auto(u,ABIL.range,now);
    u.f=a;u.revealUntil=now+900;u.abCd=ABIL.cooldown;this.proj.push({id:++this.pid,own:u.id,team:u.team,x:u.x+Math.cos(a)*20,y:u.y+Math.sin(a)*20,a,dist:0});this.emit({k:'throw',u:u.id,x:u.x,y:u.y})}
  javelin(u,a,now){if(u.abCd>0||!u.jav||this.resetAt)return;if(a==='auto')a=this.auto(u,JAV.range,now); // TRAPPER ability: one javelin, pick it up again
    u.f=a;u.revealUntil=now+900;u.abCd=JAV.cooldown;u.jav=0;this.proj.push({id:++this.pid,own:u.id,team:u.team,x:u.x+Math.cos(a)*20,y:u.y+Math.sin(a)*20,a,dist:0,kind:1});this.emit({k:'throw',u:u.id,x:u.x,y:u.y})}
  hammer(u,a,now){if(u.abCd>0||!u.jav||this.resetAt||u.ultAt||u.spinAt)return; // THOR ability: spin the hammer, then hammerThrow() lets go
    u.spinAt=now+THOR.spin;u.spinA=a;u.hit=null;u.windAt=0;u.abCd=THOR.cooldown;u.revealUntil=now+THOR.spin+900;if(a!=='auto')u.f=a}
  hammerThrow(u,now){u.spinAt=0;const a=u.spinA==='auto'?this.auto(u,THOR.range,now):u.spinA;
    u.f=a;u.revealUntil=now+900;u.jav=0;this.proj.push({id:++this.pid,own:u.id,team:u.team,x:u.x+Math.cos(a)*20,y:u.y+Math.sin(a)*20,a,dist:0,kind:4});this.emit({k:'throw',u:u.id,x:u.x,y:u.y})}
  recall(u,now){if(u.ab2Cd>0||u.jav||this.resetAt||u.ultAt)return; // THOR ability 2: call the hammer back (kind 5 = returning, homes on Thor, hurts everyone it passes)
    let p=this.proj.find(q=>q.own===u.id&&q.kind===4);
    if(!p){const j=this.javs.find(q=>q.own===u.id&&q.h);if(!j)return;this.javs=this.javs.filter(q=>q!==j);p={id:++this.pid,own:u.id,team:u.team,x:j.x,y:j.y,a:j.a,dist:0};this.proj.push(p)}
    p.kind=5;p.hit=[];u.ab2Cd=THOR.recallCd;u.revealUntil=now+900;this.emit({k:'rc',u:u.id,x:u.x,y:u.y})}
  pstat(k){if(k>=6&&k<=8){const L=ARCH.lv[k-6];return{sp:L.speed,dmg:L.dmg,range:L.range,rad:ARCH.radius}}if(k===9)return{sp:FIRE.speed,dmg:FIRE.damage,range:FIRE.range,rad:FIRE.radius};if(k===10)return{sp:BIG.speed,dmg:BIG.damage,range:BIG.range,rad:BIG.radius};return k===11?{sp:WEBT.speed,dmg:0,range:WEBT.range,rad:WEBT.radius}:k===4?{sp:THOR.speed,dmg:THOR.throw,range:THOR.reach,rad:THOR.radius}:k===3?{sp:HEAL.speed,dmg:0,range:HEAL.range,rad:HEAL.radius}:k===1?{sp:JAV.speed,dmg:JAV.damage,range:JAV.range,rad:JAV.radius}:k===2?{sp:VOLLEY.speed,dmg:VOLLEY.damage,range:VOLLEY.range,rad:6}:{sp:ABIL.speed,dmg:ABIL.damage,range:ABIL.range,rad:ABIL.radius}}
  stepProjs(){for(const p of this.proj){const ps=this.pstat(p.kind||0);let ox=p.x,oy=p.y;
      const land=(x,y)=>{if(p.kind===1||p.kind===4)this.javs.push({id:++this.jid,own:p.own,team:p.team,x,y,a:p.a,h:p.kind===4?1:0})};
      if(p.kind===5){const o=this.byId(p.own);if(!o||o.hp<=0){p.dead=1;continue}const dx=o.x-p.x,dy=o.y-p.y;p.a=Math.atan2(dy,dx);
        if(Math.hypot(dx,dy)<RADIUS+16){p.dead=1;o.jav=1;this.emit({k:'pick',u:o.id,x:o.x,y:o.y});continue}
        p.x+=Math.cos(p.a)*THOR.rspeed*DT;p.y+=Math.sin(p.a)*THOR.rspeed*DT;
        for(const t of this.foes(o))if(!p.hit.includes(t.id)&&Math.hypot(t.x-p.x,t.y-p.y)<RADIUS+THOR.radius+4){p.hit.push(t.id);this.hurt(t,THOR.recall,p.a,o)}
        continue}
      for(let i=0;i<4&&!p.dead;i++){ox=p.x;oy=p.y;const st=ps.sp*DT/4;p.x+=Math.cos(p.a)*st;p.y+=Math.sin(p.a)*st;p.dist+=st;
      if(p.kind===10){const o=this.byId(p.own);p.hit=p.hit||[];for(const w of this.walls.slice())if(w.ty<3&&rectNear(w,p.x,p.y,ps.rad)){if(w.ty===2)this.ignite(w,o,BARREL.fuse);else this.breakWall(w)}
        for(const t of this.units.slice())if(t.hp>0&&t.team!==p.team&&!p.hit.includes(t.id)&&Math.hypot(t.x-p.x,t.y-p.y)<RADIUS+ps.rad){p.hit.push(t.id);this.hurt(t,ps.dmg,p.a,o)}
        if(p.x<0||p.y<0||p.x>MAP_W||p.y>MAP_H||p.dist>=ps.range)p.dead=1;continue}
      const hw=this.walls.find(w=>w.ty!==3&&p.x>=w.x&&p.x<=w.x+w.w&&p.y>=w.y&&p.y<=w.y+w.h);if(p.x<0||p.y<0||p.x>MAP_W||p.y>MAP_H||hw){p.dead=1;land(ox,oy);if(p.kind===11)this.webPull(this.byId(p.own),null,ox,oy);if(hw&&hw.ty===2&&p.kind!==11)this.ignite(hw,this.byId(p.own),BARREL.fuse);this.emit({k:'wall',x:ox,y:oy,a:p.a+Math.PI,h:p.kind===4?1:0});break}
      if(p.kind===3){const ally=this.units.find(t=>t.hp>0&&t.team===p.team&&t.id!==p.own&&!t.clone&&t.hp<t.mhp&&Math.hypot(t.x-p.x,t.y-p.y)<RADIUS+ps.rad);
        if(ally){p.dead=1;this.healUnit(ally,HEAL.amount,this.byId(p.own));break}
        if(p.dist>=ps.range){p.dead=1;break}continue}
      if(p.kind===11){const o=this.byId(p.own),h=this.units.find(t=>t.hp>0&&t.team!==p.team&&this.near(t,p.x,p.y,RADIUS+ps.rad,o)); // WEBBER web: first enemy -> pull + kick; a miss just ends
        if(h){p.dead=1;this.webPull(o,h);break}if(p.dist>=ps.range){p.dead=1;break}continue}
      if(p.kind===4){const o4=this.byId(p.own);p.hit=p.hit||[];for(const t of this.units)if(t.hp>0&&t.team!==p.team&&!p.hit.includes(t.id)&&this.near(t,p.x,p.y,RADIUS+ps.rad,o4)){p.hit.push(t.id);this.hurt(t,ps.dmg,p.a,o4);this.emit({k:'zap',x:t.x,y:t.y})} // THOR hammer pierces every enemy, stops only at a wall
        if(p.dist>=ps.range){p.dead=1;land(p.x,p.y);break}continue}
      const hit=this.units.find(t=>t.hp>0&&t.team!==p.team&&this.near(t,p.x,p.y,RADIUS+ps.rad,this.byId(p.own)));
      if(hit){p.dead=1;land(p.x,p.y);this.hurt(hit,ps.dmg,p.a,this.byId(p.own));if(p.kind===9&&hit.hp>0&&!immune(hit))hit.burn={n:FIRE.ticks,next:this.t+FIRE.every,src:p.own};break}
      if(p.dist>=ps.range){p.dead=1;land(p.x,p.y);break}}}
    this.proj=this.proj.filter(p=>!p.dead)}
  healUnit(t,amt,src){const g=Math.min(amt,t.mhp-t.hp);if(g<=0)return;t.hp+=g;if(src&&src.hp>0)src.ult=Math.min(100,src.ult+g*ULT.perDmg);this.emit({k:'heal',x:t.x,y:t.y,d:Math.round(g),t:t.id})}
  healOrb(u,a,now){if(u.abCd>0||this.resetAt)return; // SUPPORT ability
    if(a==='auto'){a=u.f;let bd=1e9,hurt=false;for(const m of this.units){if(m.hp<=0||m.team!==u.team||m.id===u.id||m.clone)continue;const d=Math.hypot(m.x-u.x,m.y-u.y),w=m.hp<m.mhp;if(d>HEAL.range||!lineOfSight(u,m))continue;if((w&&!hurt)||(w===hurt&&d<bd)){hurt=w;bd=d;a=Math.atan2(m.y-u.y,m.x-u.x)}}}
    u.f=a;u.abCd=HEAL.cooldown;this.proj.push({id:++this.pid,own:u.id,team:u.team,x:u.x+Math.cos(a)*20,y:u.y+Math.sin(a)*20,a,dist:0,kind:3});this.emit({k:'throw',u:u.id,x:u.x,y:u.y})}
  mend(u,now){if(u.ab2Cd>0||this.resetAt)return;u.ab2Cd=MEND.cooldown;this.gas.push({id:++this.gid,own:u.id,team:u.team,x:u.x,y:u.y,until:now+MEND.life,next:now+MEND.every,heal:1});this.emit({k:'mend',u:u.id,x:u.x,y:u.y})} // SUPPORT ability 2
  javTick(){for(const j of this.javs){const o=this.byId(j.own);if(o&&o.hp>0&&!o.jav&&Math.hypot(o.x-j.x,o.y-j.y)<JAV.pick+RADIUS){o.jav=1;j.dead=1;this.emit({k:'pick',u:o.id,x:j.x,y:j.y})}}
    if(this.javs.some(j=>j.dead))this.javs=this.javs.filter(j=>!j.dead)}
  gasBomb(u,a,now){if(u.ab2Cd>0||this.resetAt)return; // NINJA ability 2: smoke bomb
    let ang=u.f,d=GAS.range;if(a==='auto'){let bd=260;for(const t of this.foes(u)){const dd=Math.hypot(t.x-u.x,t.y-u.y);if(dd<bd&&lineOfSight(u,t)&&this.vis(u.team,t,now)){bd=dd;ang=Math.atan2(t.y-u.y,t.x-u.x);d=Math.min(dd,230)}}}else if(typeof a==='number')ang=a;
    let x=u.x,y=u.y;for(;d>=0;d-=16){const px=u.x+Math.cos(ang)*d,py=u.y+Math.sin(ang)*d;if(!blocked(px,py,RADIUS-4)&&lineOfSight(u,{x:px,y:py})){x=px;y=py;break}}
    u.f=ang;u.revealUntil=now+900;u.ab2Cd=GAS.cooldown;this.gas.push({id:++this.gid,own:u.id,team:u.team,x,y,until:now+GAS.life,smoke:1,r:GAS.radius});this.emit({k:'gas',u:u.id,x,y,fx:u.x,fy:u.y})}
  webThrow(u,a,now){if(u.abCd>0||u.dash||u.rooted||u.chaosAt||this.resetAt)return; // WEBBER ability: web line (proj kind 11)
    if(a==='auto')a=this.auto(u,WEBT.range,now);u.f=a;u.revealUntil=now+900;u.abCd=WEBT.cooldown;
    this.proj.push({id:++this.pid,own:u.id,team:u.team,x:u.x+Math.cos(a)*20,y:u.y+Math.sin(a)*20,a,dist:0,kind:11});this.emit({k:'webthrow',u:u.id,x:u.x,y:u.y,a})}
  webPull(o,h,x,y){if(!o||o.hp<=0||o.dash)return;const tx=h?h.x:x,ty=h?h.y:y,dx=tx-o.x,dy=ty-o.y,a=Math.atan2(dy,dx);
    o.dash={web:1,a,n:Math.ceil(Math.hypot(dx,dy)/(WEBT.pull*DT))+8,tid:h?h.id:null,tx,ty};this.emit({k:'webpull',u:o.id,x:tx,y:ty,t:h?h.id:null})}
  webKick(u,t,a){t.dash=null;t.hit=null;t.windAt=0;t.spinAt=0;
    for(let i=0;i<WEBT.knock/8;i++){const nx=t.x+Math.cos(a)*8,ny=t.y+Math.sin(a)*8;if(blocked(nx,ny,RADIUS))break;t.x=nx;t.y=ny}
    this.hurt(t,WEBT.damage,a,u);this.emit({k:'webkick',u:u.id,t:t.id,x:t.x,y:t.y,a})}
  groundWeb(u,a,now){if(u.ab2Cd>0||u.chaosAt||this.resetAt)return; // WEBBER ability 2: ground web zone, thrown like the smoke bomb (gas entry with web:1, snapshot gs type 3)
    let ang=u.f,d=WEBZ.range;if(a==='auto'){let bd=260;for(const t of this.foes(u)){const dd=Math.hypot(t.x-u.x,t.y-u.y);if(dd<bd&&lineOfSight(u,t)&&this.vis(u.team,t,now)){bd=dd;ang=Math.atan2(t.y-u.y,t.x-u.x);d=Math.min(dd,WEBZ.range)}}}else if(typeof a==='number')ang=a;
    let x=u.x,y=u.y;for(;d>=0;d-=16){const px=u.x+Math.cos(ang)*d,py=u.y+Math.sin(ang)*d;if(!blocked(px,py,RADIUS-4)&&lineOfSight(u,{x:px,y:py})){x=px;y=py;break}}
    u.f=ang;u.revealUntil=now+900;u.ab2Cd=WEBZ.cooldown;this.gas.push({id:++this.gid,own:u.id,team:u.team,x,y,until:now+WEBZ.life,web:1,r:WEBZ.radius});this.emit({k:'webzone',u:u.id,x,y,fx:u.x,fy:u.y,r:WEBZ.radius})}
  chaosTick(u,now){const sw=Math.min(1,(now-u.chaosStart)/CHAOS.spin)*(2*Math.PI/CHAOS.rays); // WEBBER ultimate: CHAOS.rays rays sweep 360 degrees in CHAOS.spin ms
    for(const t of this.foes(u)){if(u.chaosHit.includes(t.id))continue;const dx=t.x-u.x,dy=t.y-u.y,d=Math.hypot(dx,dy);if(d>CHAOS.range+RADIUS||!lineOfSight(u,t))continue;
      const an=Math.atan2(dy,dx),tol=Math.max(.1,Math.atan2(RADIUS,d));
      for(let k=0;k<CHAOS.rays;k++){let df=Math.abs(an-(u.chaosA+sw+k*2*Math.PI/CHAOS.rays))%(2*Math.PI);if(df>Math.PI)df=2*Math.PI-df;
        if(df<=tol){u.chaosHit.push(t.id);this.hurt(t,CHAOS.damage,an,u);if(t.hp>0&&!immune(t))t.slowUntil=Math.max(t.slowUntil||0,now+CHAOS.slow);this.emit({k:'webhit',x:t.x,y:t.y,t:t.id});break}}}
    if(now>=u.chaosAt)u.chaosAt=0}
  gasTick(now){for(const g of this.gas){if(now>=g.until){g.dead=1;continue}
      if(g.heal){if(now>=g.next){g.next+=MEND.every;const o=this.byId(g.own);for(const t of this.units)if(t.hp>0&&t.team===g.team&&!t.clone&&Math.hypot(t.x-g.x,t.y-g.y)<MEND.radius+RADIUS*.5)this.healUnit(t,MEND.amount,o)}continue}
      if(g.web)continue;g.r=Math.min(GAS.radius,GAS.radius*(g.until-now)/GAS.fade)}
    if(this.gas.some(g=>g.dead))this.gas=this.gas.filter(g=>!g.dead)}
  stomp(u,now){if(u.ab2Cd>0||u.dash||this.resetAt)return;u.ab2Cd=STOMP.cooldown;u.revealUntil=now+900; // BRUTE ability 2
    for(const t of this.foes(u)){const dx=t.x-u.x,dy=t.y-u.y;if(Math.hypot(dx,dy)>STOMP.radius+RADIUS||!lineOfSight(u,t))continue;const a=Math.atan2(dy,dx);t.dash=null;t.hit=null;t.windAt=0;t.spinAt=0;
      for(let i=0;i<STOMP.push/8;i++){const nx=t.x+Math.cos(a)*8,ny=t.y+Math.sin(a)*8;if(blocked(nx,ny,RADIUS))break;t.x=nx;t.y=ny}
      this.hurt(t,STOMP.damage,a,u)}
    for(const w of this.walls)if(w.ty===2&&Math.hypot(w.x+w.w/2-u.x,w.y+w.h/2-u.y)<STOMP.radius)this.ignite(w,u,BARREL.fuse);
    this.emit({k:'stomp',u:u.id,x:u.x,y:u.y,r:STOMP.radius})}
  breakWall(w,quiet){if(!this.walls.includes(w))return;this.walls=this.walls.filter(q=>q!==w);LIVE=this.walls;this.broken.push(w.id);if(!quiet)this.emit({k:'brk',x:w.x,y:w.y,w:w.w,h:w.h,ty:w.ty})}
  ignite(w,src,ms){if(this.fuse.some(f=>f.w===w))return;this.fuse.push({w,at:this.t+ms,src:src?(src.clone?src.own:src.id):null});this.emit({k:'fuse',x:w.x+w.w/2,y:w.y+w.h/2})}
  boomTick(now){const due=this.fuse.filter(f=>now>=f.at);if(!due.length)return;this.fuse=this.fuse.filter(f=>now<f.at);
    for(const f of due){const w=f.w;if(!this.walls.includes(w))continue;const cx=w.x+w.w/2,cy=w.y+w.h/2,src=f.src?this.byId(f.src):null;this.breakWall(w,true);this.emit({k:'boom',x:cx,y:cy,r:BARREL.radius});
      for(const q of this.walls.slice()){if(Math.hypot(cx-clamp(cx,q.x,q.x+q.w),cy-clamp(cy,q.y,q.y+q.h))>BARREL.radius)continue;if(q.ty===1)this.breakWall(q);else if(q.ty===2)this.ignite(q,src,BARREL.chain)}
      if(!this.resetAt)for(const t of this.units.slice())if(t.hp>0&&Math.hypot(t.x-cx,t.y-cy)<=BARREL.radius+RADIUS&&lineOfSight({x:cx,y:cy},t))this.hurt(t,BARREL.damage,Math.atan2(t.y-cy,t.x-cx),src)}}
  ab2(u,a,now){if(u.hero==='archeon')this.escape(u,now);else if(u.hero==='support')this.mend(u,now);else if(u.hero==='brute')this.stomp(u,now);else if(u.hero==='trapper')this.trap(u,a==='auto'?undefined:a,now);else if(u.hero==='thor')this.recall(u,now);else if(u.hero==='webber')this.groundWeb(u,a,now);else this.gasBomb(u,a,now)}
  hurt(t,dmg,a,src){const ar=heroOf(t).armor;if(ar)dmg=Math.max(1,Math.round(dmg*(1-ar)));t.hp-=dmg;t.hurtAt=this.t;const o=src&&(src.clone?this.byId(src.own):src);if(o)o.ult=Math.min(100,o.ult+dmg*ULT.perDmg);
    this.emit({k:'hit',x:t.x,y:t.y,d:dmg,a,t:t.id});
    if(t.hp<=0){t.hp=0;t.m='idle';if(t.clone)this.endClone(t);else this.check()}}
  check(){if(this.resetAt)return;const al=[0,0];for(const u of this.units)if(u.hp>0&&!u.clone)al[u.team]++;if(al[0]&&al[1])return;
    const w=al[0]?0:al[1]?1:-1;if(w>=0)this.score[w]++;this.resetAt=this.t+(w>=0?END_MS:2000);if(w>=0&&this.score[w]>=WIN_SCORE)this.over=w;
    this.emit({k:'round',w,sc:this.score.slice(),over:this.over,ro:this.units.filter(u=>!u.clone).map(u=>[u.n,u.team,u.hero])})}
  thunder(u,now){u.ultAt=0;u.revealUntil=now+900; // THOR ultimate lands: hammer back in hand, lightning on Thor and every enemy in the circle
    if(!u.jav){const j=this.javs.find(q=>q.own===u.id&&q.h),p=this.proj.find(q=>q.own===u.id&&(q.kind===4||q.kind===5));if(j||p){this.javs=this.javs.filter(q=>q!==j);if(p)p.dead=1;u.jav=1}}
    for(const t of this.foes(u))if(Math.hypot(t.x-u.x,t.y-u.y)<=THOR.boltR+RADIUS){this.hurt(t,THOR.bolt,Math.atan2(t.y-u.y,t.x-u.x),u);if(!immune(t)){t.rootUntil=Math.max(t.rootUntil||0,now+THOR.root);t.spinAt=0}this.emit({k:'bolt',x:t.x,y:t.y})}
    this.emit({k:'bolt',x:u.x,y:u.y,big:1,r:THOR.boltR})}
  hasClone(u){return this.units.some(c=>c.clone&&c.own===u.id&&c.hp>0)}
  cast(u,now){if(u.hp<=0||this.resetAt)return;if(u.ult<100||u.spinAt||u.chaosAt||this.hasClone(u)){this.emit({k:'deny',u:u.id});return}
    if(u.hero==='thor'){u.ult=0;u.ultAt=now+THOR.charge;u.revealUntil=now+THOR.charge+900;u.rootUntil=Math.max(u.rootUntil||0,u.ultAt); // charge circle, then the strike lands in thunder()
      this.emit({k:'uc',u:u.id,x:u.x,y:u.y,ms:THOR.charge,r:THOR.boltR},{k:'ult',u:u.id});return}
    if(u.hero==='archeon'){u.ult=0;u.drawAt=0;this.arrow(u,this.auto(u,700,now),10,now);this.emit({k:'ult',u:u.id});return}
    if(u.hero==='brute'){u.ult=0;u.revealUntil=now+900;this.emit({k:'quake',x:u.x,y:u.y,r:QUAKE.radius,u:u.id});
      for(const t of this.foes(u))if(t.hp>0&&Math.hypot(t.x-u.x,t.y-u.y)<=QUAKE.radius+RADIUS&&lineOfSight(u,t))this.hurt(t,QUAKE.damage,Math.atan2(t.y-u.y,t.x-u.x),u);return}
    if(u.hero==='support'){u.ult=0;u.revealUntil=now+900;const dead=this.units.find(t=>t.hp<=0&&t.team===u.team&&!t.clone&&t.id!==u.id);
      if(dead){let x=u.x+Math.cos(u.f+Math.PI/2)*34,y=u.y+Math.sin(u.f+Math.PI/2)*34;if(blocked(x,y,RADIUS)){x=u.x;y=u.y}
        Object.assign(dead,{x,y,f:u.f,hp:Math.ceil(dead.mhp*REVIVE.hp),m:'idle',dash:null,hit:null,rootUntil:0,rooted:false,spinAt:0,chaosAt:0,slowUntil:0,slow:false,hist:[],drawAt:0,burn:null,cd:0,abCd:0,ab2Cd:0,windAt:0,wt:null,path:[],pathAt:0,pgoal:null,q:[],inq:[],hurtAt:this.t,revealUntil:now+900});
        this.emit({k:'revive',x,y,t:dead.id},{k:'ult',u:u.id})}
      else{for(const t of this.units)if(t.hp>0&&t.team===u.team&&!t.clone&&Math.hypot(t.x-u.x,t.y-u.y)<=REVIVE.radius)this.healUnit(t,REVIVE.heal,null);this.emit({k:'mend',u:u.id,x:u.x,y:u.y},{k:'ult',u:u.id})}
      return}
    if(u.hero==='webber'){u.ult=0;u.chaosAt=now+CHAOS.spin;u.chaosStart=now;u.chaosA=u.f;u.chaosHit=[];u.dash=null;u.hit=null;u.windAt=0;u.revealUntil=now+CHAOS.spin+900;u.rootUntil=Math.max(u.rootUntil||0,u.chaosAt); // spin in place, rays sweep in chaosTick()
      this.emit({k:'chaos',u:u.id,x:u.x,y:u.y,a:u.f,r:CHAOS.range,ms:CHAOS.spin},{k:'ult',u:u.id});return}
    if(u.hero==='trapper'){u.ult=0;const a0=this.auto(u,450,now);u.f=a0;u.revealUntil=now+900;
      for(let i=0;i<VOLLEY.n;i++){const an=a0+(i-(VOLLEY.n-1)/2)*VOLLEY.spread;this.proj.push({id:++this.pid,own:u.id,team:u.team,x:u.x+Math.cos(an)*20,y:u.y+Math.sin(an)*20,a:an,dist:0,kind:2})}
      this.emit({k:'throw',u:u.id,x:u.x,y:u.y},{k:'ult',u:u.id});return}
    let x=u.x+Math.cos(u.f+Math.PI/2)*36,y=u.y+Math.sin(u.f+Math.PI/2)*36;if(blocked(x,y,RADIUS)){x=u.x;y=u.y}
    this.units.push({id:'c'+u.id,own:u.id,clone:1,n:'Clone',team:u.team,si:u.si,x,y,f:u.f,hp:ULT.hp,mhp:ULT.hp,m:'idle',cd:0,hero:'ninja',until:now+ULT.duration,path:[],pathAt:0,pgoal:null,revealUntil:0,stepAcc:0,sp:HERO,q:[],inq:[]});
    u.ult=0;this.emit({k:'smoke',x,y},{k:'smoke',x:u.x,y:u.y},{k:'ult',u:u.id})}
  addTrap(u,x,y,now,arm,storm){this.traps.push({id:++this.tid,own:u.id,team:u.team,x,y,armAt:now+arm,storm:storm?1:0})}
  trap(u,a,now){if(u.ab2Cd>0||this.resetAt)return; // TRAPPER ability 2 (tap = at your feet)
    let x=u.x,y=u.y;if(typeof a==='number'){u.f=a;const px=u.x+Math.cos(a)*TRAP.place,py=u.y+Math.sin(a)*TRAP.place;if(!blocked(px,py,RADIUS-4)&&lineOfSight(u,{x:px,y:py})){x=px;y=py}}
    const mine=this.traps.filter(t=>t.own===u.id&&!t.storm);if(mine.length>=TRAP.max)this.traps=this.traps.filter(t=>t!==mine[0]);
    this.addTrap(u,x,y,now,TRAP.arm,false);u.ab2Cd=TRAP.cooldown;this.emit({k:'trapset',u:u.id,x:u.x,y:u.y})}
  trapTick(now){for(const t of this.traps){if(now<t.armAt)continue;
      const v=this.units.find(q=>q.hp>0&&q.team!==t.team&&Math.hypot(q.x-t.x,q.y-t.y)<TRAP.radius+RADIUS*.5);if(!v)continue;
      t.dead=1;this.emit({k:'snare',x:t.x,y:t.y,t:v.id});if(!immune(v)){v.dash=null;v.hit=null;v.spinAt=0}
      this.hurt(v,TRAP.damage,Math.atan2(v.y-t.y,v.x-t.x),this.byId(t.own));if(v.hp>0&&!immune(v))v.rootUntil=now+TRAP.root}
    if(this.traps.some(t=>t.dead))this.traps=this.traps.filter(t=>!t.dead)}
  endClone(c){c.hp=0;c.gone=1;this.emit({k:'smoke',x:c.x,y:c.y},{k:'poof',x:c.x,y:c.y})}
  charge(u,a,now){if(u.abCd>0||u.dash||u.rooted||this.resetAt)return;if(a==='auto')a=this.auto(u,CHARGE.dist,now); // BRUTE ability
    u.f=a;u.revealUntil=now+900;u.abCd=CHARGE.cooldown;u.dash={a,n:CHARGE.ticks};this.emit({k:'dash',u:u.id,x:u.x,y:u.y,a})}
  dashStep(u,now){const d=u.dash;
    if(d.web){const tg=d.tid?this.byId(d.tid):null;if(tg&&tg.hp>0){d.tx=tg.x;d.ty=tg.y}const dx=d.tx-u.x,dy=d.ty-u.y,dist=Math.hypot(dx,dy),stop=tg&&tg.hp>0?RADIUS*2:0; // WEBBER pull: never ends inside a wall (moves 2 px at a time, stops at the first blocked spot)
      u.m='run';if(tg&&tg.hp>0&&dist<=stop+2){u.dash=null;this.webKick(u,tg,Math.atan2(dy,dx));return}
      if(dist<=1||--d.n<0){u.dash=null;return}const a=Math.atan2(dy,dx),s=Math.min(WEBT.pull*DT,dist-stop);u.f=a;
      for(let m=0;m<s;m+=2){const q=Math.min(2,s-m),nx=u.x+Math.cos(a)*q,ny=u.y+Math.sin(a)*q;if(blocked(nx,ny,RADIUS)){u.dash=null;break}u.x=nx;u.y=ny}return}
    const st=(d.esc?ARCH.dash:CHARGE.dist)/CHARGE.ticks,nx=u.x+Math.cos(d.a)*st,ny=u.y+Math.sin(d.a)*st;u.m='run';u.f=d.a;
    if(d.esc){if(blocked(nx,ny,RADIUS)){u.dash=null;return}u.x=nx;u.y=ny;if(--d.n<=0)u.dash=null;return}
    const t=this.foes(u).find(t=>Math.hypot(t.x-nx,t.y-ny)<RADIUS*2);
    if(t){u.dash=null;this.hurt(t,CHARGE.damage,d.a,u);return}
    if(hardBlocked(nx,ny,RADIUS)){u.dash=null;for(const w of this.walls)if(w.ty===2&&rectNear(w,nx,ny,RADIUS+6))this.ignite(w,u,BARREL.fuse);return} // water / border / barrel stop the charge (the barrel lights up)
    for(const w of this.walls.slice())if(w.ty<2&&rectNear(w,nx,ny,RADIUS))this.breakWall(w); // stone walls and crates break
    u.x=nx;u.y=ny;if(--d.n<=0)u.dash=null}
  toAI(u){u.ai=true;u.dash=null} // a human left: an AI with the same hero takes over
  cloneTick(c,now){if(now>=c.until){this.endClone(c);return}
    c.cd=Math.max(0,c.cd-DT);let b=null,bd=1e9;for(const t of this.foes(c)){const d=Math.hypot(t.x-c.x,t.y-c.y);if(d<420&&d<bd&&lineOfSight(c,t)&&(!(inBush(t)||this.smk(t,c.team))||t.revealUntil>now||d<70)){b=t;bd=d}}
    const reach=HERO.range+RADIUS;
    if(b){const ang=Math.atan2(b.y-c.y,b.x-c.x);
      if(bd<=reach-14&&c.cd<=0){this.kick(c,ang,now,ULT.damage,ULT.cooldown);c.m='idle'}else if(bd>reach-30)goTo(c,b.x,b.y,1,now);else c.m='idle';
      turnTo(c,ang,.3)}
    else{const o=this.byId(c.own);if(o&&o.hp>0){const d=Math.hypot(o.x-c.x,o.y-c.y);if(d>110)goTo(c,o.x,o.y,d>260?1:.5,now);else{c.m='idle';turnTo(c,o.f,.1)}}else c.m='idle'}}
  humanTick(u,now){u.sp=spOf(u);u.tok=Math.min(8,(u.tok||0)+1);const i=u.inq.shift();if(i){u.in=i;u.ack=i.s;u.tok--}
    while(u.inq.length>2&&u.tok>=1){const j=u.inq.shift();u.tok--;u.ack=j.s;u.in=j;if(!u.dash)stepMovement(u,j.x,j.y)} // late inputs arrived in a burst: catch up instead of staying behind
    if(u.dash){this.dashStep(u,now);return}
    u.m=stepMovement(u,u.in.x,u.in.y);if(u.m!=='idle')u.f=Math.atan2(u.in.y,u.in.x);
    while(u.q.length){const[k,a]=u.q.shift();if(k==='d'){if(u.hero==='archeon')u.drawAt=now}else if(k==='a'){this.kick(u,a,now);u.drawAt=0}else if(k==='b'){if(u.hero==='archeon')this.fireArrow(u,a,now);else if(u.hero==='brute')this.charge(u,a,now);else if(u.hero==='trapper')this.javelin(u,a,now);else if(u.hero==='thor')this.hammer(u,a,now);else if(u.hero==='support')this.healOrb(u,a,now);else if(u.hero==='webber')this.webThrow(u,a,now);else this.throw(u,a,now)}else if(k==='c')this.ab2(u,a,now);else if(k==='u')this.cast(u,now)}
    if(!this.resetAt&&!this.hasClone(u))u.ult=Math.min(100,u.ult+ULT.rate*DT)}
  botTarget(b,now){let best=null,bd=1e9;for(const t of this.blind(b)?[]:this.foes(b)){const d=Math.hypot(t.x-b.x,t.y-b.y),hid=(inBush(t)||this.smk(t,b.team))&&!(t.revealUntil>now)&&d>70;if(hid||d>=460||!lineOfSight(b,t))continue;if(d<bd){bd=d;best=t}}return best}
  botTick(b,now){b.sp=spOf(b);if(this.resetAt)return;const hd=heroOf(b);
    if(b.hero==='support'){const w=this.units.find(m=>m.hp>0&&m.team===b.team&&m.id!==b.id&&!m.clone&&m.hp<m.mhp*.75&&Math.hypot(m.x-b.x,m.y-b.y)<HEAL.range-60&&lineOfSight(b,m));
      if(w&&b.abCd<=0&&Math.random()<.2)this.healOrb(b,Math.atan2(w.y-b.y,w.x-b.x),now);
      if(b.ab2Cd<=0&&Math.random()<.1&&(b.hp<b.mhp*.7||this.units.some(m=>m.hp>0&&m.team===b.team&&m.id!==b.id&&!m.clone&&m.hp<m.mhp*.7&&Math.hypot(m.x-b.x,m.y-b.y)<MEND.radius)))this.mend(b,now)}
    if(b.dash){this.dashStep(b,now);return}
    if(b.hero==='archeon'){const e=this.botTarget(b,now);if(e){const d=Math.hypot(e.x-b.x,e.y-b.y),an=Math.atan2(e.y-b.y,e.x-b.x);b.seen=now;b.lx=e.x;b.ly=e.y;
        if(d<110&&b.ab2Cd<=0&&!b.rooted){b.f=an+Math.PI;this.escape(b,now);return}
        if(b.abCd<=0&&d<FIRE.range-40&&Math.random()<.03)this.fireArrow(b,an,now);
        if(d<ARCH.lv[2].range-40){if(b.cd<=0){if(!b.drawAt)b.drawAt=now+Math.random()*300;else if(now-b.drawAt>=ARCH.draw[1])this.shoot(b,an+(Math.random()-.5)*.12,now)}
          if(d<220)b.m=stepMovement(b,-Math.cos(an)*.6,-Math.sin(an)*.6);else b.m='idle';turnTo(b,an,.4)}else{b.drawAt=0;goTo(b,e.x,e.y,1,now)}return}b.drawAt=0}
    if(b.windAt){const w=b.wt;if(!w||w.hp<=0)b.windAt=0;else{const wa=Math.atan2(w.y-b.y,w.x-b.x);turnTo(b,wa,.4);b.m='idle';if(now>=b.windAt){b.windAt=0;this.kick(b,wa,now,hd.damage,Math.max(BOTK.cd,hd.cooldown))}return}}
    const t=this.botTarget(b,now);
    if(t){const dx=t.x-b.x,dy=t.y-b.y,d=Math.hypot(dx,dy)||1,ang=Math.atan2(dy,dx),reach=(b.hero==='thor'&&!b.jav?THOR.punchRange:hd.range)+RADIUS;
      if(now-b.seen>1500)b.react=now+350;b.seen=now;b.lx=t.x;b.ly=t.y;b.wt=t;
      if(now>=b.react){
        if(b.hero==='ninja'){if(d>130&&d<ABIL.range-30&&b.abCd<=0&&Math.random()<.04)this.throw(b,ang+(Math.random()-.5)*.3,now);if(d>60&&d<230&&b.ab2Cd<=0&&Math.random()<.02)this.gasBomb(b,'auto',now)}
        else if(b.hero==='brute'){if(d<STOMP.radius-15&&b.ab2Cd<=0&&Math.random()<.05)this.stomp(b,now);if(d>90&&d<CHARGE.dist-30&&b.abCd<=0&&Math.random()<.05){this.charge(b,ang,now);return}}
        else if(b.hero==='trapper'){if(b.jav&&d>150&&d<JAV.range-80&&b.abCd<=0&&Math.random()<.05)this.javelin(b,ang+(Math.random()-.5)*.1,now);if(d>110&&d<280&&b.ab2Cd<=0&&Math.random()<.04)this.trap(b,ang,now)}
        else if(b.hero==='webber'){if(d>140&&d<WEBT.range-80&&b.abCd<=0&&!b.rooted&&Math.random()<.04){this.webThrow(b,ang+(Math.random()-.5)*.1,now);return}if(d>60&&d<WEBZ.range+40&&b.ab2Cd<=0&&Math.random()<.03)this.groundWeb(b,ang,now)}
        else if(b.hero==='thor'){if(b.jav&&d>150&&d<THOR.range-90&&b.abCd<=0&&Math.random()<.05)this.hammer(b,'auto',now);if(!b.jav&&b.ab2Cd<=0&&Math.random()<.06)this.recall(b,now)}
        if(d<=reach-14&&b.cd<=0){b.windAt=now+BOTK.wind;b.revealUntil=now+900;b.m='idle';return}
        if(d>reach-34)goTo(b,t.x,t.y,1,now);else{if(now>b.stAt){b.strafe*=-1;b.stAt=now+700+Math.random()*600}b.m=stepMovement(b,-dy/d*b.strafe*.6,dx/d*b.strafe*.6)}
        turnTo(b,ang,.3);return}}
    if(b.hero==='thor'&&!b.jav)this.recall(b,now);
    if(b.hero==='trapper'&&!b.jav){const j=this.javs.find(q=>q.own===b.id);if(j){goTo(b,j.x,j.y,1,now);return}} // go and fetch the javelin
    if(now-b.seen<4000){if(goTo(b,b.lx,b.ly,1,now)<24)b.m='idle';return}
    const mates=this.units.filter(m=>!m.ai&&!m.clone&&m.team===b.team&&m.hp>0);
    if(mates.length){const m=mates.reduce((q,w)=>Math.hypot(w.x-b.x,w.y-b.y)<Math.hypot(q.x-b.x,q.y-b.y)?w:q),dm=Math.hypot(m.x-b.x,m.y-b.y);if(dm>140)goTo(b,m.x,m.y,dm>300?1:.5,now);else b.m='idle';return} // AI teammates follow the nearest human
    const fs=this.foes(b).filter(u=>!u.clone),ref=fs.length?fs.reduce((q,w)=>Math.hypot(w.x-b.x,w.y-b.y)<Math.hypot(q.x-b.x,q.y-b.y)?w:q):b;
    if(!b.wp||Math.hypot(b.wp[0]-b.x,b.wp[1]-b.y)<30)b.wp=Math.random()<.7?PATROL.reduce((q,w)=>Math.hypot(w[0]-ref.x,w[1]-ref.y)<Math.hypot(q[0]-ref.x,q[1]-ref.y)?w:q):PATROL[Math.random()*PATROL.length|0];
    goTo(b,b.wp[0],b.wp[1],.5,now)}
  tick(){setMap(this.mapI);LIVE=this.walls;this.t+=DT*1000;const now=this.t;
    if(this.resetAt&&now>=this.resetAt){if(this.over>=0)this.done=true;else this.reset()}
    for(const u of this.units){
      if(u.hp<=0){u.q.length=0;u.hit=null;u.ultAt=0;u.spinAt=0;u.chaosAt=0;u.drawAt=0;if(!u.ai&&!u.clone){const i=u.inq.shift();if(i)u.ack=i.s}continue}
      u.rooted=u.rootUntil>now;u.slow=!immune(u)&&((u.slowUntil||0)>now||this.inWeb(u)); // web slow (zone or ult), never stacks
      if(u.ultAt){if(this.resetAt)u.ultAt=0;else if(now>=u.ultAt)this.thunder(u,now)}
      if(u.spinAt){if(this.resetAt)u.spinAt=0;else if(now>=u.spinAt)this.hammerThrow(u,now)}
      if(u.chaosAt){if(this.resetAt)u.chaosAt=0;else this.chaosTick(u,now)}
      if(u.hero==='support'&&!this.resetAt&&u.hp<u.mhp&&now-u.hurtAt>4000)u.hp=Math.min(u.mhp,u.hp+DT);
      if(u.hit&&now>=u.hit.at){const h=u.hit;u.hit=null;if(!this.resetAt)this.strike(u,h.a,h.dmg)}
      if(u.clone){this.cloneTick(u,now);continue}
      u.cd=Math.max(0,u.cd-DT);u.abCd=Math.max(0,u.abCd-DT);u.ab2Cd=Math.max(0,u.ab2Cd-DT);
      if(u.ai)this.botTick(u,now);else this.humanTick(u,now)}
    this.burnTick(now);this.trapTick(now);this.gasTick(now);this.boomTick(now);this.stepProjs();this.javTick();this.units=this.units.filter(u=>!u.gone);for(const u of this.units){(u.hist||(u.hist=[])).push({x:u.x,y:u.y});if(u.hist.length>10)u.hist.shift()}}
  // what one player may know: own team + enemies that are not hiding in a bush (bush enemies are never sent)
  snap(team,id){setMap(this.mapI);LIVE=this.walls;const now=this.t,R=n=>Math.round(n*10)/10,me=this.byId(id);
    const out={t:'s',mp:this.mapI,u:this.units.filter(u=>u.team===team||(!(me&&me.hp>0&&this.blind(me))&&this.vis(team,u,now))).map(u=>({i:u.id,n:u.n,tm:u.team,x:R(u.x),y:R(u.y),f:Math.round(u.f*100)/100,h:Math.ceil(u.hp),m:u.m,he:u.hero,ds:u.dash?1:0,
      r:Math.max(0,Math.round(u.revealUntil-now)),w:u.windAt?Math.max(1,Math.round(u.windAt-now)):0,c:u.clone?Math.max(1,Math.round(u.until-now)):0,o:u.own,mh:u.mhp,jh:u.jav?1:0,sn:u.spinAt?Math.max(1,Math.round(u.spinAt-now)):0,bn:u.burn?1:0,dr:u.drawAt?Math.max(1,Math.round(now-u.drawAt)):0,rt:u.rootUntil>now?Math.round(u.rootUntil-now):0,sl:u.slow?1:0,ch:u.chaosAt?Math.max(1,Math.round(u.chaosAt-now)):0,ca:u.chaosAt?Math.round(u.chaosA*100)/100:0})),
      p:this.proj.map(p=>[p.id,R(p.x),R(p.y),Math.round(p.a*100)/100,p.kind||0]),jv:this.javs.map(j=>[j.id,R(j.x),R(j.y),Math.round(j.a*100)/100,j.own,j.h?1:0]),gs:this.gas.map(g=>[g.id,R(g.x),R(g.y),Math.round(g.until-now),g.heal?1:g.smoke?2:g.web?3:0,g.team,R(g.r||0)]),tr:this.traps.filter(t=>t.team===team).map(t=>[t.id,R(t.x),R(t.y),t.armAt>now?1:0]),sc:this.score,ev:this.ev,bw:this.broken,fz:this.fuse.map(f=>f.w.id)};
    if(me)out.you={a:me.ack,cd:Math.round(me.cd*100)/100,ab:Math.round(me.abCd*100)/100,b2:Math.round(me.ab2Cd*100)/100,jv:me.jav?1:0,ul:Math.floor(me.ult*10)/10};
    return out}
}
// ==SHARED-END==

