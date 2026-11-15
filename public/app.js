/* Mommy Radar - app logic */
'use strict';

const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const KEY = 'mommyRadarDemo.v5';
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const icon = (n, c = '') => `<svg class="ic ${c}" aria-hidden="true"><use href="#ic-${n}"/></svg>`;
const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)} hr${m % 60 ? ' ' + (m % 60) + ' min' : ''}` : `${m} min`;

/* =====================================================================
   SETTINGS - edit these to customise the app
   ===================================================================== */

/* "Mommy's home!" button */
const HOME = {room:'foyer', resetMin:15, celebrateMs:3500, hearts:14};
const HOME_ROOM = HOME.room;

/* Tablet voice */
const VOICE = {
  enabled: true,
  phrases: ["Mommy's home!", "Time for hugs!"],
  delayMs: 900,
  rate: .95,
  pitch: 1.2,
  volume: 1,
  lang: 'en',
  prefer: ['Samantha', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Microsoft Zira', 'Karen', 'Moira', 'Tessa', 'Female']
};

/* Spoken alerts near the end of the timer */
const ALERTS = {
  enabled: true,
  warnAtSec: 60,
  warnHome: ["Mommy's almost done!", "One more minute!"],
  warnAway: ["Mommy's almost home!", "One more minute!"],
  doneHome: ["Mommy's all done!"],
  doneAway: ["Mommy will be home any second!"],
  doneDelayMs: 1100
};

/* Old wall "bloop" sound (off by default - see PULSE.wallSounds) */
const SOUND = {volume:.35, everyWall:true, gap:.11, high:620, low:300};

/* Heartbeat pulse sound + the pink dot's thump (kept in sync) */
const PULSE = {
  enabled: true,
  bpm: 56,             // calm beats per minute
  volume: .7,          // 0 ... 1
  lub: 60,             // pitch of the first, stronger beat (Hz) - lower = deeper
  dub: 48,             // pitch of the second, softer beat (Hz)
  dubAt: .28,          // when the "dub" lands, as part of one beat (0 ... 1)
  dubStrength: .6,     // how loud the "dub" is compared to the "lub"
  tone: 320,           // muffle filter: lower = softer, more "through a stethoscope"
  speakerBoost: .35,   // quiet overtone so tablet speakers can hear the low beat
  wallSounds: false,   // true = also play the old bloop when waves hit walls
  speedUp: true,       // heartbeat quickens near the end of the countdown
  rampSec: 60,         // start speeding up when this many seconds are left
  fastBpm: 100,        // beats per minute right at 00:00
  ease: 1.5            // how quickly the heart changes speed (higher = snappier)
};

/* Room Finder cards ("add" = minutes added to the clock) */
const FINDER = [
  {room:'masterbath', name:'Bathroom',       art:'bath',    add:25, act:'In the bathroom',       icon:'tub'},
  {room:'master',     name:'Master',         art:'bed',     add:30, act:'In the master bedroom', icon:'bed'},
  {room:'kitchen',    name:'Kitchen',        art:'kitchen', add:15, act:'In the kitchen',        icon:'pan'},
  {room:'away',       name:'Left the house', art:'away'}
];
const FINDER_ALWAYS_ADD = false;

/* Places Mommy can go (min = default minutes until home) */
const PLACES = [
  {id:'store',   name:'Grocery store',  icon:'cart',    min:45,  went:'went to the <b>grocery store</b>'},
  {id:'work',    name:'Work',           icon:'work',    min:480, went:'is at <b>work</b>'},
  {id:'school',  name:'School pickup',  icon:'school',  min:30,  went:'went to <b>school pickup</b>'},
  {id:'gym',     name:'Gym',            icon:'gym',     min:75,  went:'went to the <b>gym</b>'},
  {id:'doctor',  name:'Doctor',         icon:'doctor',  min:90,  went:'went to the <b>doctor</b>'},
  {id:'friend',  name:"Friend's house", icon:'friends', min:120, went:"is at a <b>friend's house</b>"},
  {id:'errands', name:'Errands',        icon:'bag',     min:60,  went:'is running <b>errands</b>'},
  {id:'dinner',  name:'Out to eat',     icon:'dining',  min:120, went:'went <b>out to eat</b>'},
  {id:'other',   name:'Somewhere else', icon:'pin',     min:30,  went:'is <b>out</b>'}
];

/* Quick activities (set the time exactly) */
const ACTS = [
  {name:'Taking a bath',   icon:'tub',    room:'masterbath', min:30},
  {name:'Shower',          icon:'shower', room:'masterbath', min:15},
  {name:'Getting dressed', icon:'hanger', room:'master',     min:10},
  {name:'Resting',         icon:'moon',   room:'master',     min:20},
  {name:'Cooking',         icon:'pan',    room:'kitchen',    min:45},
  {name:'Snack time',      icon:'jar',    room:'kitchen',    min:10},
  {name:'Left the house',  icon:'car',    room:'away'}
];

/* 3-2-1-GO */
const COUNTDOWN = {enabled:true, from:3, stepMs:800, goWord:'GO', beep:660, goBeep:1320, goBeepSec:.4, startAfterDing:true};

const WALL  = {flashTime:.7, maxWidth:5, splashSize:12, minBright:.4};
const WAVE  = {period:2, from:13, startOpacity:.55};
const ADJUST = {minLeft:60000};
const SWEEP_SECONDS = 4;   // keep in sync with dur="4s" in index.html

/* =====================================================================
   SAVED STATE
   ===================================================================== */
const HOME_LABEL = 'Mommy will be back in';
const AWAY_LABEL = 'Mommy will be home in';
const DEF = {label:HOME_LABEL, act:'', actIcon:'mom', total:HOME.resetMin*60000, remaining:HOME.resetMin*60000,
             endAt:null, running:false, finished:false, room:'kitchen', sound:true,
             awayDest:'store', awayTimes:{}, home:false};
let T;
try { T = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY)) || {}); } catch(e){ T = {...DEF}; }
if (!T.awayTimes || typeof T.awayTimes !== 'object') T.awayTimes = {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(T)); } catch(e){} };

const PICKABLE = new Set(FINDER.map(f => f.room).filter(r => r !== 'away'));
const placeById = id => PLACES.find(p => p.id === id) || PLACES[0];
const placeMin = p => T.awayTimes[p.id] || p.min;

/* =====================================================================
   FLOOR PLAN (pixel coordinates from the floor-plan image)
   ===================================================================== */
const PLAN = {cx:432.5, cy:902.5, s:0.195};
const PLAN_TRANSFORM = `translate(200 200) scale(${PLAN.s}) translate(${-PLAN.cx} ${-PLAN.cy})`;
const toView = (x, y) => [200 + (x - PLAN.cx) * PLAN.s, 200 + (y - PLAN.cy) * PLAN.s];

const rooms = [
  {id:'gameroom',   name:'Gameroom',       icon:'game',   pts:'485,22 820,22 820,450 660,450 660,505 485,505'},
  {id:'down',       name:'Stairs Down',    icon:'down',   pts:'310,440 480,440 480,500 310,500'},
  {id:'backhall',   name:'Back Hall',      icon:'walk',   pts:'310,505 565,505 565,682 310,682'},
  {id:'wic',        name:'Walk-in Closet', short:'Closet', icon:'hanger', pts:'565,510 820,510 820,682 565,682'},
  {id:'living',     name:'Living Room',    short:'Living', icon:'sofa',   pts:'40,682 452,682 452,995 40,995'},
  {id:'up',         name:'Upstairs',       icon:'up',     pts:'456,745 540,745 540,985 456,985'},
  {id:'master',     name:'Master Bedroom', short:'Master', icon:'bed',    pts:'545,685 820,685 820,990 545,990'},
  {id:'dining',     name:'Dining Room',    short:'Dining', icon:'dining', pts:'40,995 410,995 410,1215 40,1215'},
  {id:'bath',       name:'Hall Bath',      short:'Bath',   icon:'toilet', pts:'412,995 592,995 592,1092 476,1092 476,1168 412,1168', lx:503, ly:1035, es:46},
  {id:'masterbath', name:'Bathroom',       short:'Bath',   icon:'tub',    pts:'597,995 820,995 820,1250 597,1250'},
  {id:'hallway',    name:'Hallway',        icon:'steps',  pts:'412,1170 540,1170 540,1250 412,1250'},
  {id:'kitchen',    name:'Kitchen',        icon:'pan',    pts:'45,1215 298,1215 298,1525 268,1525 232,1565 128,1565 92,1525 88,1460 45,1460'},
  {id:'pantry',     name:'Pantry',         icon:'jar',    pts:'45,1460 88,1460 88,1520 45,1520'},
  {id:'foyer',      name:'Foyer',          icon:'door',   pts:'300,1215 410,1215 410,1390 300,1390'},
  {id:'utility',    name:'Laundry',        icon:'washer', pts:'465,1252 820,1252 820,1390 410,1390 410,1332 465,1332'},
  {id:'porch',      name:'Covered Porch',  short:'Porch', icon:'porch',  pts:'300,1390 405,1390 405,1525 300,1525'},
  {id:'garage',     name:'Garage',         icon:'car',    pts:'405,1395 825,1395 825,1785 405,1785'}
];
const fixtures = [
  {label:'Clo', pts:'660,452 820,452 820,505 660,505'},
  {label:'Clo', pts:'542,1170 595,1170 595,1250 542,1250'},
  {label:'Clo', pts:'410,1252 465,1252 465,1330 410,1330'},
  {label:'A/C', pts:'478,1100 540,1100 540,1166 478,1166'},
  {label:'F/P', pts:'205,632 300,632 300,682 205,682'}
];
const AWAY = {x:190, y:1690};
const AWAY_WAVE = 42;

const parsePts = pts => pts.trim().split(/\s+/).map(s => s.split(',').map(Number));
function bbox(pts){
  const p = parsePts(pts);
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return {w:x1 - x0, h:y1 - y0, cx:(x0 + x1) / 2, cy:(y0 + y1) / 2};
}

(function drawPlan(){
  const plan = $('plan');
  plan.setAttribute('transform', PLAN_TRANSFORM);
  $('roomClipPoly').setAttribute('transform', PLAN_TRANSFORM);
  let h = '';
  fixtures.forEach(f => {
    const b = bbox(f.pts);
    h += `<g class="fixture"><polygon points="${f.pts}"/>
      <text x="${b.cx}" y="${b.cy}" font-size="16" text-anchor="middle" dominant-baseline="central">${f.label}</text></g>`;
  });
  rooms.forEach(r => {
    const b = bbox(r.pts);
    r.cx = r.lx ?? b.cx; r.cy = r.ly ?? b.cy;
    const sx = r.bx ?? r.cx, sy = r.by ?? r.cy;
    r.waveR = Math.max(...parsePts(r.pts).map(([x, y]) => Math.hypot(x - sx, y - sy))) * PLAN.s + 2;
    const label = (r.short || r.name).toUpperCase();
    const showName = b.w >= 100 && b.h >= 110;
    const es = r.es || Math.min(70, b.w * .5, b.h * .42);
    const ns = Math.min(24, (b.w * .86) / (label.length * .95));
    const iy = showName ? r.cy - es * .35 : r.cy;
    h += `<g class="room${PICKABLE.has(r.id) ? '' : ' dim'}" data-id="${r.id}"><polygon points="${r.pts}"/>
      <use class="rIc" href="#ic-${r.icon}" x="${r.cx - es/2}" y="${iy - es/2}" width="${es}" height="${es}"/>
      ${showName ? `<text x="${r.cx}" y="${iy + es/2 + ns}" font-size="${ns}" text-anchor="middle" dominant-baseline="central">${label}</text>` : ''}</g>`;
  });
  plan.innerHTML = h;
  rooms.forEach(r => {
    r.poly = plan.querySelector(`.room[data-id="${r.id}"] polygon`);
    const [vx, vy] = toView(r.cx, r.cy);
    r.ang = Math.atan2(vy - 200, vx - 200) * 180 / Math.PI;
  });

  $('radar').addEventListener('click', e => {
    const g = e.target.closest && e.target.closest('.room');
    if (g && PICKABLE.has(g.dataset.id)) moveMommy(g.dataset.id);
  });

  FINDER.forEach(f => {
    const b = document.createElement('button');
    b.className = 'rcard' + (f.room === 'away' ? ' away' : '');
    b.dataset.id = f.room;
    b.innerHTML = `<svg class="art" viewBox="0 0 64 64" aria-hidden="true"><use href="#art-${f.art}"/></svg>
      <span>${esc(f.name)}</span>
      <span class="addTag">${f.add ? '+' + f.add + ' min' : 'Pick a place'}</span>`;
    b.onclick = () => {
      b.classList.remove('tapped'); void b.offsetWidth; b.classList.add('tapped');
      if (f.room === 'away') openAway(); else roomTime(f);
    };
    $('roomChips').appendChild(b);
  });
})();

(function buildScope(){
  let t = '';
  for (let a = 0; a < 360; a += 5){
    const long = a % 30 === 0, r1 = long ? 176 : 183, rad = a * Math.PI / 180;
    t += `<line x1="${(200 + r1 * Math.cos(rad)).toFixed(2)}" y1="${(200 + r1 * Math.sin(rad)).toFixed(2)}"
                x2="${(200 + 189 * Math.cos(rad)).toFixed(2)}" y2="${(200 + 189 * Math.sin(rad)).toFixed(2)}"
                stroke-opacity="${long ? .7 : .3}" stroke-width="${long ? 2 : 1}"/>`;
  }
  $('ticks').innerHTML = t;

  const N = 40, step = 2.4, R = 190;
  const pt = a => { const r = a * Math.PI / 180; return `${(200 + R * Math.cos(r)).toFixed(2)} ${(200 + R * Math.sin(r)).toFixed(2)}`; };
  let s = '';
  for (let i = N - 1; i >= 0; i--){
    const a1 = -90 - i * step, a2 = -90 - (i + 1) * step;
    const op = (.45 * Math.pow(1 - i / N, 1.8)).toFixed(3);
    s += `<path d="M200 200 L${pt(a1)} A${R} ${R} 0 0 0 ${pt(a2)} Z" fill="#2bff88" fill-opacity="${op}"/>`;
  }
  s += `<line x1="200" y1="200" x2="200" y2="10" stroke="#b9ffd6" stroke-width="2.5" stroke-linecap="round" filter="url(#glow)"/>`;
  $('sweep').innerHTML = s;
})();

function sweepAngle(fallbackT){
  const svg = $('radar');
  const st = typeof svg.getCurrentTime === 'function' ? svg.getCurrentTime() : fallbackT;
  return ((st / SWEEP_SECONDS) * 360) % 360;
}

function showRadar(){
  const r = $('radar').getBoundingClientRect();
  if (r.top < 80 || r.bottom > window.innerHeight) $('radar').scrollIntoView({behavior:'smooth', block:'center'});
}

/* =====================================================================
   SOUND
   ===================================================================== */
let audio, lastBloop = 0;
function ensureAudio(){
  if (!audio){ try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){} }
  if (audio && audio.state === 'suspended') audio.resume();
  primeSpeech();
}
document.addEventListener('pointerdown', ensureAudio);

/* One low heartbeat thump (used twice per beat: "lub" then "dub") */
function pulseBeat(strength = 1, base = PULSE.lub){
  if (!PULSE.enabled || !audio || !T.sound || audio.state !== 'running') return;
  const now = audio.currentTime;
  const peak = Math.max(.002, PULSE.volume * strength);

  const lp = audio.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = PULSE.tone; lp.Q.value = .7;
  lp.connect(audio.destination);

  const o = audio.createOscillator(), g = audio.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(base * 1.6, now);
  o.frequency.exponentialRampToValueAtTime(base, now + .04);
  o.frequency.exponentialRampToValueAtTime(base * .7, now + .2);
  g.gain.setValueAtTime(.0001, now);
  g.gain.exponentialRampToValueAtTime(peak, now + .012);
  g.gain.exponentialRampToValueAtTime(.0001, now + .24);
  o.connect(g); g.connect(lp);

  const o2 = audio.createOscillator(), g2 = audio.createGain();
  o2.type = 'triangle';
  o2.frequency.setValueAtTime(base * 3, now);
  o2.frequency.exponentialRampToValueAtTime(base * 2, now + .06);
  g2.gain.setValueAtTime(.0001, now);
  g2.gain.exponentialRampToValueAtTime(peak * PULSE.speakerBoost, now + .01);
  g2.gain.exponentialRampToValueAtTime(.0001, now + .13);
  o2.connect(g2); g2.connect(lp);

  o.start(now);  o.stop(now + .26);
  o2.start(now); o2.stop(now + .15);
}

function bloop(strength, closeness){
  if (!audio || !T.sound || audio.state !== 'running') return;
  const now = audio.currentTime;
  if (now - lastBloop < SOUND.gap) return;
  lastBloop = now;
  const pitch = SOUND.low + (SOUND.high - SOUND.low) * closeness;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(pitch * 1.7, now);
  o.frequency.exponentialRampToValueAtTime(pitch, now + .09);
  g.gain.setValueAtTime(.0001, now);
  g.gain.exponentialRampToValueAtTime(Math.max(.002, SOUND.volume * strength), now + .012);
  g.gain.exponentialRampToValueAtTime(.0001, now + .28);
  o.connect(g); g.connect(audio.destination);
  o.start(now); o.stop(now + .3);
}

function beep(freq, len){
  if (!audio || !T.sound) return;
  if (audio.state === 'suspended') audio.resume();
  const now = audio.currentTime;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(freq, now);
  g.gain.setValueAtTime(.0001, now);
  g.gain.exponentialRampToValueAtTime(.35, now + .015);
  g.gain.setValueAtTime(.35, now + len * .6);
  g.gain.exponentialRampToValueAtTime(.0001, now + len);
  o.connect(g); g.connect(audio.destination);
  o.start(now); o.stop(now + len + .02);
}

function homeJingle(){
  if (!audio || !T.sound) return;
  if (audio.state === 'suspended') audio.resume();
  [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .13;
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(.28, t + .015);
    g.gain.exponentialRampToValueAtTime(.0001, t + (i === 6 ? .7 : .3));
    o.connect(g); g.connect(audio.destination);
    o.start(t); o.stop(t + (i === 6 ? .75 : .35));
  });
}

function chime(){
  if (!audio) return;
  [523, 659, 784, 1047].forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .22;
    o.frequency.value = f; o.connect(g); g.connect(audio.destination);
    g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .4);
    o.start(t); o.stop(t + .45);
  });
}

/* =====================================================================
   SPEECH
   ===================================================================== */
const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let speechPrimed = false, chosenVoice = null, speakTimer = null;

function pickVoice(){
  if (!canSpeak) return null;
  const voices = speechSynthesis.getVoices();
  if (!voices.length) return null;
  const english = voices.filter(v => (v.lang || '').toLowerCase().startsWith(VOICE.lang));
  const pool = english.length ? english : voices;
  for (const name of VOICE.prefer){
    const v = pool.find(x => x.name.toLowerCase().includes(name.toLowerCase()));
    if (v) return v;
  }
  return pool.find(v => v.default) || pool[0];
}
if (canSpeak){
  chosenVoice = pickVoice();
  speechSynthesis.onvoiceschanged = () => { chosenVoice = pickVoice(); };
}

function primeSpeech(){
  if (!canSpeak || speechPrimed) return;
  speechPrimed = true;
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch(e){}
}

function stopSpeech(){
  clearTimeout(speakTimer);
  if (canSpeak) speechSynthesis.cancel();
  $('celSub').classList.remove('talking');
}

function say(phrases, delay = 0, hooks = {}){
  if (!VOICE.enabled || !canSpeak || !T.sound || !phrases || !phrases.length) return;
  stopSpeech();
  speakTimer = setTimeout(() => {
    if (!T.sound) return;
    if (!chosenVoice) chosenVoice = pickVoice();
    phrases.forEach((text, i) => {
      const u = new SpeechSynthesisUtterance(text);
      if (chosenVoice){ u.voice = chosenVoice; u.lang = chosenVoice.lang; } else u.lang = 'en-US';
      u.rate = VOICE.rate; u.pitch = VOICE.pitch; u.volume = VOICE.volume;
      if (i === 0 && hooks.start) u.onstart = hooks.start;
      if (i === phrases.length - 1 && hooks.end){ u.onend = hooks.end; u.onerror = hooks.end; }
      speechSynthesis.speak(u);
    });
  }, delay);
}

function speakHome(){
  say(VOICE.phrases, VOICE.delayMs, {
    start: () => $('celSub').classList.add('talking'),
    end:   () => $('celSub').classList.remove('talking')
  });
}

function renderSoundBtn(){
  $('tSound').innerHTML = T.sound ? `${icon('sound')}Sound` : `${icon('mute')}Muted`;
  $('tSound').classList.toggle('off', !T.sound);
}
$('tSound').onclick = () => {
  ensureAudio(); T.sound = !T.sound; save(); renderSoundBtn();
  if (!T.sound) stopSpeech();
  else setTimeout(() => pulseBeat(1), 60);
};

/* =====================================================================
   WALL FLASHES
   ===================================================================== */
let walls = [];

function nearestOnSegment(px, py, ax, ay, bx, by){
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  let u = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0;
  u = Math.max(0, Math.min(1, u));
  return [ax + u * dx, ay + u * dy];
}

function buildWalls(r, sx, sy){
  $('walls').innerHTML = ''; $('splashes').innerHTML = ''; walls = [];
  if (!r) return;
  const p = parsePts(r.pts).map(([x, y]) => toView(x, y));
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length];
    const [nx, ny] = nearestOnSegment(sx, sy, a[0], a[1], b[0], b[1]);
    const line = document.createElementNS(NS, 'line');
    line.setAttribute('x1', a[0].toFixed(2)); line.setAttribute('y1', a[1].toFixed(2));
    line.setAttribute('x2', b[0].toFixed(2)); line.setAttribute('y2', b[1].toFixed(2));
    line.setAttribute('stroke', '#ff8cc6'); line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('stroke-opacity', '0');
    $('walls').appendChild(line);
    const sp = document.createElementNS(NS, 'circle');
    sp.setAttribute('cx', nx.toFixed(2)); sp.setAttribute('cy', ny.toFixed(2));
    sp.setAttribute('r', '0'); sp.setAttribute('fill', 'none');
    sp.setAttribute('stroke', '#ffd1e8'); sp.setAttribute('stroke-width', '2'); sp.setAttribute('opacity', '0');
    $('splashes').appendChild(sp);
    walls.push({line, sp, d:Math.hypot(nx - sx, ny - sy), hitT:-99, hitO:0});
  });
}

/* =====================================================================
   MOMMY SIGNAL
   ===================================================================== */
const blip = {x:200, y:200, fx:200, fy:200, tx:200, ty:200, t0:-1e9, dur:900};
const easeInOutCubic = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
let pingT = -9, prevD = 0, waveMax = 42, wallsReady = false, activeRoom = null;

function moveMommy(id, instant){
  let r = rooms.find(x => x.id === id);
  const ok = id === 'away' || (r && (PICKABLE.has(id) || id === HOME_ROOM));
  if (!ok){ id = 'kitchen'; r = rooms.find(x => x.id === id); }
  T.room = id;
  T.home = id === HOME_ROOM;

  if (id !== 'away' && T.label === AWAY_LABEL){ T.label = HOME_LABEL; T.act = ''; T.actIcon = 'mom'; }
  save();

  const [x, y] = id === 'away' ? toView(AWAY.x, AWAY.y) : toView(r.bx ?? r.cx, r.by ?? r.cy);
  if (instant){
    Object.assign(blip, {x, y, fx:x, fy:y, tx:x, ty:y, t0:-1e9});
  } else {
    blip.fx = blip.x; blip.fy = blip.y; blip.tx = x; blip.ty = y;
    blip.dur = Math.min(1400, 600 + Math.hypot(x - blip.fx, y - blip.fy) * 3.5);
    blip.t0 = performance.now();
  }

  if (id === 'away'){
    $('waveClip').setAttribute('clip-path', 'url(#scope)');
    waveMax = AWAY_WAVE; activeRoom = null; buildWalls(null);
  } else {
    $('roomClipPoly').setAttribute('points', r.pts);
    $('waveClip').setAttribute('clip-path', 'url(#roomClip)');
    waveMax = Math.max(20, r.waveR); activeRoom = r; buildWalls(r, x, y);
  }
  wallsReady = false;

  const place = placeById(T.awayDest);
  $('blipIcon').setAttribute('href', id === 'away' ? `#ic-${place.icon}` : T.home ? '#ic-home' : '#ic-mom');
  pingT = performance.now() / 1000;

  document.querySelectorAll('.room').forEach(g => g.classList.toggle('on', g.dataset.id === id));
  document.querySelectorAll('#roomChips button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  $('where').classList.toggle('away', id === 'away');
  $('where').classList.toggle('home', T.home);
  $('where').innerHTML = id === 'away' ? `${icon(place.icon)}<span>Mommy ${place.went}</span>`
    : T.home ? `${icon('home')}<span>Mommy is <b>home</b>!</span>`
    : `${icon(r.icon)}<span>Mommy is in the <b>${esc(r.name)}</b></span>`;
  update();
}

