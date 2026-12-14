/* Marble Canyon: screens, drawing and playing a canyon, the workshop, saving as you go, results and sync. */
const DR=DRAW.make($('board'));
let view='home',G=null,TS=1;
const STYLES=[['canyon','Canyon'],['dusk','Dusk'],['night','Night'],['mesa','Sketchbook'],['bold','High contrast']];
const MLOOKS=[['glass','Glass'],['cats',"Cat's eye"],['steel','Steel'],['clay','Clay']];
const MODE_NAME={canyon:'Canyons',daily:'Daily Canyon'};
const NL=LEVELS.length;

/* ---------- look ---------- */
const darkStyle=()=>['dusk','night','bold'].includes(OPT.style);
function applyStyle(){
  document.body.className='st-'+OPT.style;
  for(const d of[DR,heroDR])if(d){d.setStyle(OPT.style);d.setLook(OPT.look);d.setShapes(OPT.shapes)}
  // a chosen background (the same set as Solitaire's tables) sits behind the screens; the canyon keeps its own look
  const edge=BACKDROP.set(OPT.bg,OPT.bgmove,darkStyle()),c=edge||{canyon:'#f3c08a',dusk:'#3b2a5c',night:'#0f1834',mesa:'#f6efe2',bold:'#000000'}[OPT.style]||'#f3c08a';
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=c;BACKDROP.bars(c);
  drawIcons();if(view==='map')drawMap();
}
function show(v){
  view=v;for(const id of['home','map','game','stats'])$(id).hidden=id!==v;
  if(v==='home')drawHome();if(v==='map')drawMap();if(v==='stats')renderStats();
  if(v!=='game')SND.roll(0,0);
}

/* ---------- results ---------- */
// stars: 1 = pots filled, 2 = every bell rung, 4 = light ink (at or under the green mark)
const RES=new Map();
const clean=r=>{
  if(!r||typeof r!=='object')return null;
  const mode=['canyon','daily'].includes(r.mode)?r.mode:null;if(!mode)return null;
  const n=(v,lo,hi)=>{v=Math.round(+v);return Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):lo};
  const lvl=String(r.lvl==null?'':r.lvl).slice(0,12);
  if(mode==='canyon'&&!(+lvl>=1&&+lvl<=NL))return null;
  if(mode==='daily'&&!/^\d{4}-\d\d-\d\d$/.test(lvl))return null;
  return{id:String(r.id||gid()).slice(0,60),at:n(r.at,0,9e15),mode,lvl,stars:n(r.stars,1,7)|1,ink:n(r.ink,0,99999),par:n(r.par,0,9999),
    runs:n(r.runs,1,99999),hints:n(r.hints,0,999),secs:n(r.secs,0,9e6),bells:n(r.bells,0,99),of:n(r.of,0,99),day:/^\d{4}-\d\d-\d\d$/.test(r.day)?r.day:'',synced:!!r.synced};
};
for(const r of store.get('mc-results-v1',[])){const c=clean(r);if(c)RES.set(c.id,c)}
const saveRes=()=>store.set('mc-results-v1',[...RES.values()]);
const results=()=>[...RES.values()].sort((a,b)=>b.at-a.at);
const nStars=b=>(b&1)+(b>>1&1)+(b>>2&1);
function best(){const m=new Map();for(const r of RES.values())if(r.mode==='canyon'){const k=+r.lvl;m.set(k,(m.get(k)||0)|r.stars)}return m}
const isOpen=(n,b)=>n<=2||b.has(n-1)||b.has(n-2);
function nextCanyon(b){for(let n=1;n<=NL;n++)if(!b.has(n)&&isOpen(n,b))return n;return 0}
function dailyDays(){return new Set([...RES.values()].filter(r=>r.mode==='daily').map(r=>r.lvl))}
function streaks(){
  const days=dailyDays();let cur=0,d=today();if(!days.has(d))d=shiftDay(d,-1);while(days.has(d)){cur++;d=shiftDay(d,-1)}
  let bst=0;const all=[...days].sort();let run=0,prev=null;for(const x of all){run=prev&&shiftDay(prev,1)===x?run+1:1;bst=Math.max(bst,run);prev=x}
  return{cur,best:bst};
}

/* ---------- drawings in progress: every canyon keeps its own ---------- */
const SAVE=Object.assign({c:{},daily:null,shop:null,last:null},store.get('mc-save-v1',{}));
const saveSAVE=()=>store.set('mc-save-v1',SAVE);
function persist(){
  if(!G||G.lesson)return;
  const st={D:G.D,runs:G.runs,hints:G.hints,secs:Math.round(G.secs),trail:PLAY.trail?G.trail:null};
  if(G.mode==='canyon')SAVE.c[G.key]=st;
  else if(G.mode==='daily'){st.key=G.key;SAVE.daily=st}
  else if(G.mode==='shop'){SAVE.shop={L:shopLevel(G.L),D:G.D}}
  if(G.mode!=='shop')SAVE.last={mode:G.mode,key:G.key};saveSAVE();
}
function continuable(){
  const l=SAVE.last;if(!l)return null;
  if(l.mode==='canyon'&&SAVE.c[l.key])return l;
  if(l.mode==='daily'&&SAVE.daily&&SAVE.daily.key===today())return l;
  return null;
}

/* ---------- home ---------- */
const hero=$('hero'),heroDR=DRAW.make(hero);
let heroW=null;
// a little marble run that plays by itself on the home screen
const HERO={endless:true,open:false,chutes:[{x:8,y:6,vx:18,c:0,n:1e9}],cups:[{x:86,y:44,w:13,c:-1,need:1e9}],bells:[{x:42,y:20},{x:66,y:35}],
  rocks:[[30,47,46,45,50,52,34,54]],pads:[],D:{s:[[3,13,26,20,40,22]],b:[[56,36]]}};
function startHero(){HERO.chutes[0].n=1e9;heroW=PHYS.build(HERO,HERO.D);heroDR.setLevel(HERO);heroDR.setView({x:0,y:0,w:100,h:56});}
function drawIcons(){
  document.querySelectorAll('canvas[data-ic],canvas[data-rule],canvas[data-wt]').forEach(c=>{
    const s=c.clientWidth;if(!s)return;const d=Math.min(3,devicePixelRatio||1);c.width=c.height=Math.round(s*d);
    const x=c.getContext('2d');x.scale(d,d);DRAW.mini(x,c.dataset.ic||c.dataset.rule||c.dataset.wt,s,DR);
  });
}
function drawHome(){
  const b=best(),k=b.size;let st=0;for(const v of b.values())st+=nStars(v);
  $('cCanyonsSub').textContent=k?`${k} of ${NL} canyons · ${st} stars`:`${NL} canyons to explore`;
  $('cCanyonsBar').style.width=(k/NL*100)+'%';
  const s=streaks(),done=dailyDays().has(today());
  $('cDailySub').textContent=done?(s.cur>1?`Done today · ${s.cur} days in a row`:'Done today'):s.cur?`${s.cur} ${s.cur===1?'day':'days'} in a row`:'A new canyon every day';
  const c=continuable();$('cCont').hidden=!c;
  if(c)$('cContSub').textContent=c.mode==='canyon'?`Canyon ${c.key} · ${AREAS[LEVELS[c.key-1].area].name}`:'Daily Canyon';
  heroDR.layout();
}

