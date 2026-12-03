// ---- rooms / lobby (needs server.js) ----
let ws=null,myId=null,lob=null,sel=-1,lastTap={i:-1,t:0},inRoom=false,local=false;
let selHero=(()=>{try{const v=localStorage.getItem('ambush-hero');if(v&&Object.hasOwn(HEROES,v))return v}catch{}return'ninja'})();
const wsSend=o=>{if(local){localMsg(o);return}if(ws&&ws.readyState===1)ws.send(JSON.stringify(o))};
const isHost=()=>lob&&lob.host===myId;
const fsEl=document.documentElement,fsOn=()=>document.fullscreenElement||document.webkitFullscreenElement;
$('fs').onclick=()=>{try{if(fsOn()){(document.exitFullscreen||document.webkitExitFullscreen).call(document)}else{const r=(fsEl.requestFullscreen||fsEl.webkitRequestFullscreen).call(fsEl);if(r&&r.then)r.then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch{}}).catch(()=>{})}}catch{}};
if(!(fsEl.requestFullscreen||fsEl.webkitRequestFullscreen))$('fs').hidden=true;
function showOnly(id){for(const s of['menu','title','lobby','game'])$(s).hidden=s!==id;bgOn=id==='menu'||id==='title';$('menubg').hidden=!bgOn}
function toTitle(msg){running=false;net=false;local=false;lm=null;resetInput();inRoom=false;lob=null;sel=-1;showOnly('title');$('error').textContent=msg||''}
function connect(first){
  if(ws)try{ws.close()}catch{}
  $('error').textContent='Connecting...';
  let w=null,dead=false,got=false;
  const fail=()=>{if(dead||inRoom)return;dead=true;clearTimeout(to);if(ws===w)ws=null;try{w&&w.close()}catch{}
    if(first.t==='create')startLocalRoom(first.n);else $('error').textContent='No server reachable. (Without a server you can only create an offline room.)'};
  const to=setTimeout(()=>{if(!w||w.readyState!==1)fail()},3000);
  if(!location.host){fail();return}
  try{w=ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host)}catch{fail();return}
  w.onopen=()=>{clearTimeout(to);wsSend(first)};w.onerror=fail;
  w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}got=true;
    if(m.t==='joined'){myId=m.id;inRoom=true;sfx.init()}
    else if(m.t==='lobby'){lob=m;if(inRoom&&$('game').hidden)showOnly('lobby');renderLobby()}
    else if(m.t==='err'){$('error').textContent=m.m;try{w.close()}catch{}}
    else if(m.t==='kicked')toTitle('The host removed you from the room.');
    else if(m.t==='start'){sfx.init();myId=m.id;net=true;lm=null;seq=0;enterGame();pend=[]}
    else if(m.t==='s'){if(!net)return;const now=performance.now(),first=!me;setView(m,now,70);if(first&&me){prevMe={x:me.x,y:me.y};vf=me.f}onEv(m.ev,now)}
    else if(m.t==='end'){running=false;net=false;resetInput();showOnly('lobby');renderLobby()}};
  w.onclose=()=>{if(!inRoom&&!got&&!dead){fail();return}if(ws===w&&inRoom)toTitle('Disconnected from the server.')};
}
// ---- offline room: no server needed (used when no server answers). Same lobby, you are host, add bots, start a local match. ----
function startLocalRoom(name){local=true;ws=null;inRoom=true;sfx.init();myId=1;sel=-1;
  lob={t:'lobby',code:'OFFLINE',host:1,s:Array(12).fill(null),bn:0};
  lob.s[0]={i:1,n:String(name||'Player').replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,12)||'Player',ai:0,h:selHero};
  $('error').textContent='';showOnly('lobby');renderLobby()}
function localMsg(o){const s=lob.s;
  if(o.t==='leave')return;
  if(o.t==='hero'){const p=s.find(q=>q&&q.i===myId);if(p&&Object.hasOwn(HEROES,o.h))p.h=o.h}
  else if(o.t==='move'){if(o.a!==o.b&&s[o.a])[s[o.a],s[o.b]]=[s[o.b],s[o.a]]}
  else if(o.t==='bothero'){const p=s[o.i];if(p&&p.ai&&Object.hasOwn(HEROES,o.h))p.h=o.h}
  else if(o.t==='add'){if(!s[o.i]){lob.bn++;s[o.i]={i:'b'+lob.bn,n:'Bot '+lob.bn,ai:1,h:'ninja'}}}
  else if(o.t==='del'){const p=s[o.i];if(p&&p.i!==myId)s[o.i]=null}
  else if(o.t==='start'){if(!(s.slice(0,6).some(Boolean)&&s.slice(6).some(Boolean)))return;
    const slots=[];s.forEach((p,i)=>{if(p)slots.push({id:p.i,n:p.n,team:i<6?0:1,ai:!!p.ai,hero:p.h})});startLocalMatch(slots,myId);return}
  renderLobby()}
