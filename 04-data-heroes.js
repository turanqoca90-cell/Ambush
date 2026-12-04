// ==SHARED-START==
const TICK_RATE=30,DT=1/TICK_RATE,MAP_W=1920,MAP_H=1152,RADIUS=16,WALK_THRESHOLD=.65,DEADZONE=.15;
// Ability numbers per hero. All placeholder numbers, open to change.
const ABIL={name:'Shuriken',damage:15,cooldown:2,speed:560,range:380,radius:6}; // NINJA ability (hold button, drag to aim, release to throw; tap = auto-aim)
const ULT={name:'Shadow Clone',hp:30,duration:10000,damage:15,cooldown:.6,rate:.3,perDmg:.3}; // NINJA ultimate; rate/perDmg (charge from time and damage dealt, carries between rounds) apply to EVERY hero
const CHARGE={damage:20,cooldown:6,dist:240,ticks:8}; // BRUTE ability: dash `dist` px in `ticks` ticks, stops at the first enemy / wall
const QUAKE={damage:35,radius:170}; // BRUTE ultimate: shock wave around the Brute
const TRAP={damage:25,root:1200,radius:30,arm:600,max:3,place:70,cooldown:6}; // TRAPPER ability: hidden bear trap, bites the first enemy that steps on it
const THOR={swing:25,punch:10,punchCd:.26,punchRange:56,throw:10,recall:10,speed:1150,range:620,reach:2400,radius:11,rspeed:780,cooldown:6,recallCd:3,bolt:28,boltR:380,root:900,charge:1100,spin:1000,spinSlow:.5}; // THOR: hammer swing / punch without hammer / throw / recall / lightning ultimate
const JAV={damage:30,cooldown:1.5,speed:720,range:560,radius:7,pick:30}; // TRAPPER ability (aimed button): throw the javelin, then walk over it to pick it up again
const VOLLEY={n:5,damage:16,spread:.12,speed:760,range:480}; // TRAPPER ultimate: fan of spears (not picked up again)
const GAS={radius:150,solid:7500,fade:2500,life:10000,cooldown:14,range:190}; // NINJA ability 2 (plain button): smoke bomb, 5x5 tiles (160 px) circle, solid 7.5 s then shrinks away over 2.5 s
const STOMP={damage:10,radius:125,push:120,cooldown:9}; // BRUTE ability 2 (plain button): Stomp, hurts + knocks back + interrupts nearby enemies, lights barrels
const BARREL={damage:35,radius:105,fuse:350,chain:220}; // explosive barrels: blast hurts EVERYONE in range (needs line of sight), breaks crates, chains to other barrels
const HEAL={amount:35,speed:520,range:430,radius:8,cooldown:2.5}; // SUPPORT ability (aimed): heal orb, heals the first wounded teammate it touches
const MEND={radius:95,life:3500,every:500,amount:7,cooldown:14}; // SUPPORT ability 2 (plain button): mending field that heals teammates standing in it
const REVIVE={hp:.5,heal:45,radius:240}; // SUPPORT ultimate: bring back a dead teammate at half health (no dead teammate: heal everyone nearby)
const ARCH={lv:[{dmg:12,range:260,speed:620},{dmg:20,range:380,speed:760},{dmg:30,range:520,speed:920}],draw:[450,900],cd:.5,radius:6,dash:170,drawSlow:.5}; // ARCHEON bow: 3 draw levels (ms to reach level 2 / 3), dash
const FIRE={damage:10,burn:6,ticks:4,every:1000,cooldown:8,speed:760,range:420,radius:8}; // ARCHEON ability: fire arrow + burn per second
const BIG={damage:55,speed:900,range:1500,radius:30}; // ARCHEON ultimate
const WEBT={damage:20,knock:90,speed:800,range:420,radius:9,cooldown:7,pull:900}; // WEBBER ability: web line, pulls him to a wall / enemy (pull px per second), enemy gets a kick
const WEBZ={radius:125,life:5000,cooldown:12,range:190}; // WEBBER ability 2: ground web zone (thrown like the smoke bomb)
const CHAOS={spin:1000,range:320,damage:20,slow:3000,rays:4}; // WEBBER ultimate: spin for `spin` ms, 4 rays sweep 360 degrees, each enemy reached once
const WEBSLOW=.5; // speed multiplier of any web slow (never stacks with other slows)
const DASHCD=7; // ARCHEON dash cooldown (s)
const BUSH_MULT=1.35; // NINJA passive: faster while standing in a bush
// ---- heroes: stats + the texts the Characters panel shows. Add new heroes here. ----
const HEROES={
  ninja:{id:'ninja',name:'Ninja',role:'Assassin',color:'#3d4478',tag:'Fast and fragile. Strikes from the bushes, then vanishes.',
    hp:100,armor:0,damage:15,range:70,halfArc:.95,cooldown:.34,swingMs:150,walk:95,run:200,autoAim:220,
    basic:{name:'Kick',text:'Quick melee kick. 15 damage, short range, very fast: bam, wait, bam, wait.'},
    passive:{name:'Bush Runner',text:'Moves 35% faster while standing in a bush.'},
    ab:{name:'Shuriken',label:'THROW',cooldown:ABIL.cooldown,range:ABIL.range,text:'Throw a star: 15 damage, 2 s cooldown. Hold the button and drag to aim, or tap to auto-aim.'},
    ab2:{name:'Smoke Bomb',label:'SMOKE',cooldown:GAS.cooldown,text:'Tap to lob a smoke bomb. It fills a big round area (about 9x9 tiles) with thick smoke for about 7 s, then slowly thins away. Your team sees through it; enemies cannot see your team inside it (attacking or standing right next to someone gives you away), and an enemy standing in it sees none of your team at all. 14 s cooldown.'},
    ult:{name:'Shadow Clone',label:'CLONE',text:'A clone fights beside you for 10 s (30 HP, 15 damage kicks). Charges over time and by dealing damage.'}},
  brute:{id:'brute',name:'Bruno',role:'Tank',color:'#c8672c',tag:'Slow and sturdy. Smashes into fights and punishes anyone who gets close.',
    hp:120,armor:.05,damage:30,range:78,halfArc:1.15,cooldown:.95,swingMs:260,windup:100,walk:80,run:165,autoAim:230,
    basic:{name:'Slam',text:'Heavy slam in a wide arc. 30 damage. Slow swing and a long pause between slams.'},
    passive:{name:'Thick Skin',text:'Takes 5% less damage from everything.'},
    ab:{name:'Charge',label:'CHARGE',cooldown:CHARGE.cooldown,range:CHARGE.dist,text:'Dash forward 240 px and crash into the first enemy for 20 damage. Smashes straight through stone walls and crates (water and barrels stop it). 6 s cooldown. Hold and drag to aim, or tap to auto-aim.'},
    ab2:{name:'Stomp',label:'STOMP',cooldown:STOMP.cooldown,text:'Tap to stomp the ground: enemies within 125 px take 10 damage, are knocked back and lose their wind-up or dash. Lights nearby barrels. 9 s cooldown.'},
    ult:{name:'Ground Quake',label:'QUAKE',text:'A shock wave hits every enemy within 170 px for 35 damage (walls block it). Charges over time and by dealing damage.'}},
  trapper:{id:'trapper',name:'Wade',role:'Trapper',color:'#6b8f3e',tag:'Patient hunter. Throws a javelin, hides bear traps, and picks off whoever gets pinned.',
    hp:110,armor:0,damage:18,range:112,halfArc:.5,cooldown:.55,swingMs:240,windup:220,walk:88,run:182,autoAim:240,
    basic:{name:'Spear Jab',text:'Very long, narrow thrust. 18 damage, the longest reach of any hero, but the jab has a slow wind-up.'},
    passive:{name:'Hidden Jaws',text:'Your traps are invisible to enemies. Only your team can see them.'},
    ab:{name:'Javelin',label:'JAVELIN',cooldown:JAV.cooldown,range:JAV.range,text:'Hurl your javelin for 30 damage, long range. You only have one: walk over it to pick it up again. Hold and drag to aim, or tap to auto-aim.'},
    ab2:{name:'Bear Trap',label:'TRAP',cooldown:TRAP.cooldown,text:'Tap to plant a hidden trap at your feet (max 3, the oldest goes). The first enemy to step on it takes 25 damage and is rooted for 1.2 s. 6 s cooldown.'},
    ult:{name:'Spear Volley',label:'VOLLEY',text:'Fire a fan of 5 spears at the nearest enemy (or straight ahead), 16 damage each (closer = more of them hit). Charges over time and by dealing damage.'}}};