/* ---------- canyon map ---------- */
function drawMap(){
  const b=best(),box=$('mapScroll');let st=0;for(const v of b.values())st+=nStars(v);
  $('mCount').innerHTML=`${st} / ${NL*3} <svg class="i sticon"><use href="#i-pot"/></svg>`;
  const nx=nextCanyon(b);
  box.innerHTML=AREAS.map((a,ai)=>{
    let tiles='',done=0;
    for(let n=ai*8+1;n<=ai*8+8;n++){const v=b.get(n)||0,open=isOpen(n,b);if(v)done++;
      tiles+=`<button class="cn${n===nx?' next':v?' done':''}" data-n="${n}" ${open?'':'disabled'} aria-label="Canyon ${n}">${n}${open?`<span class="st">${[['pot',1],['bell',2],['feather',4]].map(([i,bit])=>`<svg class="i${v&bit?'':' off'}"><use href="#i-${i}"/></svg>`).join('')}</span>`:'<svg class="i lk"><use href="#i-lock"/></svg>'}</button>`}
    return`<div class="area"><header><canvas data-area="${ai}"></canvas><h3>${esc(a.name)}<small>${done===8?'All done':`${done} of 8 · ${esc(a.sub)}`}</small></h3></header><div class="tiles8">${tiles}</div></div>`}).join('');
  box.querySelectorAll('canvas[data-area]').forEach(paintArea);
  requestAnimationFrame(()=>{const t=box.querySelector('.cn.next');if(t)box.scrollTop=Math.max(0,t.closest('.area').offsetTop-box.offsetTop-8)});
}
// a painted band of canyon for each area's header
function paintArea(c){
  const ai=+c.dataset.area,w=c.clientWidth,h=c.clientHeight;if(!w)return;const d=Math.min(3,devicePixelRatio||1);c.width=w*d;c.height=h*d;
  const x=c.getContext('2d');x.scale(d,d);const T=DR.T;
  const skies=[[T.sky[0],T.sky[1]],[T.sky[1],T.ground[1]],[T.ground[0],T.river[0]],[T.sky[0],T.pot[0]],[T.sky[1],T.rock[0]]][ai];
  let g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,skies[0]);g.addColorStop(1,skies[1]);x.fillStyle=g;x.fillRect(0,0,w,h);
  let k=ai*97+13;const rnd=()=>{k=(k*9301+49297)%233280;return k/233280};
  for(const[base,col]of[[h*.62,T.far2],[h*.8,T.rock[1]]]){x.fillStyle=col;x.beginPath();x.moveTo(0,h);let px=-10;while(px<w+10){const ww=30+rnd()*70,hh=10+rnd()*28;x.lineTo(px+6,base-hh);x.lineTo(px+ww-6,base-hh);x.lineTo(px+ww,base);px+=ww+rnd()*30;x.lineTo(px,base)}x.lineTo(w,h);x.closePath();x.fill()}
  // a few things from the area
  const sz=h*.12;
  if(ai===1)for(let i=0;i<4;i++){const cx=w*(.55+i*.12),cy=h*.9;x.strokeStyle=T.cactus;x.lineWidth=sz*.5;x.lineCap='round';x.beginPath();x.moveTo(cx,cy);x.lineTo(cx,cy-sz*2);x.stroke()}
  if(ai===2){x.fillStyle=T.bump;for(let i=0;i<3;i++){x.beginPath();x.arc(w*(.6+i*.13),h*(.5+(i%2)*.15),sz*.8,0,7);x.fill()}}
  if(ai===3){x.fillStyle=T.river[1];x.fillRect(0,h*.86,w,h*.14);DR.marble(x,w*.7,h*.45,sz,DRAW.MC[0],0);DR.marble(x,w*.82,h*.55,sz,DRAW.MC[1],0)}
  if(ai===4){x.strokeStyle=T.wood;x.lineWidth=sz*.45;const cx=w*.78,cy=h*.42;for(let i=0;i<4;i++){const a=i*Math.PI/2+.3;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*sz*2.6,cy+Math.sin(a)*sz*2.6);x.stroke()}}
  if(ai===0){DR.marble(x,w*.75,h*.4,sz,DRAW.JAR[0],0);DR.marble(x,w*.85,h*.55,sz,DRAW.JAR[3],0)}
}
$('mapScroll').addEventListener('click',e=>{const t=e.target.closest('.cn');if(!t||t.disabled)return;SND.init();openCanyon(+t.dataset.n)});
$('mBack').addEventListener('click',()=>show('home'));