function renderLobby(){if(!lob)return;$('lcode').textContent=local?'OFFLINE ROOM':'ROOM '+lob.code;const host=isHost();
  for(const[row,base]of[[$('rowA'),0],[$('rowB'),6]]){row.textContent='';
    for(let k=0;k<6;k++){const i=base+k,s=lob.s[i],d=document.createElement('div');
      d.className='slot'+(s?'':' empty')+(s&&s.ai?' ai':'')+(i===sel?' sel':'')+(s&&s.i===myId?' me':'');d.dataset.i=i;
      if(s){const a=document.createElement('span'),n=document.createElement('span');a.className='av';a.textContent=s.ai?'AI':[...s.n][0]||'?';if(Object.hasOwn(HEROES,s.h))a.style.background=HEROES[s.h].color;d.title=Object.hasOwn(HEROES,s.h)?HEROES[s.h].name:'';
        n.className='nm';n.textContent=(s.i===lob.host?'\u2605 ':'')+s.n+(s.ai&&Object.hasOwn(HEROES,s.h)?' \u00b7 '+HEROES[s.h].name:'');d.append(a,n)}else d.textContent='+';
      row.appendChild(d)}}
  if(chOpen&&chBot>=0&&!(lob.s[chBot]&&lob.s[chBot].ai))closeChars();
  $('lstart').hidden=!host;$('lstart').disabled=!(lob.s.slice(0,6).some(Boolean)&&lob.s.slice(6).some(Boolean));
  $('lmsg').textContent=host?'Tap an empty spot to add a bot. Tap a bot to pick its hero. Tap a player, then a spot, to move them. Double-tap a player to kick.':'Waiting for the host to start...'}
function slotTap(i){if(!isHost())return;const now=Date.now(),s=lob.s[i],dbl=lastTap.i===i&&now-lastTap.t<350;lastTap={i,t:now};
  if(dbl&&s&&!s.ai){if(s.i!==myId)wsSend({t:'del',i});sel=-1;lastTap={i:-1,t:0};renderLobby();return}
  if(sel>=0){if(sel!==i)wsSend({t:'move',a:sel,b:i});sel=-1;lastTap={i:-1,t:0};renderLobby();return}
  if(s&&s.ai){lastTap={i:-1,t:0};openChars(i);return}
  if(!s){wsSend({t:'add',i});lastTap={i:-1,t:0};return}
  sel=i;renderLobby()}