HEROES.thor={id:'thor',name:'Thor',role:'Tank',color:'#3b6fc8',tag:'God of thunder. Slow, huge hammer blows, a throwable hammer, and punches when it is gone.',
  hp:125,armor:0,damage:THOR.swing,range:88,halfArc:1.2,cooldown:1.25,swingMs:340,windup:280,walk:74,run:150,autoAim:230,
  basic:{name:'Hammer Swing',text:'Slow, heavy swing: 25 damage in a wide arc. With no hammer in hand you punch instead: fast 10 damage hits at short range.'},
  passive:{name:'Stormborn',text:'Immune to special effects: no burning, rooting or slowing from enemy abilities. He still takes the damage.'},
  ab:{name:'Hammer Throw',label:'HAMMER',cooldown:THOR.cooldown,range:THOR.range,text:'Spin your hammer for 1 s (you move at half speed), then hurl it in a straight line, very fast. It tears through every enemy in its path (10 damage each) until it slams into a wall, then lies there. Walk over it to pick it up, or recall it. 6 s cooldown. Hold and drag to aim, tap to auto-aim.'},
  ab2:{name:'Recall',label:'RECALL',cooldown:THOR.recallCd,text:'Tap to call your hammer back to your hand. It flies straight to you through walls and hits every enemy on the way for 10 damage. Works in flight or on the ground. 3 s cooldown.'},
  ult:{name:'Thunder Strike',label:'STRIKE',text:'Raise your hammer: a blue circle spreads around you for 1.1 s (you cannot move), then lightning strikes you and every enemy inside the circle, even behind walls: 28 damage and rooted for 0.9 s. Also snaps your hammer back into your hand. Charges over time and by dealing damage.'}};