/* ---------- playing a canyon ---------- */
const emptyD=()=>({s:[],b:[],pin:[],k:[]});
const maxBands=()=>G.mode==='shop'?12:4;
function begin(mode,key,L,saved,extra={}){
  stopRun(true);
  G=Object.assign({mode,key,L,D:PHYS.clean(saved&&saved.D,L),runs:saved?saved.runs||0:0,hints:saved?saved.hints||0:0,secs:saved?saved.secs||0:0,
    tool:'draw',undo:[],w:null,acc:0,trail:saved&&saved.trail||null,pen:null,held:-1,ghost:null,lastIn:performance.now(),won:false,over:false,shown:0,fails:0,stuck:false},extra);
  if(G.mode!=='shop'&&G.hints)G.shown=Math.min(G.hints,hintParts().length);
  DR.setLevel(L);closeAll();show('game');DR.layout();
  $('tools').hidden=false;$('wtools').hidden=mode!=='shop';$('tDraw').hidden=$('tErase').hidden=$('tBand').hidden=mode==='shop';$('inkRow').hidden=mode==='shop';$('gGoals').hidden=!!G.lesson;
  if(mode==='shop')buildShopTools();
  setTool(mode==='shop'?(G.shopTool||'draw'):'draw');hud();hideTip();$('hand').hidden=true;$('float').hidden=true;
  if(G.lesson){showTip(COACH.trace,0);G.ghost=(L.les||L.sol).s;G.ghostP=null;moveHand(0)}
  else if(mode==='shop'){if(!PLAY.tips.shop){PLAY.tips.shop=1;savePLAY();showTip(COACH.shop,7000)}}
  else{
    const n=mode==='canyon'?key:0,tip=COACH.tips.find(t=>!PLAY.tips[t.key]&&t.has(L,n));
    if(tip){PLAY.tips[tip.key]=1;savePLAY();showTip(tip.text,6500)}
    persist();
  }
  updGhost();
}
function hud(){
  if(!G)return;
  let title,sub;
  if(G.lesson){title='Your first ramp';sub='Lesson'}
  else if(G.mode==='canyon'){title='Canyon '+G.key;sub=AREAS[G.L.area].name}
  else if(G.mode==='daily'){title='Daily Canyon';const[y,m,d]=G.key.split('-').map(Number);sub=new Date(y,m-1,d).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}
  else{title='Workshop';sub='Build anything'}
  $('gTitle').textContent=title;$('gSub').textContent=sub;
  if(G.mode!=='shop'){
    const used=PHYS.ink(G.D)+(G.pen?PHYS.len(G.pen):0)+(G.bandPen?bandLen(G.bandPen):0),max=G.L.ink||100;
    $('inkUsed').style.width=Math.min(100,used/max*100)+'%';$('inkPar').style.left=`calc(${Math.min(100,(G.L.par||0)/max*100)}% - 1.5px)`;
    $('ink').classList.toggle('low',used>max*.9);
    const bst=G.mode==='canyon'?best().get(G.key)||0:0;
    $('goPot').classList.toggle('on',!!(bst&1));$('goBell').classList.toggle('on',!!(bst&2));$('goInk').classList.toggle('on',!!(bst&4));
    $('goBell').style.display=(G.L.bells||[]).length?'':'none';
  }
  const nl=nailsLeft();$('nailN').textContent=nl;$('nails').classList.toggle('out',nl<=0);
  const bl=(G.L.bump||0)-G.D.b.length;$('tBump').hidden=G.mode==='shop'||!(G.L.bump>0);$('bumpN').textContent=Math.max(0,bl);
  setTools();
}
function setTools(){
  if(!G)return;const run=!!G.w;
  $('tUndo').disabled=!G.undo.length;
  $('tHint').disabled=G.mode==='shop'||!!G.lesson||!G.L.sol||G.shown>=hintParts().length;
  $('tHint').hidden=G.mode==='shop';
  $('playIc').setAttribute('href',run?'#i-stop':'#i-play');$('tPlay').setAttribute('aria-label',run?'Stop':'Let the marbles roll');
  $('tPlay').classList.toggle('pulse',!!G.pulse&&!run);
}
function setTool(t){
  if(!G)return;G.tool=t;if(G.mode==='shop')G.shopTool=t;
  for(const[id,k]of[['tDraw','draw'],['tBand','band'],['tBump','bump'],['tErase','erase']])$(id).setAttribute('aria-pressed',G.mode!=='shop'&&k===t);
  if(G.mode==='shop')document.querySelectorAll('#wtools button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));
  $('float').hidden=t!=='erase'||(!G.D.s.length&&!G.D.b.length&&!G.D.pin.length&&!G.D.k.length);disarmClear();
  if(t==='band'&&!PLAY.tips.band){PLAY.tips.band=1;savePLAY();showTip(COACH.band,5000)}
}
$('tDraw').addEventListener('click',()=>{SND.tap();setTool('draw')});
$('tBump').addEventListener('click',()=>{SND.tap();setTool('bump')});
$('tBand').addEventListener('click',()=>{SND.tap();setTool('band')});
$('tErase').addEventListener('click',()=>{SND.tap();setTool('erase')});

/* ---------- drawing with a finger ---------- */
const snap=()=>JSON.stringify(G.mode==='shop'?{D:G.D,L:shopLevel(G.L)}:{D:G.D});
function pushUndo(){G.undo.push(snap());if(G.undo.length>80)G.undo.shift()}
function changed(){G.trail=null;hud();persist()}
let ptr=null;
const board=$('board');
board.addEventListener('pointerdown',e=>{
  SND.init();if(!G||G.over||ptr)return;
  if(G.mode!=='shop'&&G.w)stopRun(false);
  board.setPointerCapture(e.pointerId);
  const[x,y]=DR.toWorld(e.clientX,e.clientY);G.lastIn=performance.now();
  ptr={id:e.pointerId,x,y,moved:false,start:snap()};
  if(G.tool==='draw'){
    if(G.lesson){$('hand').hidden=true}
    if(!PHYS.canDraw(G.L,x,y)){ptr.blocked=true;return}
    G.pen=[PHYS.r2(x),PHYS.r2(y)];
  }else if(G.tool==='erase'){eraseAt(x,y)}
  else if(G.tool==='band'){
    // grab a band's end to move it, or stretch a new band from here
    const e=bandEnd(x,y);if(e){ptr.grab=e;return}
    if(!PHYS.canDraw(G.L,x,y)){ptr.blocked=true;return}
    const[sx,sy]=snapNail(x,y);G.bandPen=[sx,sy,sx,sy];
  }
  else{
    // bumpers and the workshop's bells, pots and chutes: grab one to move it, or tap empty ground to add one
    const h=grab(G.tool,x,y);
    if(h){ptr.grab=h;G.held=h.k==='b'||h.k==='br'?h.i:-1}
    else if(place(G.tool,x,y)){ptr.placed=true}
  }
});
board.addEventListener('pointermove',e=>{
  if(!G||!ptr||e.pointerId!==ptr.id)return;
  const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];
  for(const ev of evs.length?evs:[e]){
    const[x,y]=DR.toWorld(ev.clientX,ev.clientY);
    if(Math.hypot(x-ptr.x,y-ptr.y)>1)ptr.moved=true;
    if(G.tool==='draw'){
      if(!G.pen){if(PHYS.canDraw(G.L,x,y)&&!ptr.blocked){G.pen=[PHYS.r2(x),PHYS.r2(y)]}continue}
      const lx=G.pen[G.pen.length-2],ly=G.pen[G.pen.length-1],d=Math.hypot(x-lx,y-ly);if(d<1.1)continue;
      if(!PHYS.canDraw(G.L,x,y)){endStroke();ptr.blocked=true;SND.tap();continue}
      // out of ink: the line stops
      if(G.mode!=='shop'&&PHYS.ink(G.D)+PHYS.len(G.pen)+d>G.L.ink){const left=G.L.ink-PHYS.ink(G.D)-PHYS.len(G.pen);if(left>.5){const f=left/d;G.pen.push(PHYS.r2(lx+(x-lx)*f),PHYS.r2(ly+(y-ly)*f))}endStroke();ptr.blocked=true;buzz(15);flashInk();continue}
      G.pen.push(PHYS.r2(x),PHYS.r2(y));ptr.blocked=false;
    }else if(G.tool==='erase')eraseAt(x,y);
    else if(G.tool==='band'){if(ptr.grab)moveBandEnd(ptr.grab,x,y);else if(G.bandPen)stretchTo(G.bandPen,1,x,y)}
    else if(ptr.grab)moveHeld(ptr.grab,x,y);
  }
  if(G.tool==='draw'||G.tool==='band')hud();
});
function endPtr(e){
  if(!G||!ptr||e.pointerId!==ptr.id)return;
  if(G.tool==='draw')endStroke();
  if(G.bandPen)endBand();
  if(ptr.grab&&ptr.grab.k==='kb'){if(ptr.moved){G.undo.push(ptr.start);changed();if(G.mode==='shop')rebuildLive()}ptr.grab=null}
  if(ptr.grab){if(!ptr.moved&&G.mode==='shop'&&ptr.grab.k==='bl'){/* tap a bell in the workshop: hear it */SND.bell(bellNote(G.L.bells[ptr.grab.i]))}
    if(ptr.moved){G.undo.push(ptr.start);changed();if(G.mode==='shop')rebuildLive()}G.held=-1}
  if(ptr.erased){G.undo.push(ptr.start);changed();SND.erase();if(G.mode==='shop')rebuildLive()}
  if(ptr.placed){G.undo.push(ptr.start);changed();if(G.mode==='shop')rebuildLive()}
  ptr=null;setTools();
}
board.addEventListener('pointerup',endPtr);board.addEventListener('pointercancel',endPtr);
function endStroke(){
  if(!G||!G.pen)return;let p=G.pen;G.pen=null;
  if(PHYS.len(p)<2.5){if(ptr&&!ptr.moved)tapNail(ptr.x,ptr.y);hud();return}
  p=PHYS.simplify(p,.3);if(p.length>4)p=PHYS.smooth(p);
  G.undo.push(ptr?ptr.start:snap());ptr&&(ptr.start=snap());G.D.s.push(p);SND.scratch();
  if(G.lesson&&!G.pulse){G.lesson.k=1;showTip(COACH.nail,0);moveHand()}
  else if(!G.lesson&&!PLAY.tips.nail&&!PHYS.pinnedBy(p,G.D.pin)){PLAY.tips.nail=1;savePLAY();showTip(COACH.nail,6000)}
  else if(!G.lesson&&G.mode!=='shop'&&!PLAY.seenPlay){PLAY.seenPlay=1;savePLAY();G.pulse=true;showTip(COACH.play,5000)}
  changed();setTools();if(G.mode==='shop')rebuildLive();
}
/* ---------- nails: a tap on a line nails it in place; lines without a nail fall when the marbles roll ---------- */
const maxNails=()=>G.mode==='shop'?40:(G.L.pins||0);
const nailsLeft=()=>Math.max(0,maxNails()-G.D.pin.length);
function nearestOnLines(x,y,d){
  let best=null;for(let si=0;si<G.D.s.length;si++){const p=G.D.s[si];
    for(let i=2;i<p.length;i+=2){const ax=p[i-2],ay=p[i-1],dx=p[i]-ax,dy=p[i+1]-ay,l2=dx*dx+dy*dy||1e-9;let u=((x-ax)*dx+(y-ay)*dy)/l2;u=Math.max(0,Math.min(1,u));
      const qx=ax+u*dx,qy=ay+u*dy,e=Math.hypot(x-qx,y-qy);if(e<d&&(!best||e<best.e))best={e,si,x:PHYS.r2(qx),y:PHYS.r2(qy)}}}
  return best;
}
function tapNail(x,y){
  const start=ptr?ptr.start:snap();
  // a tap on a nail takes it out
  const ni=G.D.pin.findIndex(q=>Math.hypot(q[0]-x,q[1]-y)<2.6);
  if(ni>=0){G.D.pin.splice(ni,1);SND.unnail();buzz(6)}
  else{
    // a tap on a line nails it there; a tap on open sand puts a nail on its own
    const h=nearestOnLines(x,y,3.4);let q;
    if(h)q=[h.x,h.y];else if(PHYS.canDraw(G.L,x,y)&&x>1&&x<PHYS.W-1&&y>1&&y<PHYS.H-1)q=[PHYS.r2(x),PHYS.r2(y)];else{if(G.lesson&&G.lesson.k)moveHand();return}
    if(G.lesson&&!h){moveHand();return}
    if(nailsLeft()<=0){$('nails').animate([{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:300});buzz(15);
      if(!PLAY.tips.nails0){PLAY.tips.nails0=1;savePLAY();showTip(COACH.nails0,5000)}return}
    G.D.pin.push(q);SND.nail();buzz(10);DR.burst('nail',q[0],q[1]);
    if(G.lesson&&G.lesson.k){const s0=G.D.s[G.D.s.length-1],n=s0?G.D.pin.filter(p=>PHYS.pinnedBy(s0,[p])).length:0;
      if(n===1){G.lesson.k=2;showTip(COACH.nail2,0);moveHand()}else if(n>=2){G.lesson.k=3;$('hand').hidden=true;G.pulse=true;showTip(COACH.play,0)}}
    else if(h&&!PLAY.tips.nail2&&G.D.pin.filter(p=>PHYS.pinnedBy(G.D.s[h.si],[p])).length===1){PLAY.tips.nail2=1;savePLAY();showTip(COACH.nail2,5000)}
    else if($('tip').textContent===COACH.nail)hideTip();
  }
  G.undo.push(start);if(G.undo.length>80)G.undo.shift();changed();if(G.mode==='shop')rebuildLive();
}
// when a line is rubbed out, the nails that were only in it come out too
function dropNailsOf(gone){G.D.pin=G.D.pin.filter(q=>!gone.some(s=>PHYS.pinnedBy(s,[q]))||G.D.s.some(s=>PHYS.pinnedBy(s,[q])))}
/* ---------- rubber bands: stretched between two posts, marbles bounce off them ---------- */
const bandLen=k=>Math.hypot(k[2]-k[0],k[3]-k[1]);
// a band's end snaps onto a nail close by
function snapNail(x,y){const q=G.D.pin.find(q=>Math.hypot(q[0]-x,q[1]-y)<2.6);return q?[q[0],q[1]]:[PHYS.r2(x),PHYS.r2(y)]}
function bandEnd(x,y){for(let i=G.D.k.length-1;i>=0;i--){const k=G.D.k[i];for(const e of[0,1])if(Math.hypot(k[e*2]-x,k[e*2+1]-y)<3.2)return{k:'kb',i,e}}return null}
// move end e (0 = first, 1 = second) of band k toward (x,y), keeping the other end where it is: no longer than a band can stretch, not on cactus
function stretchTo(k,e,x,y){
  const o=e?0:2,ox=k[o],oy=k[o+1];let dx=x-ox,dy=y-oy;const d=Math.hypot(dx,dy);if(d>PHYS.BANDMAX){dx*=PHYS.BANDMAX/d;dy*=PHYS.BANDMAX/d}
  let nx=ox+dx,ny=oy+dy;if(!PHYS.canDraw(G.L,nx,ny))return;[nx,ny]=snapNail(nx,ny);
  nx=Math.max(1,Math.min(PHYS.W-1,nx));ny=Math.max(1,Math.min(PHYS.H-1,ny));
  k[o?0:2]=PHYS.r2(nx);k[o?1:3]=PHYS.r2(ny);
}
function moveBandEnd(h,x,y){const k=G.D.k[h.i];const before=k.slice();stretchTo(k,h.e,x,y);
  // the ink for a longer band must be there
  if(G.mode!=='shop'&&PHYS.ink(G.D)>G.L.ink){G.D.k[h.i]=before;flashInk();return}
  if(bandLen(k)<PHYS.BANDMIN){G.D.k[h.i]=before;return}if(G.mode==='shop')rebuildLive()}
function endBand(){
  const k=G.bandPen;G.bandPen=null;if(!k)return;
  if(bandLen(k)<PHYS.BANDMIN){hud();return}
  if(G.D.k.length>=maxBands()){$('tBand').animate([{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:250});buzz(15);hud();return}
  if(G.mode!=='shop'&&PHYS.ink(G.D)+bandLen(k)>G.L.ink){flashInk();buzz(15);hud();return}
  G.undo.push(ptr?ptr.start:snap());G.D.k.push(k);SND.band(150,bandLen(k));buzz(8);changed();setTools();if(G.mode==='shop')rebuildLive();
}
function flashInk(){const i=$('ink');i.animate([{transform:'scaleY(1.8)'},{transform:'scaleY(1)'}],{duration:300})}
function segNear(p,x,y,d){for(let i=2;i<p.length;i+=2){const ax=p[i-2],ay=p[i-1],dx=p[i]-ax,dy=p[i+1]-ay,l2=dx*dx+dy*dy||1e-9;let u=((x-ax)*dx+(y-ay)*dy)/l2;u=Math.max(0,Math.min(1,u));if(Math.hypot(x-ax-u*dx,y-ay-u*dy)<d)return true}return p.length===2&&Math.hypot(x-p[0],y-p[1])<d}
function eraseAt(x,y){
  const r=3.2;let hit=false;
  const k2=G.D.k.filter(k=>!segNear(k,x,y,2.6));if(k2.length!==G.D.k.length){G.D.k=k2;hit=true}
  const p2=G.D.pin.filter(q=>Math.hypot(q[0]-x,q[1]-y)>2.6);if(p2.length!==G.D.pin.length){G.D.pin=p2;hit=true}
  const gone=G.D.s.filter(p=>segNear(p,x,y,r));if(gone.length){G.D.s=G.D.s.filter(p=>!gone.includes(p));dropNailsOf(gone);hit=true}
  const b2=G.D.b.filter(b=>Math.hypot(b[0]-x,b[1]-y)>PHYS.BR+1.5);if(b2.length!==G.D.b.length){G.D.b=b2;hit=true}
  if(G.mode==='shop'){const L=G.L;
    for(const k of['bells','cups'])if(L[k].length){const a=L[k].filter(o=>Math.hypot(o.x-x,(o.y+(k==='cups'?4:0))-y)>(k==='cups'?7:4));if(a.length!==L[k].length){L[k]=a;hit=true}}
    if(L.chutes.length>1){const a=L.chutes.filter(o=>Math.hypot(o.x-x,o.y-y)>5);if(a.length&&a.length!==L.chutes.length){L.chutes=a;hit=true}}
  }
  if(hit){ptr&&(ptr.erased=true);hud();buzz(5)}
}
function grab(tool,x,y){
  if(tool==='bump'){
    // the little knob on the ring turns the bumper; the bumper itself moves
    const h=G.D.b.findIndex(b=>Math.hypot(b[0]+Math.cos(b[2])*(PHYS.BR+5)-x,b[1]+Math.sin(b[2])*(PHYS.BR+5)-y)<3.6);if(h>=0)return{k:'br',i:h};
    const i=G.D.b.findIndex(b=>Math.hypot(b[0]-x,b[1]-y)<PHYS.BR+2.2);return i>=0?{k:'b',i,dx:G.D.b[i][0]-x,dy:G.D.b[i][1]-y}:null}
  if(G.mode!=='shop')return null;const L=G.L;
  if(tool==='bell'){const i=L.bells.findIndex(b=>Math.hypot(b.x-x,b.y-y)<5);return i>=0?{k:'bl',i,dx:L.bells[i].x-x,dy:L.bells[i].y-y}:null}
  if(tool==='cup'){const i=L.cups.findIndex(c=>Math.abs(c.x-x)<9&&y>c.y-5&&y<c.y+13);return i>=0?{k:'cu',i,dx:L.cups[i].x-x,dy:L.cups[i].y-y}:null}
  if(tool==='chute'){const i=L.chutes.findIndex(c=>Math.hypot(c.x-x,c.y-y)<9);return i>=0?{k:'ch',i,dx:L.chutes[i].x-x,dy:L.chutes[i].y-y}:null}
  return null;
}
const clampX=x=>PHYS.r2(Math.max(3,Math.min(PHYS.W-3,x))),clampY=(y,lo=3,hi=PHYS.H-3)=>PHYS.r2(Math.max(lo,Math.min(hi,y)));
function moveHeld(h,x,y){
  const nx=clampX(x+h.dx),ny=clampY(y+h.dy);
  if(h.k==='br'){const b=G.D.b[h.i];b[2]=Math.round(Math.atan2(y-b[1],x-b[0])*1000)/1000;if(Math.abs(b[2]-(h.last||0))>.08){h.last=b[2];SND.tap()}return}
  if(h.k==='b'){if(!PHYS.canDraw(G.L,nx,ny))return;G.D.b[h.i]=[nx,ny,G.D.b[h.i][2]]}
  else if(h.k==='bl')Object.assign(G.L.bells[h.i],{x:nx,y:ny});
  else if(h.k==='cu')Object.assign(G.L.cups[h.i],{x:PHYS.r2(Math.max(10,Math.min(90,nx))),y:clampY(ny,8,PHYS.H-14)});
  else if(h.k==='ch')Object.assign(G.L.chutes[h.i],{x:nx,y:clampY(ny,4,PHYS.H-20),vx:nx<50?16:-16});
  if(G.mode==='shop')rebuildLive();
}
function place(tool,x,y){
  if(!PHYS.canDraw(G.L,x,y))return false;
  if(tool==='bump'){
    if(G.mode!=='shop'&&G.D.b.length>=(G.L.bump||0)){$('tBump').animate([{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:250});return false}
    if(G.mode==='shop'&&G.D.b.length>=12)return false;
    G.D.b.push([clampX(x),clampY(y),Math.round((PHYS.UP+(x<50?.4:-.4))*1000)/1000]);SND.place();buzz(8);
    if(!PLAY.tips.turn){PLAY.tips.turn=1;savePLAY();showTip('Drag the little knob to aim it',5000)}
    return true;
  }
  if(G.mode!=='shop')return false;const L=G.L;
  if(tool==='bell'&&L.bells.length<12){L.bells.push({x:clampX(x),y:clampY(y)});SND.bell(bellNote(L.bells[L.bells.length-1]));return true}
  if(tool==='cup'&&L.cups.length<4){L.cups.push({x:PHYS.r2(Math.max(10,Math.min(90,x))),y:clampY(y,8,PHYS.H-14),w:12,c:-1,need:1e9});SND.place();return true}
  if(tool==='chute'&&L.chutes.length<3){L.chutes.push({x:clampX(x),y:clampY(y,4,PHYS.H-20),vx:x<50?16:-16,vy:0,c:L.chutes.length,n:1e9});SND.place();return true}
  return false;
}
// a bell's note in the workshop follows its height: higher up rings higher
const bellNote=b=>Math.round(14-b.y/PHYS.H*13);

/* clearing everything takes a second tap */
let clearArm=null;
function disarmClear(){if(clearArm){clearTimeout(clearArm);clearArm=null}$('clearBtn').classList.remove('arm');$('clearBtn').textContent='Clear all'}
$('clearBtn').addEventListener('click',()=>{
  if(!G)return;if(!clearArm){$('clearBtn').classList.add('arm');$('clearBtn').textContent='Tap again to clear';clearArm=setTimeout(disarmClear,3500);return}
  disarmClear();pushUndo();G.D=emptyD();if(G.mode==='shop'){G.L.bells=[];G.L.cups=[];G.L.chutes=G.L.chutes.slice(0,1);rebuildLive()}
  SND.erase();changed();setTool(G.mode==='shop'?'draw':'draw');
});
$('tUndo').addEventListener('click',()=>{
  if(!G||!G.undo.length)return;if(G.w&&G.mode!=='shop')stopRun(false);
  const s=JSON.parse(G.undo.pop());G.D=PHYS.clean(s.D,G.L);if(G.mode==='shop'&&s.L)Object.assign(G.L,shopLevel(s.L,true));
  SND.undo();changed();if(G.mode==='shop')rebuildLive();setTool(G.tool);
});

/* ---------- hints: a ramp (or bumper) from a drawing that works ---------- */
function hintParts(){const s=G&&G.L.sol;if(!s)return[];return[...s.s.map(p=>({s:p,pin:(s.pin||[]).filter(q=>PHYS.pinnedBy(p,[q]))})),...s.b.map(b=>({b}))]}
function updGhost(){if(!G||G.lesson)return;const ps=hintParts().slice(0,G.shown);G.ghost=ps.filter(p=>p.s).map(p=>p.s);G.ghostP=ps.filter(p=>p.pin).flatMap(p=>p.pin);G.ghostB=ps.filter(p=>p.b).map(p=>p.b);setTools()}
$('tHint').addEventListener('click',()=>{
  if(!G||G.lesson||G.mode==='shop')return;SND.init();if(G.shown>=hintParts().length)return;
  G.shown++;G.hints=Math.max(G.hints,G.shown);SND.hint();updGhost();hideTip();persist();
});

/* ---------- letting the marbles roll ---------- */
$('tPlay').addEventListener('click',()=>{SND.init();if(!G)return;if(G.w)stopRun(false);else startRun()});
function startRun(){
  if(!G||G.over)return;G.pulse=false;
  if(G.lesson)hideTip();else if($('tip').textContent===COACH.play)hideTip();
  G.w=PHYS.build(G.mode==='shop'?shopRunLevel():G.L,G.D);G.acc=0;G.t0=performance.now()/1000;G.tr=new Map();G.endAt=0;
  if(G.mode!=='shop'){G.runs++;persist()}
  setTools();
}
function stopRun(quiet){
  if(!G||!G.w)return;
  if(G.mode!=='shop'&&G.tr){G.trail=[...G.tr.values()].slice(0,12)}
  G.w=null;SND.roll(0,0);setTools();if(!quiet)persist();
}
function rebuildLive(){
  // the workshop keeps rolling while you build: swap in the new track but keep the marbles where they are
  if(!G||G.mode!=='shop'||!G.w)return;const old=G.w,w=PHYS.build(shopRunLevel(),G.D);
  w.m=old.m;w.t=old.t;w.id=old.id;w.chutes.forEach((c,i)=>{const o=old.chutes[i];if(o){c.out=o.out;c.next=o.next}else c.next=old.t});
  w.cups.forEach((c,i)=>{const o=old.cups[i];if(o){c.n=o.n;c.balls=o.balls}});w.bells.forEach((b,i)=>{const o=old.bells[i];if(o){b.at=o.at;b.rung=o.rung}});
  G.w=w;
}
function runTick(dt){
  const w=G.w;if(!w)return;
  G.acc+=dt*(PLAY.slow?.45:1);let k=0;
  while(G.acc>=PHYS.DT&&k<24){PHYS.step(w);G.acc-=PHYS.DT;k++;
    if(G.tr&&k%3===0)for(const m of w.m){if(m.st!==0)continue;let a=G.tr.get(m.id);if(!a){if(G.tr.size>=12)continue;a=[];G.tr.set(m.id,a)}if(a.length<1600)a.push(PHYS.r2(m.x),PHYS.r2(m.y))}}
  if(G.acc>PHYS.DT*24)G.acc=0;
  // what happened: sounds, sparkles, buzzes
  for(const e of w.ev){
    if(e.k==='hit')SND.hit(e.v,e.w);
    else if(e.k==='clack')SND.clack(e.v);
    else if(e.k==='bump'){SND.bump();buzz(12);DR.burst('bump',e.x,e.y)}
    else if(e.k==='bell'){SND.bell(G.mode==='shop'?bellNote(w.bells[e.i]):4+e.i*2);DR.burst('bell',e.x,e.y-1);if(e.first&&G.mode!=='shop')buzz(10)}
    else if(e.k==='cup'){const c=w.cups[e.i];c.flash=w.t;SND.cup(e.n,c.need>1e6?((e.n-1)%5)+1:c.need,e.ok);DR.burst('cup',e.x,e.y);buzz(e.ok?20:8)}
    else if(e.k==='lost'){if(e.y>PHYS.H)SND.splash()}
    else if(e.k==='fade'){SND.fade();DR.burst('fade',e.x,e.y)}
    else if(e.k==='gate'){SND.gate();buzz(15)}
    else if(e.k==='drop')SND.drop();
    else if(e.k==='clunk')SND.hit(e.v*.8,'track');
    else if(e.k==='band'){SND.band(e.v,e.l);buzz(6)}
    else if(e.k==='win')won();
    else if(e.k==='done'&&!w.won)G.endAt=performance.now()/1000+.7;
  }
  w.ev.length=0;
  // rolling rumble
  let a=0,sp=0;for(const m of w.m)if(m.st===0&&m.touch){const v=Math.hypot(m.vx,m.vy);a+=Math.min(1,v/120);sp=Math.max(sp,v)}
  SND.roll(Math.min(1,a*.6),Math.min(1,sp/200));
  if(G.endAt&&performance.now()/1000>G.endAt){G.endAt=0;missed()}
}
function missed(){
  // the run ended without filling every pot: back to drawing, with the paths still showing
  stopRun(false);G.fails++;
  if(G.lesson){const s0=G.D.s[G.D.s.length-1],n=s0?G.D.pin.filter(p=>PHYS.pinnedBy(s0,[p])).length:0;if(s0&&n<2){G.lesson.k=n?2:1;showTip(n?COACH.nail2:COACH.nail,0)}else{G.lesson.k=0;showTip(COACH.trace,0)}moveHand(0)}
  else if(!G.D.pin.length&&G.D.s.length&&G.fails<=2){showTip(COACH.nail,4000)}
  else if(!G.hints&&!G.stuck&&G.fails>=4&&G.L.sol){G.stuck=true;showTip(COACH.stuck,5000)}
  else if(G.fails===1&&G.mode==='canyon'&&G.key<=2)showTip(COACH.again,3500);
}
function won(){
  if(!G||G.over)return;G.over=true;G.wonAt=performance.now();SND.win();buzz(40);
  setTimeout(()=>{if(G&&G.over)finish()},1500);
}

/* ---------- finishing a canyon ---------- */
function finish(){
  if(!G)return;const w=G.w;
  if(G.lesson){lessonDone();return}
  const nb=(G.L.bells||[]).length,rung=w?w.rungAtWin||0:0,ink=Math.round(PHYS.ink(G.D));
  const stars=1|((nb===0||rung>=nb)?2:0)|(ink<=G.L.par?4:0);
  const r={id:gid(),at:Date.now(),mode:G.mode,lvl:String(G.key),stars,ink,par:G.L.par,runs:G.runs,hints:G.hints,secs:Math.round(G.secs),bells:rung,of:nb,day:today()};
  const before=best();
  RES.set(r.id,r);saveRes();queueUp(r);
  // the drawing stays, so you can come back and improve it, but it's no longer "in progress"
  if(G.mode==='canyon')SAVE.c[G.key]={D:G.D,runs:0,hints:0,secs:0,trail:null,done:1};else SAVE.daily={key:G.key,D:G.D,runs:0,hints:0,secs:0,done:1};
  if(SAVE.last&&SAVE.last.mode===G.mode&&String(SAVE.last.key)===String(G.key))SAVE.last=null;saveSAVE();
  let title='Canyon done';
  if(G.mode==='canyon'){
    title=`Canyon ${G.key} done`;const a=G.L.area,all=[...Array(8)].every((_,k)=>best().has(a*8+k+1)),was=[...Array(8)].every((_,k)=>before.has(a*8+k+1));
    if(all&&!was)title=`${AREAS[a].name} done`;if(best().size===NL&&before.size<NL)title='Every canyon done';
  }else title='Daily Canyon done';
  $('endT').textContent=title;
  [['awPot',1],['awBell',2],['awInk',4]].forEach(([id,bit],i)=>{const el=$(id);el.classList.remove('on');if(stars&bit)setTimeout(()=>{el.classList.add('on');SND.award(i)},250+i*260)});
  $('awBellT').textContent=nb?`${rung}/${nb} bells`:'Bells';
  $('awBell').hidden=!nb;
  const bits=[`ink <b>${num(ink)}</b> / ${G.L.par}`,plural(G.runs,'run'),dur(r.secs)];if(r.hints)bits.push(plural(r.hints,'hint'));
  $('endLine').innerHTML=bits.join(' · ');
  if(G.mode==='canyon'){$('endBack').textContent='Map';$('endNext').textContent=G.key<NL?'Next canyon':'Map'}
  else{$('endBack').textContent='Home';$('endNext').textContent='Canyons'}
  $('endM').hidden=false;SND.roll(0,0);
}
$('endBack').addEventListener('click',()=>{const m=G&&G.mode;$('endM').hidden=true;stopRun(true);G=null;show(m==='canyon'?'map':'home')});
$('endNext').addEventListener('click',()=>{
  const m=G&&G.mode,k=G&&G.key;$('endM').hidden=true;stopRun(true);G=null;
  if(m==='canyon'){if(k<NL)openCanyon(k+1,true);else show('map')}else show('map');
});
$('endAgain').addEventListener('click',()=>{
  // keep the drawing and try for more stars
  if(!G)return;$('endM').hidden=true;stopRun(true);const m=G.mode,k=G.key,D=G.D;G=null;
  if(m==='canyon')begin('canyon',k,LEVELS[k-1],{D});else begin('daily',k,dailyLevel(k),{D});
});

/* ---------- opening canyons ---------- */
function openCanyon(n,force){
  const b=best();if(!force&&!isOpen(n,b))return;
  if(!PLAY.seenTut&&n===1&&!b.size&&!(SAVE.c[1]&&SAVE.c[1].D&&SAVE.c[1].D.s.length)){startLesson(()=>openCanyon(1,true));return}
  begin('canyon',n,LEVELS[n-1],SAVE.c[n]||null);
}
const dailyCache=new Map();
function dailyLevel(d){
  if(dailyCache.has(d))return dailyCache.get(d);
  const L=GEN.daily(d);
  L.area=0;dailyCache.set(d,L);return L;
}
function openDaily(){const d=today(),s=SAVE.daily;begin('daily',d,dailyLevel(d),s&&s.key===d?s:null)}
$('cCanyons').addEventListener('click',()=>{SND.init();if(!PLAY.seenTut&&!best().size)openCanyon(1);else show('map')});
$('cDaily').addEventListener('click',()=>{SND.init();openDaily()});
$('cShop').addEventListener('click',()=>{SND.init();openShop()});
$('cCont').addEventListener('click',()=>{SND.init();const c=continuable();if(!c)return;if(c.mode==='canyon')openCanyon(+c.key,true);else openDaily()});

/* ---------- the workshop: build anything, marbles keep coming ---------- */
const SHOP_TOOLS=[['draw','Track'],['band','Rubber band'],['bump','Bumper'],['bell','Bell'],['cup','Pot'],['chute','Chute'],['erase','Erase']];
function shopLevel(L,keepAll){
  const c=o=>({x:+o.x,y:+o.y});
  const out={chutes:(L.chutes||[]).slice(0,3).map((o,i)=>({...c(o),vx:+o.vx||16,vy:0,c:i,n:1e9})),bells:(L.bells||[]).slice(0,12).map(c),cups:(L.cups||[]).slice(0,4).map(o=>({...c(o),w:12,c:-1,need:1e9}))};
  for(const k of['chutes','bells','cups'])out[k]=out[k].filter(o=>Number.isFinite(o.x)&&Number.isFinite(o.y));
  if(!out.chutes.length&&!keepAll)out.chutes=[{x:12,y:10,vx:16,vy:0,c:0,n:1e9}];
  return out;
}
const shopRunLevel=()=>Object.assign({},G.L,{endless:true,colors:G.L.chutes.length>1});
function openShop(){
  const s=SAVE.shop;
  const L=Object.assign(shopLevel(s&&s.L||{chutes:[{x:12,y:10,vx:16}],bells:[{x:65,y:55},{x:45.3,y:82},{x:57.6,y:113}],cups:[{x:62,y:126}]}),{bump:12,ink:1e9,par:0,area:0});
  if(!L.chutes.length)L.chutes=[{x:12,y:10,vx:16,vy:0,c:0,n:1e9}];
  begin('shop','shop',L,{D:s?s.D:{s:[[5,24,44,36],[94,50,58,66],[8,84,40,98]],b:[]}});
}
function buildShopTools(){
  $('wtools').innerHTML=SHOP_TOOLS.map(([k,n])=>`<button data-t="${k}" aria-label="${n}" aria-pressed="false">${k==='draw'?'<svg class="i"><use href="#i-pen"/></svg>':k==='erase'?'<svg class="i"><use href="#i-erase"/></svg>':k==='bump'?'<svg class="i"><use href="#i-bump"/></svg>':k==='band'?'<svg class="i"><use href="#i-band"/></svg>':k==='bell'?'<svg class="i"><use href="#i-bell"/></svg>':k==='cup'?'<svg class="i"><use href="#i-pot"/></svg>':'<svg class="i" viewBox="0 0 24 24"><path d="M8 3v8a4 4 0 004 4h8"/><path d="M5 3h6"/><circle cx="18" cy="19" r="2"/></svg>'}</button>`).join('');
}
$('wtools').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;SND.tap();setTool(b.dataset.t)});
function leaveGame(){
  if(!G)return;stopRun(true);persist();const m=G.mode,les=G.lesson;G=null;hideTip();$('hand').hidden=true;
  $('tDraw').hidden=$('tErase').hidden=$('tBand').hidden=false;
  show(les?'home':m==='canyon'?'map':'home');
}
$('gBack').addEventListener('click',leaveGame);

/* ---------- the first lesson: trace a ramp, then let them roll ---------- */
let afterLesson=null;
function startLesson(after){afterLesson=after||null;begin('canyon',1,LEVELS[0],null,{lesson:{k:0}})}
function lessonDone(){
  showTip('That’s it! Every canyon works like this',0);
  setTimeout(()=>{
    if(!G||!G.lesson)return;PLAY.seenTut=true;savePLAY();hideTip();stopRun(true);G=null;$('hand').hidden=true;
    const a=afterLesson;afterLesson=null;if(a)a();else show('home');
  },2200);
}
// the pointing hand slides along the dotted ramp
function moveHand(){$('hand').hidden=false;G.handT=performance.now()}
function handFrame(){
  if(!G||!G.lesson||$('hand').hidden||G.pulse)return;
  if((G.lesson.k===1||G.lesson.k===2)&&G.D.s.length){const[mx,my]=PHYS.along(G.D.s[G.D.s.length-1],G.lesson.k===1?.25:.75),g=DR.geom(),h=$('hand'),u=((performance.now()-G.handT)/900)%1;
    h.style.left=(g.ox+mx*g.s)+'px';h.style.top=(g.oy+(my+(u<.3?u*4:1.2-(u-.3)*1.7))*g.s)+'px';h.style.opacity=1;return}
  const p=(G.L.les||G.L.sol).s[0],u=((performance.now()-G.handT)/1600)%1.4,f=Math.min(1,u);
  const L=PHYS.len(p);let want=f*L,x=p[0],y=p[1];for(let i=2;i<p.length;i+=2){const d=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]);if(want<=d){x=p[i-2]+(p[i]-p[i-2])*want/d;y=p[i-1]+(p[i+1]-p[i-1])*want/d;break}want-=d;x=p[i];y=p[i+1]}
  const g=DR.geom(),h=$('hand');h.style.left=(g.ox+x*g.s)+'px';h.style.top=(g.oy+y*g.s)+'px';h.style.opacity=u>1.2?0:1;
}
$('tutBtn').addEventListener('click',()=>{closeAll();if(G)leaveGameQuiet();SND.init();startLesson(null)});
function leaveGameQuiet(){stopRun(true);persist();G=null;hideTip();$('hand').hidden=true;$('tDraw').hidden=$('tErase').hidden=$('tBand').hidden=false}