function roomTime(f){
  if (counting) return;
  ensureAudio();
  moveMommy(f.room); showRadar();
  T.label = HOME_LABEL; T.act = f.act; T.actIcon = f.icon;
  const add = f.add * 60000, now = Date.now();

  if (T.running){
    const left = Math.max(0, T.endAt - now) + add;
    T.total = T.remaining = left; T.endAt = now + left;
    save(); update(); flashClock('bumpUp'); toast(`+${f.add} min`);
    return;
  }
  const paused = !T.finished && T.remaining < T.total;
  const base = (!T.finished && (paused || FINDER_ALWAYS_ADD)) ? T.remaining : 0;
  T.total = T.remaining = base + add;
  T.finished = false; T.endAt = null;
  save(); update(); flashClock('bumpUp'); toast(`+${f.add} min`);
  toggle();
}

function toast(text, long){
  const el = $('toast');
  el.textContent = text;
  el.classList.remove('show', 'long'); void el.offsetWidth;
  el.classList.add(long ? 'long' : 'show');
}

/* =====================================================================
   "MOMMY'S HOME!"
   ===================================================================== */
let celTimer = null;
function mommyHome(){
  ensureAudio();
  cancelCountdown();
  closeEdit(); closeAway();
  Object.assign(T, {total:HOME.resetMin * 60000, remaining:HOME.resetMin * 60000, endAt:null,
                    running:false, finished:false, label:HOME_LABEL, act:'Home', actIcon:'home'});
  moveMommy(HOME_ROOM);
  celebrate();
}
function celebrate(){
  const cel = $('cel'), hearts = $('hearts');
  hearts.innerHTML = '';
  for (let i = 0; i < HOME.hearts; i++){
    const s = 22 + Math.random() * 40;
    const el = document.createElementNS(NS, 'svg');
    el.setAttribute('class', 'heart'); el.setAttribute('viewBox', '0 0 24 24');
    el.setAttribute('width', s); el.setAttribute('height', s);
    el.innerHTML = '<use href="#ic-heart"/>';
    el.style.left = (Math.random() * 94) + '%';
    el.style.animationDuration = (2.2 + Math.random() * 1.8) + 's';
    el.style.animationDelay = (Math.random() * .9) + 's';
    el.style.setProperty('--rot', (Math.random() * 80 - 40) + 'deg');
    hearts.appendChild(el);
  }
  const t = $('celTitle'); t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  cel.hidden = false;
  homeJingle();
  speakHome();
  clearTimeout(celTimer);
  celTimer = setTimeout(closeCel, HOME.celebrateMs);
}
function closeCel(){
  clearTimeout(celTimer);
  if ($('cel').hidden) return;
  $('cel').hidden = true; $('hearts').innerHTML = '';
  showRadar();
}
$('cel').onclick = closeCel;
$('homeBtn').onclick = mommyHome;