HEROES.support={id:'support',name:'Nurse',role:'Support',color:'#d9558f',tag:'Keeps the squad alive. Heals from range and can bring a fallen teammate back.',
    hp:80,armor:0,damage:14,range:80,halfArc:.9,cooldown:.5,swingMs:170,walk:92,run:192,autoAim:220,
    basic:{name:'Staff Tap',text:'Quick tap with the staff. 14 damage, short range. Not why you are here.'},
    passive:{name:'Second Breath',text:'Regenerates 1 HP per second when you have not been hit for 4 s.'},
    ab:{name:'Heal Orb',label:'HEAL',cooldown:HEAL.cooldown,range:HEAL.range,text:'Throw a glowing orb that heals the first wounded teammate it touches for 35 HP. 2.5 s cooldown. Hold and drag to aim, or tap to auto-aim the most hurt-looking teammate. Healing charges your ultimate.'},
    ab2:{name:'Mending Field',label:'FIELD',cooldown:MEND.cooldown,text:'Tap to drop a field at your feet for 3.5 s: you and teammates inside heal 7 HP every half second. 14 s cooldown.'},
    ult:{name:'Second Wind',label:'REVIVE',text:'Bring a fallen teammate back at half health, next to you. If nobody has fallen, heal every teammate within 240 px for 45. Charges over time, by dealing damage and by healing.'}};