/* ---------- tips ---------- */
let tipT=null;
function showTip(text,ms){clearTimeout(tipT);const t=$('tip');t.textContent=text;t.hidden=false;if(ms)tipT=setTimeout(hideTip,ms)}
function hideTip(){clearTimeout(tipT);$('tip').hidden=true}

/* ---------- sheets ---------- */
function closeAll(){document.querySelectorAll('.modal').forEach(m=>{if(m.id!=='endM')m.hidden=true})}
document.querySelectorAll('.modal').forEach(m=>m.addEventListener('click',e=>{if(e.target===m&&m.id!=='endM')m.hidden=true;if(e.target.closest('[data-close]'))m.hidden=true}));
function openStyle(){
  $('stChips').innerHTML=STYLES.map(([k,n])=>`<button data-k="${k}" aria-pressed="${OPT.style===k}">${n}</button>`).join('');
  $('mlChips').innerHTML=MLOOKS.map(([k,n])=>`<button data-k="${k}" aria-pressed="${OPT.look===k}">${n}</button>`).join('');
  document.querySelectorAll('[data-so]').forEach(b=>b.setAttribute('aria-checked',SO[b.dataset.so]!==false));
  document.querySelectorAll('[data-opt]').forEach(b=>b.setAttribute('aria-checked',!!OPT[b.dataset.opt]));
  document.querySelectorAll('[data-play]').forEach(b=>b.setAttribute('aria-checked',!!PLAY[b.dataset.play]));
  drawBg();$('vol').value=SO.vol;$('styleM').hidden=false;
}
function drawBg(){BACKDROP.picker($('bgSet'),{value:OPT.bg,move:OPT.bgmove,night:darkStyle(),orig:{name:'Original',bg:'radial-gradient(120% 80% at 50% 10%,var(--bg1),var(--bg2))'},accent:'var(--acc)',swClass:'sw',rowClass:'row',
  onChange:(v,mv)=>{OPT.bg=v;OPT.bgmove=mv;saveOPT();applyStyle();drawBg();SND.tap()}})}
