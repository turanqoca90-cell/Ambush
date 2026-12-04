// ---- sound (all synthesized with WebAudio, no files) ----
const sfx=(()=>{let ac=null,master=null,nb=null,on=true;try{on=localStorage.getItem('ambush-sound')!=='off'}catch{}
  const api={
    get on(){return on},
    set on(v){on=v;try{localStorage.setItem('ambush-sound',v?'on':'off')}catch{}},
    init(){if(ac){this.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=.6;master.connect(ac.destination);
      nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch{ac=null}},
    resume(){if(ac&&ac.state==='suspended')ac.resume().catch(()=>{})},
    ok(){return ac&&on}};
  const dest=pan=>{if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=clamp(pan,-1,1);p.connect(master);return p}return master};
  const env=(g,t,dur,vol,att=.004)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),t+att);g.gain.exponentialRampToValueAtTime(.0001,t+dur)};
  api.noise=(t,dur,{f=1000,f2=0,q=1,type='bandpass',vol=.3,pan=0}={})=>{const s=ac.createBufferSource();s.buffer=nb;s.loop=true;const fl=ac.createBiquadFilter();fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);
    const g=ac.createGain();env(g,t,dur,vol);s.connect(fl);fl.connect(g);g.connect(dest(pan));s.start(t,Math.random()*.5);s.stop(t+dur+.05)};
  api.tone=(t,dur,{f=200,f2=0,type='sine',vol=.3,pan=0}={})=>{const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
    const g=ac.createGain();env(g,t,dur,vol);o.connect(g);g.connect(dest(pan));o.start(t);o.stop(t+dur+.05)};
  api.now=()=>ac.currentTime;return api})();