/* =====================================================================
   ANIMATION LOOP
   ===================================================================== */
const waveEls = [...document.querySelectorAll('#waves .wave')];
const ghostEls = [...document.querySelectorAll('#ghosts circle')];
const prevR = waveEls.map(() => 13);
const firstHit = waveEls.map(() => false);
const hist = [];
const easeOutQuad = q => 1 - (1 - q) * (1 - q);

/* Heartbeat tempo: calm normally, quickening in the last minute */
let beatPhase = 0, lastFrameT = null, curBpm = PULSE.bpm;
function targetBpm(){
  if (!PULSE.speedUp || !T.running || counting) return PULSE.bpm;
  const left = Math.max(0, T.endAt - Date.now()) / 1000;
  if (left >= PULSE.rampSec) return PULSE.bpm;
  const x = 1 - left / PULSE.rampSec;
  return PULSE.bpm + (PULSE.fastBpm - PULSE.bpm) * Math.pow(x, 1.5);
}

function frame(now){
  requestAnimationFrame(frame);
  try { draw(now); } catch(err){ console.error(err); }
}

function draw(now){
  const t = now / 1000;

  const p = Math.min(1, (now - blip.t0) / blip.dur);
  const e = easeInOutCubic(p);
  blip.x = blip.fx + (blip.tx - blip.fx) * e;
  blip.y = blip.fy + (blip.ty - blip.fy) * e;
  const hop = p < 1 ? 1 + .3 * Math.sin(Math.PI * p) : 1;
  $('blip').setAttribute('transform', `translate(${blip.x.toFixed(2)} ${blip.y.toFixed(2)}) scale(${hop.toFixed(3)})`);
  $('waves').setAttribute('transform', `translate(${blip.x.toFixed(2)} ${blip.y.toFixed(2)})`);

  hist.push([blip.x, blip.y]); if (hist.length > 40) hist.shift();
  ghostEls.forEach((g, k) => {
    const [gx, gy] = hist[Math.max(0, hist.length - 1 - (k + 1) * 5)];
    const d = Math.hypot(gx - blip.x, gy - blip.y);
    g.setAttribute('cx', gx.toFixed(2)); g.setAttribute('cy', gy.toFixed(2));
    g.setAttribute('r', 7 - k);
    g.setAttribute('opacity', (Math.min(.5, d / 12) * (1 - k / 6)).toFixed(3));
  });

  const beam = sweepAngle(t) - 90;

  rooms.forEach(r => {
    if (r.id === T.room) return;
    const dd = ((beam - r.ang) % 360 + 360) % 360;
    const gl = Math.max(0, 1 - dd / 110);
    const pick = PICKABLE.has(r.id);
    r.poly.style.fill = `rgba(43,255,136,${((pick ? .05 : .02) + (pick ? .2 : .07) * gl * gl).toFixed(3)})`;
  });

  const ang = Math.atan2(blip.y - 200, blip.x - 200) * 180 / Math.PI;
  const d = ((beam - ang) % 360 + 360) % 360;
  if (d < prevD) pingT = t;
  prevD = d;
  const ping = Math.max(0, 1 - (t - pingT) / 1.2);
  $('blipFlash').setAttribute('r', (15 + 8 * ping).toFixed(2));
  $('blipFlash').setAttribute('opacity', (.15 + .6 * ping).toFixed(3));

  const arrive = p < 1 ? Math.max(0, (p - .6) / .4) : 1;
  const sinceArrive = Math.max(0, (now - (blip.t0 + blip.dur)) / 1000);
  waveEls.forEach((c, i) => {
    const q = ((p < 1 ? t : sinceArrive) / WAVE.period + i / waveEls.length) % 1;
    const r = WAVE.from + (waveMax - WAVE.from) * easeOutQuad(q);
    c.setAttribute('r', r.toFixed(2));
    c.setAttribute('opacity', (WAVE.startOpacity * (1 - q) * arrive).toFixed(3));

    const restarted = r < prevR[i];
    if (restarted) firstHit[i] = false;
    if (p >= 1 && wallsReady){
      walls.forEach(w => {
        const crossed = restarted ? w.d <= r : (prevR[i] < w.d && w.d <= r);
        if (crossed){
          w.hitT = t; w.hitO = Math.max(WALL.minBright, 1 - q);
          if (PULSE.wallSounds && (SOUND.everyWall || !firstHit[i])) bloop(w.hitO, 1 - Math.min(1, w.d / waveMax));
          firstHit[i] = true;
        }
      });
    }
    prevR[i] = r;
  });
  if (p >= 1 && !wallsReady) wallsReady = true;

  let roomBoost = 0;
  walls.forEach(w => {
    const f = Math.max(0, 1 - (t - w.hitT) / WALL.flashTime);
    const fe = f * f * w.hitO;
    w.line.setAttribute('stroke-opacity', fe.toFixed(3));
    w.line.setAttribute('stroke-width', (1.5 + WALL.maxWidth * fe).toFixed(2));
    w.sp.setAttribute('r', (f > 0 ? 2 + WALL.splashSize * (1 - f) : 0).toFixed(2));
    w.sp.setAttribute('opacity', (f * w.hitO).toFixed(3));
    roomBoost = Math.max(roomBoost, fe);
  });
  if (activeRoom) activeRoom.poly.style.fill = `rgba(255,79,163,${(.1 + .22 * roomBoost).toFixed(3)})`;

  // Heartbeat: one shared rhythm for the sound and the pink dot.
  const dt = lastFrameT === null ? 0 : Math.min(.1, Math.max(0, t - lastFrameT));
  lastFrameT = t;
  curBpm += (targetBpm() - curBpm) * Math.min(1, dt * PULSE.ease);
  const prevPhase = beatPhase;
  beatPhase += dt * curBpm / 60;
  const hb = beatPhase % 1, prevHb = prevPhase % 1;
  if (Math.floor(beatPhase) > Math.floor(prevPhase)) pulseBeat(1, PULSE.lub);                 // "lub"
  else if (prevHb < PULSE.dubAt && hb >= PULSE.dubAt) pulseBeat(PULSE.dubStrength, PULSE.dub); // "dub"
  if (beatPhase > 1000) beatPhase -= 1000;
  const bump = (x, c, w) => Math.max(0, 1 - Math.abs(x - c) / w);
  const k = Math.max(bump(hb, .05, .08), PULSE.dubStrength * bump(hb, PULSE.dubAt + .05, .08));
  $('blipCore').setAttribute('r', (13 + 3 * k).toFixed(2));
}