HEROES.archeon={id:'archeon',name:'Archeon',role:'Archer',color:'#2f8f7a',tag:'Patient marksman. The longer the draw, the farther the arrow.',
  hp:90,armor:0,damage:ARCH.lv[0].dmg,range:ARCH.lv[1].range,halfArc:.3,cooldown:ARCH.cd,swingMs:200,walk:88,run:180,autoAim:380,
  basic:{name:'Longbow',text:'Hold to draw through 3 levels: 12 / 20 / 30 damage, each flying farther. Release to shoot. You move at half speed while drawing.'},
  passive:{name:'Marksman',text:'A fully drawn arrow flies the farthest and fastest.'},
  ab:{name:'Fire Arrow',label:'FIRE',cooldown:FIRE.cooldown,range:FIRE.range,text:'Instant burning arrow: 10 damage, then 6 per second for 4 s. 8 s cooldown.'},
  ab2:{name:'Escape Dash',label:'DASH',cooldown:DASHCD,text:'Launch yourself the way you are facing. 7 s cooldown.'},
  ult:{name:'Titan Arrow',label:'TITAN',text:'A huge arrow that flies very far, pierces every enemy for 55 damage and smashes through walls and crates. Charges over time and by dealing damage.'}};
HEROES.webber={id:'webber',name:'Webber',role:'Trapper',color:'#d9a21b',tag:'Slippery web slinger. Swings across the map on a web line and slows everyone caught in his webs.',
  hp:95,armor:0,damage:16,range:62,halfArc:.45,cooldown:.45,swingMs:170,windup:120,walk:90,run:188,autoAim:220,
  basic:{name:'Punch',text:'Quick straight punch, narrow and short. 16 damage, a short wind-up and a short pause.'},
  passive:{name:'Sure Footing',text:'Mud does not slow him down.'},
  ab:{name:'Web Throw',label:'WEB',cooldown:WEBT.cooldown,range:WEBT.range,text:'Shoot a web line (fast, 420 px). It pulls you to the first wall it hits, or to the first enemy it hits, where you kick them for 20 damage and knock them back. A miss does nothing. Water does not catch it. 7 s cooldown. Hold and drag to aim, tap to auto-aim.'},
  ab2:{name:'Ground Web',label:'GROUND',cooldown:WEBZ.cooldown,text:'Tap to throw a web onto the ground ahead (like a smoke bomb). Enemies inside move at half speed for 5 s. 12 s cooldown.'},
  ult:{name:'Web Chaos',label:'CHAOS',text:'Spin for 1 s (you cannot move) and fire webs all around. Walls block them. Every enemy within 320 px that a web reaches takes 20 damage once and moves at half speed for 3 s. Charges over time and by dealing damage.'}};
const HERO=HEROES.ninja,BUSHSP={walk:HERO.walk*BUSH_MULT,run:HERO.run*BUSH_MULT};
const heroOf=u=>HEROES[u.hero]||HERO;
const slowed=(h,k)=>({walk:h.walk*k,run:h.run*k});
const spOf=u=>u.spinAt?slowed(HEROES.thor,THOR.spinSlow):u.drawAt?slowed(HEROES.archeon,ARCH.drawSlow):u.slow&&!immune(u)?slowed(u.hero==='ninja'&&inBush(u)?BUSHSP:heroOf(u),WEBSLOW):u.hero==='ninja'&&inBush(u)?BUSHSP:heroOf(u); // u.slow (set each tick by Match) = web slow, never stacks with spin/draw slow; movement speeds of a unit
const immune=u=>u.hero==='thor'; // THOR passive: no burn, root or slow from enemies
const MUD_MULT=.6; // slow mud pits
const mirH=a=>[...a,...a.map(([x,y,w,h,t])=>[MAP_W-x-w,y,w,h,t])],mirV=a=>[...a,...a.map(([x,y,w,h,t])=>[x,MAP_H-y-h,w,h,t])];
// wall types (5th number): 0 stone (the Brute's Charge smashes it), 1 wooden crate (Charge or a barrel blast breaks it), 2 explosive barrel, 3 water (blocks walking only: sight and shots go over it). Broken things come back next round.
const QUARTER=[[224,160,32,256,0],[416,72,192,32,0],[608,272,32,192,0],[736,176,128,32,0],[336,300,32,32,1],[368,300,32,32,1],[336,332,32,32,1],[768,400,32,32,1],[800,400,32,32,1],[800,432,32,32,1],[480,150,30,30,2],[672,372,30,30,2],[820,300,30,30,2],[830,520,30,30,2]];