// snd(name, x, y): x,y = where it happened (louder when near, panned left/right); omit for a sound on yourself
const SND={
  step:(t,v,p,o)=>{sfx.noise(t,.055,{f:650+Math.random()*250,q:.8,vol:.2*v,pan:p});sfx.tone(t,.05,{f:110,f2:60,vol:.16*v,pan:p})},
  run:(t,v,p,o)=>{sfx.noise(t,.065,{f:800+Math.random()*350,q:.8,vol:.34*v,pan:p});sfx.tone(t,.06,{f:130,f2:55,vol:.26*v,pan:p})},
  rustle:(t,v,p,o)=>{sfx.noise(t,.13,{f:3200,f2:1800,type:'bandpass',q:.7,vol:.3*v,pan:p});sfx.noise(t+.04,.09,{f:4500,type:'highpass',vol:.12*v,pan:p})},
  swoosh:(t,v,p)=>{sfx.noise(t,.17,{f:500,f2:2600,q:2.5,vol:.55*v,pan:p})},
  hit:(t,v,p)=>{sfx.tone(t,.16,{f:170,f2:45,type:'triangle',vol:.8*v,pan:p});sfx.noise(t,.09,{f:1800,type:'lowpass',vol:.6*v,pan:p})},
  throw:(t,v,p)=>{sfx.noise(t,.2,{f:1800,f2:5200,q:4,vol:.4*v,pan:p});sfx.tone(t,.1,{f:900,f2:1600,type:'triangle',vol:.14*v,pan:p})},
  tick:(t,v,p)=>{sfx.noise(t,.05,{f:3500,type:'highpass',vol:.35*v,pan:p});sfx.tone(t,.07,{f:1500,f2:800,type:'square',vol:.1*v,pan:p})},
  hurt:(t,v,p)=>{sfx.tone(t,.24,{f:240,f2:80,type:'sawtooth',vol:.4*v,pan:p});sfx.noise(t,.12,{f:900,type:'lowpass',vol:.4*v,pan:p})},
  ult:(t,v,p)=>{sfx.noise(t,.5,{f:3200,f2:250,type:'lowpass',vol:.6*v,pan:p});sfx.tone(t,.35,{f:300,f2:900,type:'triangle',vol:.25*v,pan:p});sfx.tone(t+.12,.3,{f:450,f2:1350,type:'sine',vol:.15*v,pan:p})},
  poof:(t,v,p)=>{sfx.noise(t,.38,{f:2200,f2:200,type:'lowpass',vol:.5*v,pan:p});sfx.tone(t,.25,{f:700,f2:150,type:'sine',vol:.14*v,pan:p})},
  ready:(t,v,p)=>{sfx.tone(t,.14,{f:880,vol:.25*v});sfx.tone(t+.12,.22,{f:1320,vol:.25*v})},
  deny:(t,v,p)=>{sfx.tone(t,.12,{f:160,f2:120,type:'square',vol:.14*v})},
  win:(t,v,p)=>{[523,659,784,1047].forEach((f,i)=>sfx.tone(t+i*.09,.2,{f,type:'triangle',vol:.28*v}))},
  lose:(t,v,p)=>{[392,330,262,196].forEach((f,i)=>sfx.tone(t+i*.12,.28,{f,type:'triangle',vol:.25*v}))},
  dash:(t,v,p)=>{sfx.noise(t,.28,{f:300,f2:1800,q:1.5,vol:.6*v,pan:p});sfx.tone(t,.2,{f:140,f2:70,type:'triangle',vol:.3*v,pan:p})},
  trapset:(t,v,p)=>{sfx.tone(t,.07,{f:1300,f2:700,type:'square',vol:.1*v,pan:p});sfx.noise(t+.03,.05,{f:4200,type:'highpass',vol:.18*v,pan:p})},
  snap:(t,v,p)=>{sfx.noise(t,.14,{f:2600,f2:500,q:2,vol:.6*v,pan:p});sfx.tone(t,.16,{f:320,f2:80,type:'sawtooth',vol:.4*v,pan:p})},
  click:(t,v,p)=>{sfx.tone(t,.05,{f:880,f2:560,type:'square',vol:.09*v,pan:p})},
  gas:(t,v,p)=>{sfx.tone(t,.1,{f:700,f2:300,type:'triangle',vol:.2*v,pan:p});sfx.noise(t+.08,.6,{f:2600,f2:900,type:'bandpass',q:.6,vol:.5*v,pan:p})},
  charge:(t,v,p)=>{sfx.tone(t,1.1,{f:80,f2:560,type:'sawtooth',vol:.32*v,pan:p});sfx.noise(t,1.1,{f:300,f2:5000,q:1.5,vol:.3*v,pan:p})},
  zap:(t,v,p)=>{sfx.noise(t,.12,{f:5000,type:'highpass',vol:.4*v,pan:p});sfx.tone(t,.1,{f:900,f2:200,type:'square',vol:.16*v,pan:p})},
  boom:(t,v,p)=>{sfx.noise(t,.5,{f:900,f2:120,type:'lowpass',vol:.7*v,pan:p});sfx.tone(t,.4,{f:120,f2:40,type:'sawtooth',vol:.5*v,pan:p})},
  crack:(t,v,p)=>{sfx.noise(t,.18,{f:1200,f2:300,type:'lowpass',vol:.5*v,pan:p});sfx.tone(t,.12,{f:180,f2:90,type:'square',vol:.2*v,pan:p})},
  pick:(t,v,p)=>{sfx.tone(t,.08,{f:660,type:'triangle',vol:.25*v,pan:p});sfx.tone(t+.07,.12,{f:990,type:'triangle',vol:.25*v,pan:p})},
  heal:(t,v,p)=>{[660,880,1175].forEach((f,i)=>sfx.tone(t+i*.06,.16,{f,type:'sine',vol:.22*v,pan:p}))},
  revive:(t,v,p)=>{sfx.noise(t,.5,{f:900,f2:3800,type:'bandpass',q:1,vol:.4*v,pan:p});[392,523,659,784,1047].forEach((f,i)=>sfx.tone(t+i*.09,.3,{f,type:'triangle',vol:.26*v,pan:p}))},
  draw:(t,v,p)=>{sfx.tone(t,.5,{f:180,f2:420,type:'sawtooth',vol:.12*v,pan:p});sfx.noise(t,.45,{f:700,f2:1600,q:1.2,vol:.14*v,pan:p})},
  fire:(t,v,p)=>{sfx.noise(t,.3,{f:900,f2:3800,q:2,vol:.45*v,pan:p});sfx.tone(t,.2,{f:420,f2:900,type:'sawtooth',vol:.16*v,pan:p});sfx.noise(t+.05,.2,{f:5000,type:'highpass',vol:.2*v,pan:p})},
  quake:(t,v,p)=>{sfx.tone(t,.6,{f:90,f2:32,type:'sine',vol:.95*v,pan:p});sfx.noise(t,.5,{f:600,f2:120,type:'lowpass',vol:.7*v,pan:p})}};