/* =====================================================================
   QUICK ACTIVITIES
   ===================================================================== */
ACTS.forEach(a => {
  const b = document.createElement('button');
  if (a.room === 'away') b.className = 'warn';
  b.innerHTML = `${icon(a.icon)}${esc(a.name)}`;
  b.onclick = () => {
    if (a.room === 'away'){ openAway(); return; }
    if (counting) return;
    moveMommy(a.room); T.act = a.name; T.actIcon = a.icon; setTime(a.min * 60000, false); showRadar();
  };
  $('chips').appendChild(b);
});

/* =====================================================================
   "WHERE IS MOMMY GOING?" DIALOG
   ===================================================================== */
let selPlace = 'store';
function renderPlaces(){
  $('destGrid').innerHTML = PLACES.map(p =>
    `<button type="button" class="dest${p.id === selPlace ? ' on' : ''}" data-p="${p.id}">
       ${icon(p.icon)}<span>${esc(p.name)}</span><small>${fmtMin(placeMin(p))}</small></button>`).join('');
}
function pickPlace(id){
  selPlace = id;
  const m = placeMin(placeById(id));
  $('aH').value = Math.floor(m / 60); $('aM').value = m % 60;
  renderPlaces();
}
$('destGrid').addEventListener('click', e => {
  const b = e.target.closest('[data-p]'); if (b) pickPlace(b.dataset.p);
});
function openAway(){
  if (counting) return;
  pickPlace(T.awayDest || 'store');
  $('awayModal').hidden = false;
}
function closeAway(){ $('awayModal').hidden = true; }
$('aCancel').onclick = closeAway;
$('awayModal').addEventListener('click', e => { if (e.target.id === 'awayModal') closeAway(); });
$('aStart').onclick = () => {
  ensureAudio();
  const h = Math.max(0, parseInt($('aH').value) || 0), m = Math.max(0, parseInt($('aM').value) || 0);
  const mins = h * 60 + m || 1;
  const place = placeById(selPlace);
  T.awayTimes[place.id] = mins;
  T.awayDest = place.id;
  closeAway();
  moveMommy('away'); showRadar();
  T.label = AWAY_LABEL; T.act = place.name; T.actIcon = place.icon;
  setTime(mins * 60000, true);
};