$('hStyle').addEventListener('click',()=>{SND.init();openStyle()});$('gStyle').addEventListener('click',()=>{SND.init();openStyle()});
$('stChips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;OPT.style=b.dataset.k;saveOPT();applyStyle();openStyle();SND.tap()});
$('mlChips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;OPT.look=b.dataset.k;saveOPT();applyStyle();openStyle();SND.tap()});
document.querySelectorAll('[data-so]').forEach(b=>b.addEventListener('click',()=>{SND.init();const k=b.dataset.so;SO[k]=SO[k]===false;saveSO();SND.apply();b.setAttribute('aria-checked',SO[k]);if(k==='sfx')SND.test()}));
document.querySelectorAll('[data-opt]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.opt;OPT[k]=!OPT[k];saveOPT();applyStyle();b.setAttribute('aria-checked',OPT[k])}));
document.querySelectorAll('[data-play]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.play;PLAY[k]=!PLAY[k];savePLAY();b.setAttribute('aria-checked',PLAY[k]);if(k==='vib')buzz(20)}));
$('vol').addEventListener('input',()=>{SO.vol=+$('vol').value;saveSO();SND.apply()});
$('vol').addEventListener('change',()=>SND.test());
$('hHelp').addEventListener('click',()=>{$('helpM').hidden=false;drawIcons();requestAnimationFrame(drawIcons)});

/* ---------- results screen ---------- */
$('hStats').addEventListener('click',()=>show('stats'));
$('sBack').addEventListener('click',()=>{$('csvBox').innerHTML='';show('home')});
const starIcons=b=>[['pot',1],['bell',2],['feather',4]].filter(([,bit])=>b&bit).map(([i])=>`<svg class="i sticon"><use href="#i-${i}"/></svg>`).join('');
function renderStats(){
  const all=results(),st=streaks(),b=best();let stars=0;for(const v of b.values())stars+=nStars(v);
  const T=[[`${b.size}/${NL}`,'Canyons done'],[`${stars}/${NL*3}`,'Stars'],[num(st.cur),'Daily streak'],[num(st.best),'Best streak'],
    [num(all.length),'Canyons finished'],[num(all.reduce((s,r)=>s+r.bells,0)),'Bells rung'],[num(all.reduce((s,r)=>s+r.runs,0)),'Runs'],[dur(all.reduce((s,r)=>s+r.secs,0)),'Time in the canyon']];
  $('sTiles').innerHTML=T.map(([v,s])=>`<div class="tile"><b>${esc(v)}</b><span>${esc(s)}</span></div>`).join('');
  const modes=['canyon','daily'].map(m=>{const rs=all.filter(r=>r.mode===m);if(!rs.length)return'';
    const avgI=rs.reduce((s,r)=>s+r.ink,0)/rs.length,avgP=rs.reduce((s,r)=>s+r.par,0)/rs.length,avgR=rs.reduce((s,r)=>s+r.runs,0)/rs.length;
    return`<div class="li"><span>${MODE_NAME[m]}<br><small>${plural(rs.length,'finish','finishes')} · ${plural(rs.filter(r=>r.stars===7).length,'three-star')}</small></span><span class="r">${Math.round(avgI)} / ${Math.round(avgP)}<br><small>avg ink / mark · ${avgR.toFixed(1)} runs</small></span></div>`}).join('');
  $('sModes').innerHTML=modes||'<div class="empty">Nothing yet. Fill a pot!</div>';
  $('sList').innerHTML=all.slice(0,40).map(r=>{const d=new Date(r.at);
    return`<div class="li"><span>${r.mode==='canyon'?'Canyon '+esc(r.lvl):'Daily Canyon'} ${starIcons(r.stars)}<br><small>${d.toLocaleDateString('en-US',{month:'short',day:'numeric'})} ${d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</small></span><span class="r">ink ${num(r.ink)} / ${r.par}<br><small>${plural(r.runs,'run')} · ${dur(r.secs)}${r.hints?' · '+plural(r.hints,'hint'):''}</small></span></div>`}).join('')||'<div class="empty">Your finished canyons show here.</div>';
}
const p2=n=>String(n).padStart(2,'0');
const CSV_HEAD='date,mode,canyon,stars,ink,mark,runs,hints,seconds,bells,of,day';
function csv(){
  const rows=[CSV_HEAD];
  for(const r of results().reverse()){const d=new Date(r.at);rows.push([`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`,r.mode,r.lvl,r.stars,r.ink,r.par,r.runs,r.hints,r.secs,r.bells,r.of,r.day].join(','))}
  return rows.join('\n');
}
$('csvBtn').addEventListener('click',async()=>{
  const text=csv();let ok=false;try{await navigator.clipboard.writeText(text);ok=true}catch(e){}
  $('csvBox').innerHTML=`<p class="note">${ok?'Copied. ':''}You can also select the text below.</p><textarea readonly></textarea>`;$('csvBox').querySelector('textarea').value=text;
});
$('impBtn').addEventListener('click',()=>{
  $('csvBox').innerHTML='<p class="note">Paste results copied from Marble Canyon on another device.</p><textarea id="impText" placeholder="'+CSV_HEAD+'"></textarea><div class="btns" style="margin-top:8px"><button id="impGo">Add these results</button></div>';
  $('impGo').addEventListener('click',()=>{const n=importCSV($('impText').value);$('csvBox').innerHTML=`<p class="note">${n?`Added ${plural(n,'result')}.`:'No new results found.'}</p>`});
});
const sameKey=r=>r.mode+'|'+r.lvl+'|'+Math.floor(r.at/60000)+'|'+r.ink;
function importCSV(text){
  const have=new Set([...RES.values()].map(sameKey));let n=0;
  for(const line of String(text).split(/\r?\n/)){
    const f=line.split(',').map(x=>x.trim());if(f.length<11)continue;
    const m=f[0].match(/^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)$/);if(!m)continue;
    const at=new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5]).getTime();
    const r=clean({id:'imp-'+at.toString(36)+'-'+f[1]+'-'+f[2]+'-'+f[4],at,mode:f[1],lvl:f[2],stars:f[3],ink:f[4],par:f[5],runs:f[6],hints:f[7],secs:f[8],bells:f[9],of:f[10],day:f[11]||''});
    if(!r||RES.has(r.id)||have.has(sameKey(r)))continue;
    have.add(sameKey(r));RES.set(r.id,r);queueUp(r);n++;
  }
  saveRes();renderStats();return n;
}
let resetArm=null;const deleting=new Set();
$('resetBtn').addEventListener('click',async()=>{
  const b=$('resetBtn');if(!RES.size)return;
  if(!resetArm){b.textContent='Clear all?';resetArm=setTimeout(()=>{resetArm=null;b.textContent='Clear'},4000);return}
  clearTimeout(resetArm);resetArm=null;b.textContent='Clear';
  const ids=[...RES.keys()];ids.forEach(id=>deleting.add(id));RES.clear();up.length=0;saveRes();renderStats();
  if(col)for(const id of ids){try{await col.doc(id).delete()}catch(e){}}
});

/* ---------- sync to the Claude account when this runs as a Claude artifact ---------- */
let col=null,upBusy=false;const up=[];
const SYNC={local:'Results are saved on this device.',loading:'Loading your saved results…',slow:"Can't reach your saved results yet. Showing this device's copy.",synced:'Results sync to your Claude account, so they follow you across devices.',error:'Syncing stopped. Results are still saved on this device.',full:'Your results storage is full. New results are saved on this device only.'};
const setSync=k=>{$('sync').textContent=SYNC[k]};
function queueUp(r){if(col&&!up.includes(r)){up.push(r);pump()}}
async function pump(){if(upBusy)return;upBusy=true;while(up.length){const r=up.shift();if(!RES.has(r.id))continue;const{synced,...body}=r;void synced;for(let k=0;k<2;k++){try{await col.doc(r.id).set(body);const c=RES.get(r.id);if(c){c.synced=true;saveRes()}break}catch(e){if(e&&e.code==='unavailable'&&!k){await new Promise(z=>setTimeout(z,800+Math.random()*1200));continue}setSync(e&&e.code==='quota_exceeded'?'full':'error');up.length=0;break}}}upBusy=false}
(async()=>{try{
  if(!window.claude||!window.claude.use)return;
  const db=await window.claude.use('db'),user=await window.claude.use('user');if(!db||!user)return;
  const uid=await user.id();if(!uid)return;col=db.collection('data/users/'+uid);/* private to each player */setSync('loading');
  const tm=setTimeout(()=>setSync('slow'),10000);
  col.onSnapshot(snap=>{const ids=new Set();for(const d of snap.docs){if(deleting.has(d.id))continue;const c=clean({...d.data(),id:d.id});if(!c)continue;c.synced=true;ids.add(c.id);RES.set(c.id,c)}
    if(!snap.metadata.fromCache){clearTimeout(tm);setSync('synced');for(const r of[...RES.values()]){if(ids.has(r.id))continue;if(r.synced&&!snap.metadata.hasPendingWrites)RES.delete(r.id);else if(!r.synced)queueUp(r)}}
    saveRes();if(view==='stats')renderStats();if(view==='home')drawHome();if(view==='map')drawMap()},()=>{clearTimeout(tm);setSync('error')});
}catch(e){setSync('local')}})();

/* ---------- one loop draws whatever is on screen ---------- */
let lastT=performance.now(),fr=0;
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(.05,(now-lastT)/1000);lastT=now;const t=now/1000;fr++;
  if(view==='game'&&G){
    if(G.w)runTick(dt);if(!G)return;
    if(!document.hidden&&performance.now()-G.lastIn<90000&&!G.over&&G.mode!=='shop')G.secs+=dt;
    DR.frame({w:G.w,D:G.D,pen:G.pen,bandPen:G.bandPen,ghost:G.ghost&&G.ghost.length?G.ghost:null,ghostP:G.ghostP,trail:PLAY.trail?G.trail:null,held:G.held,ghostB:G.ghostB,handles:G.tool==='bump'},t);
    if(G.lesson)handFrame();
  }else if(view==='home'&&heroW){
    let k=0;heroAcc+=dt;while(heroAcc>=PHYS.DT&&k<24){PHYS.step(heroW);heroAcc-=PHYS.DT;k++}heroW.ev.length=0;
    heroW.m=heroW.m.filter(m=>m.st===0||heroW.t-m.end<1);
    heroDR.frame({w:heroW,D:HERO.D},t);
  }
}
let heroAcc=0;