// ---- hero voices: each hero's basic attack + abilities get their own sound. Names are wired to events in 08 (and predictAct). ----
const bowS=k=>(t,v,p)=>{sfx.tone(t,.11+k*.03,{f:260+k*70,f2:110,type:'triangle',vol:(.34+k*.08)*v,pan:p});sfx.noise(t,.1+k*.05,{f:2200+k*900,f2:900,q:1.4,vol:(.3+k*.1)*v,pan:p});if(k>1)sfx.tone(t+.01,.18,{f:90,f2:50,vol:.3*v,pan:p})};
Object.assign(SND,{
  // NINJA: light, quick, airy
  kick:(t,v,p)=>{sfx.noise(t,.08,{f:1500,f2:600,q:1.6,vol:.5*v,pan:p});sfx.tone(t,.07,{f:220,f2:90,type:'triangle',vol:.3*v,pan:p})},
  shuri:(t,v,p)=>{sfx.tone(t,.14,{f:2600,f2:1500,vol:.16*v,pan:p});sfx.noise(t,.12,{f:6000,f2:3000,type:'highpass',vol:.22*v,pan:p})},
  // BRUNO: heavy, low, gravelly
  slam:(t,v,p)=>{sfx.tone(t,.38,{f:120,f2:36,vol:.9*v,pan:p});sfx.noise(t,.28,{f:800,f2:140,type:'lowpass',vol:.7*v,pan:p});sfx.noise(t+.02,.06,{f:2200,type:'highpass',vol:.25*v,pan:p})},
  rush:(t,v,p)=>{sfx.noise(t,.4,{f:300,f2:900,type:'lowpass',vol:.7*v,pan:p});sfx.tone(t,.35,{f:60,f2:150,type:'sawtooth',vol:.32*v,pan:p});sfx.tone(t+.28,.14,{f:140,f2:50,type:'square',vol:.4*v,pan:p})},
  stomp:(t,v,p)=>{sfx.tone(t,.5,{f:85,f2:28,vol:.95*v,pan:p});sfx.noise(t,.35,{f:500,f2:100,type:'lowpass',vol:.7*v,pan:p});sfx.noise(t+.06,.3,{f:3000,f2:1200,q:.7,vol:.25*v,pan:p})},
  // WADE: sharp, wooden, thin whooshes
  jab:(t,v,p)=>{sfx.noise(t,.1,{f:900,f2:2600,q:4,vol:.5*v,pan:p});sfx.tone(t,.09,{f:520,f2:760,type:'triangle',vol:.2*v,pan:p})},
  jav:(t,v,p)=>{sfx.noise(t,.24,{f:1100,f2:4200,q:5,vol:.5*v,pan:p});sfx.tone(t,.12,{f:320,f2:190,type:'triangle',vol:.28*v,pan:p})},
  volley:(t,v,p)=>{for(let i=0;i<5;i++)sfx.noise(t+i*.035,.16,{f:1300+i*350,f2:4500,q:4,vol:.32*v,pan:p});sfx.tone(t,.3,{f:240,f2:140,type:'sawtooth',vol:.2*v,pan:p})},
  // NURSE: soft chimes
  tap:(t,v,p)=>{sfx.tone(t,.09,{f:1320,vol:.22*v,pan:p});sfx.tone(t+.04,.12,{f:1980,vol:.14*v,pan:p})},
  orb:(t,v,p)=>{sfx.tone(t,.22,{f:520,f2:1040,vol:.24*v,pan:p});sfx.tone(t+.05,.2,{f:780,f2:1560,vol:.12*v,pan:p});sfx.noise(t,.2,{f:5000,type:'highpass',vol:.08*v,pan:p})},
  field:(t,v,p)=>{[392,523,659].forEach((f,i)=>sfx.tone(t+i*.07,.5,{f,type:'triangle',vol:.16*v,pan:p}));sfx.noise(t,.5,{f:1500,f2:3500,q:.8,vol:.1*v,pan:p})},
  // ARCHEON: bow twang (bow1/2/3 = draw level), arrow thunk, leap, big arrow
  bow1:bowS(0),bow2:bowS(1),bow3:bowS(2),
  arrowhit:(t,v,p)=>{sfx.tone(t,.1,{f:150,f2:70,type:'triangle',vol:.6*v,pan:p});sfx.noise(t,.05,{f:2600,type:'highpass',vol:.25*v,pan:p})},
  leap:(t,v,p)=>{sfx.noise(t,.22,{f:500,f2:2400,q:1,vol:.4*v,pan:p});sfx.tone(t,.15,{f:200,f2:420,vol:.12*v,pan:p})},
  titan:(t,v,p)=>{sfx.noise(t,.8,{f:4500,f2:200,type:'lowpass',vol:.7*v,pan:p});sfx.tone(t,.6,{f:70,f2:230,type:'sawtooth',vol:.35*v,pan:p});sfx.tone(t+.05,.35,{f:140,f2:40,vol:.5*v,pan:p})},
  // THOR: thunder and metal
  hamSwing:(t,v,p)=>{sfx.noise(t,.34,{f:180,f2:1100,q:1.2,vol:.7*v,pan:p});sfx.tone(t,.3,{f:100,f2:55,type:'sawtooth',vol:.28*v,pan:p})},
  punch:(t,v,p)=>{sfx.tone(t,.1,{f:170,f2:70,type:'triangle',vol:.55*v,pan:p});sfx.noise(t,.06,{f:1200,type:'lowpass',vol:.4*v,pan:p})},
  hamThrow:(t,v,p)=>{sfx.noise(t,.3,{f:500,f2:3800,q:3,vol:.45*v,pan:p});sfx.tone(t,.22,{f:120,f2:480,type:'sawtooth',vol:.25*v,pan:p});for(let i=0;i<3;i++)sfx.noise(t+.04+i*.07,.05,{f:6500,type:'highpass',vol:.3*v,pan:p})},
  hamHit:(t,v,p)=>{sfx.tone(t,.28,{f:620,f2:560,type:'square',vol:.2*v,pan:p});sfx.tone(t,.22,{f:930,vol:.18*v,pan:p});sfx.tone(t,.2,{f:150,f2:45,type:'triangle',vol:.8*v,pan:p});sfx.noise(t,.07,{f:6000,type:'highpass',vol:.4*v,pan:p})},
  hamWall:(t,v,p)=>{sfx.tone(t,.5,{f:480,f2:440,type:'square',vol:.18*v,pan:p});sfx.tone(t,.35,{f:100,f2:34,vol:.85*v,pan:p});sfx.noise(t,.2,{f:900,f2:200,type:'lowpass',vol:.6*v,pan:p});sfx.noise(t+.02,.12,{f:7000,type:'highpass',vol:.3*v,pan:p})},
  hamPick:(t,v,p)=>{sfx.tone(t,.1,{f:420,f2:840,type:'square',vol:.12*v,pan:p});sfx.noise(t+.05,.09,{f:6500,type:'highpass',vol:.3*v,pan:p});sfx.tone(t+.06,.12,{f:1100,type:'triangle',vol:.18*v,pan:p})},
  recall:(t,v,p)=>{sfx.noise(t,.45,{f:3500,f2:600,q:2,vol:.5*v,pan:p});sfx.tone(t,.4,{f:900,f2:220,type:'sawtooth',vol:.2*v,pan:p});sfx.noise(t+.38,.08,{f:6500,type:'highpass',vol:.4*v,pan:p});sfx.tone(t+.4,.12,{f:600,f2:300,type:'square',vol:.15*v,pan:p})},
  thorCharge:(t,v,p)=>{sfx.tone(t,1.1,{f:55,f2:380,type:'sawtooth',vol:.3*v,pan:p});sfx.tone(t,1.1,{f:700,f2:3000,type:'square',vol:.07*v,pan:p});sfx.noise(t,1.1,{f:200,f2:1500,q:1,vol:.3*v,pan:p});for(let i=0;i<10;i++)sfx.noise(t+.1+i*.1,.045,{f:5500+Math.random()*2500,type:'highpass',vol:(.12+i*.035)*v,pan:p})},
  thorStrike:(t,v,p)=>{sfx.noise(t,.09,{f:7000,type:'highpass',vol:.9*v,pan:p});sfx.noise(t,.7,{f:1400,f2:90,type:'lowpass',vol:.8*v,pan:p});sfx.tone(t,.7,{f:75,f2:26,vol:.9*v,pan:p});sfx.tone(t,.2,{f:2200,f2:280,type:'sawtooth',vol:.25*v,pan:p});sfx.noise(t+.12,1.1,{f:420,f2:60,type:'lowpass',vol:.4*v,pan:p});for(let i=0;i<4;i++)sfx.noise(t+.1+i*.06,.05,{f:6000,type:'highpass',vol:.3*v,pan:p})},
  zapHit:(t,v,p)=>{sfx.noise(t,.1,{f:5000,type:'highpass',vol:.5*v,pan:p});sfx.tone(t,.14,{f:1400,f2:180,type:'square',vol:.2*v,pan:p});sfx.noise(t+.05,.08,{f:6500,type:'highpass',vol:.3*v,pan:p})},
  // WEBBER: silk and thuds
  webPunch:(t,v,p)=>{sfx.noise(t,.1,{f:900,f2:2600,q:1.5,vol:.4*v,pan:p});sfx.tone(t+.03,.08,{f:200,f2:90,type:'triangle',vol:.4*v,pan:p})},
  webShot:(t,v,p)=>{sfx.noise(t,.18,{f:900,f2:4200,q:4,vol:.45*v,pan:p});sfx.tone(t,.14,{f:520,f2:1500,type:'triangle',vol:.22*v,pan:p});sfx.noise(t+.1,.05,{f:7000,type:'highpass',vol:.15*v,pan:p})},
  webPull:(t,v,p)=>{sfx.tone(t,.4,{f:260,f2:900,type:'triangle',vol:.22*v,pan:p});sfx.noise(t,.4,{f:1200,f2:5000,q:2,vol:.25*v,pan:p});sfx.noise(t+.36,.06,{f:6500,type:'highpass',vol:.3*v,pan:p})},
  webKick:(t,v,p)=>{sfx.tone(t,.2,{f:150,f2:55,type:'triangle',vol:.8*v,pan:p});sfx.noise(t,.1,{f:1500,f2:300,type:'lowpass',vol:.5*v,pan:p});sfx.tone(t+.02,.12,{f:900,f2:600,type:'square',vol:.1*v,pan:p})},
  webGround:(t,v,p)=>{sfx.noise(t,.28,{f:1800,f2:300,type:'lowpass',vol:.5*v,pan:p});sfx.tone(t,.2,{f:420,f2:180,type:'triangle',vol:.25*v,pan:p});for(let i=0;i<4;i++)sfx.noise(t+.12+i*.05,.04,{f:6000+i*500,type:'highpass',vol:.2*v,pan:p})},
  webChaos:(t,v,p)=>{sfx.noise(t,1,{f:300,f2:3200,q:2,vol:.5*v,pan:p});sfx.tone(t,1,{f:180,f2:640,type:'sawtooth',vol:.18*v,pan:p});for(let i=0;i<4;i++)sfx.noise(t+i*.25,.2,{f:1500,f2:5000,q:3,vol:.3*v,pan:p})},
  webHit:(t,v,p)=>{sfx.noise(t,.08,{f:5500,type:'highpass',vol:.35*v,pan:p});sfx.tone(t,.12,{f:1500,f2:700,type:'triangle',vol:.2*v,pan:p})}});