/* =====================================================================
   3-2-1-GO
   ===================================================================== */
let counting = false, cdTimer = null, startTimer = null;

function popEl(el){ el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }

function cancelCountdown(){
  if (!counting) return;
  clearTimeout(cdTimer); clearTimeout(startTimer);
  $('cd').hidden = true; $('cd').onclick = null;
  document.body.classList.remove('counting');
  counting = false;
}

function runCountdown(done){
  const begin = () => { counting = false; done(); update(); flashClock('launch'); };
  if (!COUNTDOWN.enabled){ begin(); return; }

  counting = true;
  document.body.classList.add('counting');
  update();
  const cd = $('cd'), num = $('cdNum'), ring = $('cdRing'), sub = $('cdSub');
  [num, ring].forEach(el => el.style.animationDuration = COUNTDOWN.stepMs + 'ms');
  cd.hidden = false;

  let n = COUNTDOWN.from, started = false;
  const start = () => { if (started) return; started = true; clearTimeout(startTimer); begin(); };
  const close = () => {
    clearTimeout(cdTimer);
    cd.hidden = true; cd.onclick = null;
    document.body.classList.remove('counting');
    start();
  };
  cd.onclick = close;

  const step = () => {
    if (n > 0){
      num.textContent = n; num.classList.remove('go'); ring.classList.remove('go');
      sub.textContent = 'Get ready';
      beep(COUNTDOWN.beep, .16);
      popEl(num); popEl(ring);
      n--; cdTimer = setTimeout(step, COUNTDOWN.stepMs);
    } else {
      num.textContent = COUNTDOWN.goWord; num.classList.add('go'); ring.classList.add('go');
      sub.textContent = 'Mommy timer started';
      beep(COUNTDOWN.goBeep, COUNTDOWN.goBeepSec);
      popEl(num); popEl(ring);
      startTimer = setTimeout(start, COUNTDOWN.startAfterDing ? COUNTDOWN.goBeepSec * 1000 : 0);
      cdTimer = setTimeout(close, Math.max(COUNTDOWN.stepMs, COUNTDOWN.goBeepSec * 1000 + 300));
    }
  };
  step();
}