/* ---------- start ---------- */
TS=textScale();document.documentElement.style.setProperty('--ts',TS);
startHero();applyStyle();show('home');requestAnimationFrame(loop);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{drawIcons()}).catch(()=>{});
new ResizeObserver(()=>{if(G&&view==='game')DR.layout()}).observe($('area'));
addEventListener('resize',()=>{if(G&&view==='game')DR.layout();if(view==='map')drawMap();if(view==='home')heroDR.layout();drawIcons()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){persist();SND.roll(0,0)}});
document.addEventListener('pointerdown',()=>SND.init(),{once:true});
/* open a mode straight from a link such as index.html#daily (the Android app's shortcuts use this) */
function deepLink(){const h=location.hash.slice(1);if(!h)return;closeAll();if(G)leaveGameQuiet();$('endM').hidden=true;
  if(h==='daily')openDaily();else if(h==='canyons')show('map');else if(h==='workshop')openShop()}
deepLink();addEventListener('hashchange',deepLink);
/* Android back button: close whatever is open, then step back towards the home screen. Returns false at home. */
window.__back=()=>{
  const open=[...document.querySelectorAll('.modal')].filter(m=>!m.hidden);
  if(open.length){const m=open[open.length-1];if(m.id==='endM'){$('endBack').click();return true}m.hidden=true;return true}
  if(view==='game'){leaveGame();return true}
  if(view!=='home'){$('csvBox').innerHTML='';show('home');return true}
  return false;
};
window.__pause=()=>persist();
window.__mc={get G(){return G},RES,SAVE,begin,openCanyon,openDaily,openShop,startRun,stopRun,finish,best,dailyLevel,startLesson,DR};