function snd(name,x,y){if(!sfx.ok()||!SND[name])return;let v=1,p=0;
  if(x!==undefined&&me){const d=Math.hypot(x-me.x,y-me.y);v=Math.pow(clamp(1-d/700,0,1),1.4);p=clamp((x-me.x)/450,-1,1)*.9;if(v<.02)return}
  try{SND[name](sfx.now(),v,p)}catch{}}
// footsteps: hear nearby walkers, run = loud and far, walk = quiet; bushes rustle instead
function footsteps(e,now,hearable){
  if(e.m!=='run'&&e.m!=='walk'){e.stepAcc=.25;return}
  const run=e.m==='run';e.stepAcc=(e.stepAcc||0)+DT;if(e.stepAcc<(run?.27:.45))return;e.stepAcc=0;
  const bush=inBush(e),mine=e===me;
  if(mine)snd(bush?'rustle':run?'run':'step');
  else{const d=Math.hypot(e.x-me.x,e.y-me.y),reach=run?520:240;if(d>=reach)return;
    const v=Math.pow(1-d/reach,1.2),p=clamp((e.x-me.x)/350,-1,1)*.9;if(!sfx.ok())return;try{SND[bush?'rustle':run?'run':'step'](sfx.now(),v*(e.clone?.6:1),p)}catch{}}}