$('lgrid').onclick=e=>{const d=e.target.closest('[data-i]');if(d)slotTap(+d.dataset.i)};
$('create').onclick=()=>connect({t:'create',n:$('pname').value,h:selHero});
$('join').onclick=()=>{const c=$('code').value.trim();if(c)connect({t:'join',c,n:$('pname').value,h:selHero});else $('error').textContent='Type a room code first.'};
$('lleave').onclick=()=>{wsSend({t:'leave'});try{ws.close()}catch{}toTitle()};
$('lstart').onclick=()=>wsSend({t:'start'});
const openSettings=()=>{$('snd2').textContent=$('snd').textContent;$('setp').hidden=false};$('lset').onclick=openSettings;$('mset').onclick=openSettings;
$('mplay').onclick=()=>showOnly('title');$('pback').onclick=()=>showOnly('menu');$('mshop').onclick=()=>{$('shopp').hidden=false};$('shclose').onclick=()=>{$('shopp').hidden=true};
$('sclose').onclick=()=>{$('setp').hidden=true};
$('snd2').onclick=()=>{$('snd').onclick();$('snd2').textContent=$('snd').textContent};
// ---- input ----
const sticks={move:{id:null,ox:0,oy:0,x:0,y:0},aim:{id:null,ox:0,oy:0,x:0,y:0,dragged:false},abil:{id:null,ox:0,oy:0,x:0,y:0,dragged:false}},keys=new Set(),mouse={x:0,y:0};
const stickRadius=()=>Math.max(44,Math.min(70,innerHeight*.15));
const aimHome=()=>({x:innerWidth-stickRadius()*2,y:innerHeight-stickRadius()*1.7}),moveHome=()=>({x:stickRadius()*2,y:innerHeight-stickRadius()*1.7});
const abilR=()=>stickRadius()*.5,abilHome=()=>({x:aimHome().x-stickRadius()*1.95,y:innerHeight-abilR()*1.7});
const ab2R=()=>abilR(),ab2Home=()=>({x:abilHome().x-abilR()*2.3,y:abilHome().y-abilR()*1.0}); // plain tap button (second ability)
const ultR=()=>abilR()*1.05,ultHome=()=>({x:abilHome().x+abilR()*.2,y:abilHome().y-abilR()*2.7});
const beginDraw=()=>{if(!me||me.hero!=='archeon'||me.hp<=0||roundFx||drawStart)return;drawStart=performance.now();queuedDraw=true;snd('draw');flushNow()}; // Archeon: pressing attack starts the bow draw, releasing fires
function resetInput(){sticks.move.id=sticks.aim.id=sticks.abil.id=null;sticks.move.x=sticks.move.y=sticks.aim.x=sticks.aim.y=sticks.abil.x=sticks.abil.y=0;keys.clear();drawStart=0;queuedDraw=false;mouseDraw=false;queuedAttack=null;queuedAbility=null;queuedAb2=false;queuedUlt=false}
function updateStick(s,e){const r=stickRadius();let dx=(e.clientX-s.ox)/r,dy=(e.clientY-s.oy)/r;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}s.x=dx;s.y=dy}
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('button,.slot,.hcard,#lgrid>*,#cgrid>*');if(b){sfx.resume();snd('click')}},true);
canvas.addEventListener('pointerdown',e=>{e.preventDefault();sfx.resume();{const uh=ultHome();if(Math.hypot(e.clientX-uh.x,e.clientY-uh.y)<=ultR()*1.2){queuedUlt=true;flushNow();return}}
  {const bh=ab2Home();if(Math.hypot(e.clientX-bh.x,e.clientY-bh.y)<=ab2R()*1.2){queuedAb2=true;flushNow();return}}
  if(e.pointerType==='mouse'){if(e.button===0){if(me&&me.hero==='archeon'&&me.hp>0){mouseDraw=true;beginDraw();return}queuedAttack=mouseAngle()}else if(e.button===2)queuedAbility=mouseAngle();flushNow();return}
  const ah=abilHome(),onAbil=Math.hypot(e.clientX-ah.x,e.clientY-ah.y)<=abilR()*1.25&&sticks.abil.id===null;
  const s=onAbil?sticks.abil:e.clientX<innerWidth/2?sticks.move:sticks.aim;if(s.id!==null)return;s.id=e.pointerId;s.ox=e.clientX;s.oy=e.clientY;s.x=s.y=0;s.dragged=false;try{canvas.setPointerCapture(e.pointerId)}catch{}if(s===sticks.aim)beginDraw()});
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mouse.x=e.clientX;mouse.y=e.clientY;return}
  for(const s of[sticks.move,sticks.aim,sticks.abil]){if(s.id!==e.pointerId)continue;updateStick(s,e);if(s!==sticks.move&&Math.hypot(s.x,s.y)>.3)s.dragged=true}});
function release(e,c){for(const s of[sticks.move,sticks.aim,sticks.abil]){if(s.id!==e.pointerId)continue;
  if(s!==sticks.move&&!c){const q=Math.hypot(s.x,s.y)>.3?Math.atan2(s.y,s.x):!s.dragged?'auto':null;if(q!==null){if(s===sticks.aim)queuedAttack=q;else queuedAbility=q;flushNow()}}
  if(s===sticks.aim)drawStart=0;s.id=null;s.x=s.y=0}}
canvas.addEventListener('pointerup',e=>{if(e.pointerType==='mouse'&&mouseDraw){mouseDraw=false;queuedAttack=mouseAngle();drawStart=0;flushNow();return}release(e,false)});canvas.addEventListener('pointercancel',e=>release(e,true));canvas.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if($('game').hidden)return;keys.add(e.code);if(e.code==='Space'&&!e.repeat){e.preventDefault();if(me&&me.hero==='archeon'&&me.hp>0)beginDraw();else queuedAttack='auto'}
  if(e.code==='KeyE'&&!e.repeat)queuedAbility='auto';if(e.code==='KeyQ'&&!e.repeat)queuedUlt=true;if(e.code==='KeyR'&&!e.repeat)queuedAb2=true;if(!e.repeat)flushNow()});
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space'&&drawStart&&!mouseDraw){queuedAttack='auto';drawStart=0;flushNow()}});addEventListener('blur',resetInput);
function moveVector(){if(sticks.move.id!==null)return[sticks.move.x,sticks.move.y];
  const x=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),y=(keys.has('KeyS')?1:0)-(keys.has('KeyW')?1:0),l=Math.hypot(x,y);if(!l)return[0,0];
  const s=keys.has('ShiftLeft')||keys.has('ShiftRight')?.5:1;return[x/l*s,y/l*s]}