/* =====================================================================
   COUNTDOWN TIMER
   ===================================================================== */
function fmt(ms){
  const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
  const p = n => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
}
function setTime(ms, autostart){
  T.total = T.remaining = Math.max(60000, ms);
  T.running = false; T.finished = false; T.endAt = null;
  if (autostart) toggle(); else { save(); update(); }
}
function toggle(){
  ensureAudio();
  if (counting) return;
  if (T.running){
    T.remaining = Math.max(0, T.endAt - Date.now()); T.running = false; T.endAt = null;
    save(); update(); return;
  }
  if (T.finished || T.remaining <= 0){ T.remaining = T.total; T.finished = false; }
  save();
  runCountdown(() => {
    if (T.running) return;
    T.endAt = Date.now() + T.remaining;
    T.running = true; T.finished = false;
    save();
  });
}

function adjustMinutes(deltaMin){
  if (counting) return;
  const now = Date.now();
  if (T.finished && deltaMin < 0) return;
  const left = T.finished ? 0 : (T.running ? Math.max(0, T.endAt - now) : T.remaining);
  const next = Math.max(ADJUST.minLeft, left + deltaMin * 60000);
  T.total = T.remaining = next;
  T.endAt = now + next;
  T.running = true; T.finished = false;
  save(); update();
  flashClock(deltaMin > 0 ? 'bumpUp' : 'bumpDown');
}
function flashClock(cls){
  const el = $('clockWrap');
  el.classList.remove('bumpUp', 'bumpDown', 'launch');
  void el.offsetWidth;
  el.classList.add(cls);
}