// ---- squad HUD (top right): name + health bar left of a portrait, one row per squad member ----
const squadEl=$('squad'),squadRows=[];
function brutePortrait(g){g.save();g.beginPath();g.arc(17,18,13,0,7);g.clip();g.fillStyle='#c8672c';g.fillRect(0,0,34,34);g.fillStyle='#9aa0b8';g.fillRect(0,8,34,12);g.fillStyle='#e0463f';g.fillRect(14,2,6,8);g.fillStyle='#120d20';g.fillRect(7,14,20,4);g.fillStyle='#ffd447';g.fillRect(11,15,3,2);g.fillRect(20,15,3,2);g.restore();g.strokeStyle='#120d20';g.lineWidth=2;g.beginPath();g.arc(17,18,13,0,7);g.stroke()}
function trapperPortrait(g){g.save();g.beginPath();g.arc(17,18,13,0,7);g.clip();g.fillStyle='#6b8f3e';g.fillRect(0,0,34,34);g.fillStyle='#4e6b2c';g.fillRect(0,4,34,16);g.fillStyle='#f2c199';g.fillRect(8,14,18,9);g.fillStyle='#120d20';g.fillRect(11,16,4,4);g.fillRect(20,16,4,4);g.fillStyle='#a0703a';g.fillRect(0,26,34,4);g.restore();g.strokeStyle='#120d20';g.lineWidth=2;g.beginPath();g.arc(17,18,13,0,7);g.stroke()}
function portrait(e){const c=document.createElement('canvas');c.width=c.height=34;c.className='mico';const g=c.getContext('2d');
  g.fillStyle='#3a3260';g.fillRect(0,0,34,34);if(e.hero==='thor'){thorPortrait(g);return c}if(e.hero==='brute'){brutePortrait(g);return c}if(e.hero==='trapper'){trapperPortrait(g);return c}if(e.hero==='support'){supportPortrait(g);return c}if(e.hero==='archeon'){archeonPortrait(g);return c}if(e.hero==='webber'){webberPortrait(g);return c}g.save();g.beginPath();g.arc(17,18,13,0,7);g.clip();
  g.fillStyle=e.col||'#2e3358';g.fillRect(0,0,34,34);g.fillStyle='#ff4b5e';g.fillRect(0,8,34,5);g.fillStyle='#f2c199';g.fillRect(0,16,34,8);
  g.fillStyle='#120d20';g.fillRect(9,18,4,4);g.fillRect(21,18,4,4);g.restore();g.strokeStyle='#120d20';g.lineWidth=2;g.beginPath();g.arc(17,18,13,0,7);g.stroke();g.fillStyle='#ff4b5e';g.fillRect(2,8,7,3);return c}
