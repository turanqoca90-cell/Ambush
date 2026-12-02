// ---- main menu background: the game map, slowly panning around ----
const bgc=$('menubg'),bgx=bgc.getContext('2d');let bgOn=true;
function bgFrame(now){requestAnimationFrame(bgFrame);if(!bgOn||document.hidden)return;
  const w=innerWidth,h=innerHeight;if(bgc.width!==w||bgc.height!==h){bgc.width=w;bgc.height=h}
  const sc=Math.max(w/760,h/420),vw=w/sc,vh=h/sc,t=now/1000,mx=Math.max(0,MAP_W-vw)/2,my=Math.max(0,MAP_H-vh)/2,cx=mx+Math.sin(t*.06)*mx*.92,cy=my+Math.cos(t*.043+1)*my*.92;
  bgx.setTransform(1,0,0,1,0,0);bgx.fillStyle='#171329';bgx.fillRect(0,0,w,h);
  bgx.setTransform(sc,0,0,sc,-cx*sc,-cy*sc);bgx.imageSmoothingEnabled=false;bgx.drawImage(ground,0,0,MAP_W,MAP_H);bgx.drawImage(bushes,0,0,MAP_W,MAP_H);bgx.drawImage(wallBase,0,0,MAP_W,MAP_H);drawProps(bgx,WALLS,now);
  bgx.setTransform(1,0,0,1,0,0);bgx.fillStyle='rgba(20,12,45,.3)';bgx.fillRect(0,0,w,h);
  const g=bgx.createRadialGradient(w/2,h/2,Math.min(w,h)*.25,w/2,h/2,Math.max(w,h)*.75);g.addColorStop(0,'rgba(10,5,30,0)');g.addColorStop(1,'rgba(10,5,30,.65)');bgx.fillStyle=g;bgx.fillRect(0,0,w,h)}
requestAnimationFrame(bgFrame);
// ---- Characters: left panel = grid of heroes, right panel = the clicked hero (sprite, stats, abilities, Select) ----
let chOpen=false,chSel=null,chBot=-1;const LOCKED=[];
const curHero=()=>chBot>=0?((lob&&lob.s[chBot]&&lob.s[chBot].h)||'ninja'):selHero; // the hero marked as picked in the panel (yours, or the AI you tapped)
function buildGrid(){const g=$('cgrid');g.textContent='';
  for(const id of Object.keys(HEROES)){const h=HEROES[id],d=document.createElement('div');d.className='ccard'+(id===curHero()?' on':'')+(id===chSel?' sel':'');d.dataset.h=id;
    const c=mk(96,96);heroArt(c.getContext('2d'),id,48,50,1.5,-.6,0);const n=document.createElement('span'),r=document.createElement('small');n.textContent=h.name;r.textContent=h.role+(id===curHero()?(chBot>=0?' • picked':' • equipped'):'');d.append(c,n,r);g.appendChild(d)}
  for(const nm of LOCKED){const d=document.createElement('div');d.className='ccard lock';const c=mk(96,96),x=c.getContext('2d');x.fillStyle='#fff';x.font='bold 54px ui-monospace,monospace';x.textAlign='center';x.fillText('?',48,70);
    const n=document.createElement('span'),r=document.createElement('small');n.textContent=nm;r.textContent='Coming soon';d.append(c,n,r);g.appendChild(d)}}
function showHero(id){chSel=id;const h=HEROES[id];$('cname').textContent=h.name;$('crole').textContent=h.role.toUpperCase();$('ctag').textContent=h.tag;
  $('cstats').innerHTML=[['HP',h.hp,200],['Damage',h.damage,40],['Speed',h.run,250],['Range',h.range,120]].map(([k,v,m])=>'<div class="stat"><span>'+k+'</span><div class="bar"><i style="width:'+Math.min(100,v/m*100)+'%"></i></div><span>'+v+'</span></div>').join('');
  $('cabs').innerHTML=[['BASIC ATTACK',h.basic],['PASSIVE',h.passive],['ABILITY',h.ab],['ABILITY 2',h.ab2],['ULTIMATE',h.ult]].map(([k,a])=>'<div class="ab"><small>'+k+'</small><b>'+a.name+'</b><br>'+a.text+'</div>').join('');
  $('csel').textContent=id===curHero()?'Selected ✓':'Select';$('csel').disabled=id===curHero();
  buildGrid();$('cr').classList.add('open');$('cscroll').scrollTop=0}
function selectHero(id){if(chBot>=0){if(lob&&lob.s[chBot]&&lob.s[chBot].ai){lob.s[chBot].h=id;wsSend({t:'bothero',i:chBot,h:id});renderLobby()}if(chSel)showHero(chSel);else buildGrid();return}
  selHero=id;try{localStorage.setItem('ambush-hero',id)}catch{}wsSend({t:'hero',h:id});$('phero').textContent='Hero: '+HEROES[id].name;if(chSel)showHero(chSel);else buildGrid()}
function chLoop(now){if(!chOpen)return;requestAnimationFrame(chLoop);if(!chSel)return;const c=$('cprev'),g=c.getContext('2d');
  g.setTransform(1,0,0,1,0,0);for(let y=0;y<c.height;y+=24)for(let x=0;x<c.width;x+=24){g.fillStyle=((x+y)/24)%2?'#74b356':'#79b95a';g.fillRect(x,y,24,24)}
  heroArt(g,chSel,c.width/2,c.height/2+4,3.1,Math.sin(now/1100)*.9-.25,now);g.setTransform(1,0,0,1,0,0)}
function openChars(bot){chBot=typeof bot==='number'?bot:-1;const b=chBot>=0&&lob&&lob.s[chBot];$('chtitle').textContent=b?'HERO FOR '+b.n.toUpperCase():'CHARACTERS';$('cbot').hidden=chBot<0;chOpen=true;chSel=null;$('cr').classList.remove('open');buildGrid();$('chars').classList.add('show');requestAnimationFrame(()=>requestAnimationFrame(()=>$('cl').classList.add('open')));requestAnimationFrame(chLoop)}
function closeChars(){chOpen=false;chBot=-1;$('cl').classList.remove('open');$('cr').classList.remove('open');setTimeout(()=>{if(!chOpen)$('chars').classList.remove('show')},260)}
$('cgrid').onclick=e=>{const d=e.target.closest('[data-h]');if(d)showHero(d.dataset.h)};
$('csel').onclick=()=>{if(chSel)selectHero(chSel)};$('cx').onclick=closeChars;
$('chars').onclick=e=>{if(e.target!==$('chars'))return;if($('cr').classList.contains('open')){$('cr').classList.remove('open');chSel=null;buildGrid()}else closeChars()};
$('lchars').onclick=()=>openChars();$('pchars').onclick=()=>openChars();
$('cmove').onclick=()=>{const i=chBot;closeChars();if(i>=0){sel=i;renderLobby()}};
$('cdel').onclick=()=>{const i=chBot;closeChars();if(i>=0){wsSend({t:'del',i});sel=-1;renderLobby()}};$('phero').textContent='Hero: '+HEROES[selHero].name;
showOnly('menu');