/* Spoken alerts */
let lastRem = null;
const warnLabel = () => ALERTS.warnAtSec >= 60 ? `${Math.round(ALERTS.warnAtSec / 60)} min left` : `${ALERTS.warnAtSec} sec left`;
function warnAlert(){
  if (!ALERTS.enabled) return;
  say(T.room === 'away' ? ALERTS.warnAway : ALERTS.warnHome);
  toast(warnLabel(), true);
}
function doneAlert(){
  if (!ALERTS.enabled) return;
  say(T.room === 'away' ? ALERTS.doneAway : ALERTS.doneHome, ALERTS.doneDelayMs);
  toast("Time's up", true);
}

let lastAct = null, lastBtn = null, lastTxt = null;
function update(){
  if (T.running){
    T.remaining = Math.max(0, T.endAt - Date.now());
    const thr = ALERTS.warnAtSec * 1000;
    if (lastRem !== null && lastRem > thr && T.remaining <= thr && T.remaining > 0) warnAlert();
    if (T.remaining === 0){
      T.running = false; T.finished = true; T.endAt = null; save();
      chime(); doneAlert();
    }
  }
  lastRem = T.running ? T.remaining : null;

  const frac = T.total ? Math.min(1, 1 - T.remaining / T.total) : 0;
  const isHome = T.home && !T.running && !counting;

  $('tLabel').textContent = T.label;
  const actKey = T.actIcon + '|' + T.act;
  if (actKey !== lastAct){ lastAct = actKey; $('tAct').innerHTML = T.act ? `${icon(T.actIcon || 'mom')}<span>${esc(T.act)}</span>` : ''; }

  const txt = T.finished ? '00:00' : fmt(T.remaining);
  if (txt !== lastTxt){
    lastTxt = txt;
    $('tClock').innerHTML = txt.replace(/:/g, '<span class="colon">:</span>');
    $('tGhost').textContent = txt.replace(/\d/g, '8');
  }
  $('clockWrap').classList.toggle('armed', counting);
  $('tClock').classList.toggle('blink', T.running && (T.remaining % 1000) < 500);
  $('tClock').classList.toggle('low', !T.finished && T.remaining < 60000);
  $('tClock').classList.toggle('done', T.finished);
  $('tFill').style.width = (frac * 100) + '%';

  const state = counting ? 'ready' : T.running ? 'pause' : T.finished ? 'again' : 'start';
  const btnKey = state + (isHome ? '-home' : '');
  if (btnKey !== lastBtn){
    lastBtn = btnKey;
    const html = state === 'ready' ? `${icon('timer')}Get ready`
               : state === 'pause' ? `${icon('pause')}Pause`
               : state === 'again' ? `${icon('play')}Start again`
               : `${icon('play')}Start`;
    ['tStart', 'bigStart'].forEach(id => {
      $(id).innerHTML = html;
      $(id).classList.toggle('idle', (state === 'start' || state === 'again') && !isHome);
      $(id).classList.toggle('ready', state === 'ready');
    });
  }
  $('homeBtn').classList.toggle('nudge', T.finished && !counting);
  document.title = (T.running ? txt + ' - ' : '') + 'Mommy Radar';

  $('fill').style.width = (frac * 100) + '%';
  $('walker').style.left = `calc(${frac * 82}% + 26px)`;
  const away = T.room === 'away';
  const msg = $('msg');
  msg.classList.toggle('done', T.finished && !counting);
  msg.classList.toggle('isHome', isHome && !T.finished);
  if (counting)                       msg.textContent = 'Get ready...';
  else if (T.finished)                msg.textContent = away ? 'Mommy is home!' : 'Mommy is all done!';
  else if (isHome)                    msg.textContent = 'Mommy is home - hugs!';
  else if (!T.running && frac === 0)  msg.textContent = 'Press the red start button';
  else if (!T.running)                msg.textContent = 'Paused';
  else if (T.remaining < 60000)       msg.textContent = 'Almost here - get ready for hugs!';
  else if (frac > .5)                 msg.textContent = 'More than halfway there!';
  else                                msg.textContent = away ? 'Mommy is out - home soon' : 'Mommy is busy - play and check back';
}