const squadList=()=>[me,...bots.filter(b=>b.team===me.team&&!b.clone)];
function updateSquad(){if(!me)return;const list=squadList();
  while(squadRows.length<list.length){const el=document.createElement('div');el.className='mate';el.innerHTML='<div class="mtxt"><div class="mname"></div><div class="hpbar"><i></i><b></b></div></div>';el.appendChild(portrait(list[squadRows.length]));squadEl.appendChild(el);squadRows.push({el,k:''})}
  list.forEach((e,i)=>{const r=squadRows[i];if(r&&r.h!==e.hero){r.h=e.hero;const o=r.el.querySelector('.mico'),n=portrait(e);if(o)o.replaceWith(n);else r.el.appendChild(n)}});
  while(squadRows.length>list.length)squadRows.pop().el.remove();
  list.forEach((e,i)=>{const r=squadRows[i],hp=Math.max(0,Math.ceil(e.hp)),k=e.n+'|'+hp;if(r.k===k)return;r.k=k;
    r.el.querySelector('.mname').textContent=e.n;const bar=r.el.querySelector('i');const pc=Math.min(100,hp/(e.mhp||100)*100);bar.style.width=pc+'%';bar.style.background=pc>50?'#6dff8a':pc>25?'#ffd447':'#ff5d5d';
    r.el.querySelector('b').textContent=hp;r.el.classList.toggle('dead',hp<=0)})}
$('snd').onclick=()=>{sfx.on=!sfx.on;$('snd').textContent='Sound: '+(sfx.on?'on':'off');if(sfx.on){sfx.init();snd('ready')}};
$('snd').textContent='Sound: '+(sfx.on?'on':'off');

const canvas=$('canvas'),ctx=canvas.getContext('2d'),BLUE='#4cc9ff';
const TEAMCOL=['#ff5d5d','#4cc9ff'],BOT={range:HERO.range,wind:BOTK.wind},seenByMe=()=>true; // the server/Match only sends what you may see