$('tStart').onclick   = toggle;
$('bigStart').onclick = toggle;
$('resetBtn').onclick = () => { if (!counting) setTime(T.total, false); };
$('plusBtn').onclick  = () => adjustMinutes(+1);
$('minusBtn').onclick = () => adjustMinutes(-1);

/* =====================================================================
   EDIT POPUP
   ===================================================================== */
const PICK = ['mom','tub','shower','hanger','pan','jar','moon','bed','car','cart','work','home','star'];
let selIcon = 'mom';
function renderPick(){
  $('icPick').innerHTML = PICK.map(n => `<button type="button" data-ic="${n}" class="${n === selIcon ? 'on' : ''}" aria-label="${n}">${icon(n)}</button>`).join('');
}
$('icPick').addEventListener('click', e => {
  const b = e.target.closest('[data-ic]'); if (!b) return;
  e.preventDefault(); selIcon = b.dataset.ic; renderPick();
});
[5, 10, 15, 30, 45, 60].forEach(m => {
  const b = document.createElement('button');
  b.textContent = m === 60 ? '1 hr' : `${m} min`;
  b.onclick = () => { $('eH').value = Math.floor(m / 60); $('eM').value = m % 60; };
  $('presets').appendChild(b);
});
function openEdit(){
  if (counting) return;
  const mins = T.running ? Math.ceil(T.remaining / 60000) : Math.round(T.total / 60000);
  $('eLabel').value = T.label; $('eAct').value = T.act;
  $('eH').value = Math.floor(mins / 60); $('eM').value = mins % 60;
  $('eStart').checked = true;
  selIcon = T.actIcon || 'mom'; renderPick();
  $('modal').hidden = false;
}
function closeEdit(){ $('modal').hidden = true; }
$('tEdit').onclick = openEdit;
$('eCancel').onclick = closeEdit;
$('modal').addEventListener('click', e => { if (e.target.id === 'modal') closeEdit(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape'){ closeEdit(); closeAway(); closeCel(); } });
$('eSave').onclick = () => {
  if (counting) return;
  const h = Math.max(0, parseInt($('eH').value) || 0), m = Math.max(0, parseInt($('eM').value) || 0);
  T.label = $('eLabel').value.trim() || DEF.label;
  T.act = $('eAct').value.trim();
  T.actIcon = selIcon;
  closeEdit();
  setTime((h * 60 + m || 1) * 60000, $('eStart').checked);
};

/* =====================================================================
   START UP
   ===================================================================== */
if (T.running && T.endAt <= Date.now()){ T.running = false; T.finished = true; T.remaining = 0; T.endAt = null; save(); }
renderSoundBtn();
moveMommy(T.room, true);
update();
setInterval(update, 250);
requestAnimationFrame(frame);

/* Offline support (only works when served over http/https, not file://) */
if ('serviceWorker' in navigator && location.protocol !== 'file:'){
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}