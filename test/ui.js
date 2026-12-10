/* Plays the app in a phone-sized headless browser with a real finger (mouse drags and taps): the first lesson,
   drawing and erasing track, undo, clear, hints, aiming a bumper, saving and resuming after a reload, the map,
   the Daily Canyon, the Workshop, every style and marble look, results, Copy CSV and Import, the back button,
   and checks nothing spills off the screen. Takes screenshots.
   Serve the folder on :8810 first (python3 -m http.server 8810).
   node test/ui.js [width] [height] [text size %]   (needs Playwright) */
const {chromium}=require(process.env.PW||'playwright');
const fs=require('fs');
const W=+(process.argv[2]||360),H=+(process.argv[3]||740),TS=+(process.argv[4]||100),OUT=process.env.OUT||'/tmp/mc-shots',URL='http://localhost:8810/index.html';
fs.mkdirSync(OUT,{recursive:true});
(async()=>{
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,hasTouch:true});
  await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:'http://localhost:8810'});
  const pg=await ctx.newPage();const errs=[];let fails=0,checks=0;const ok=(c,m)=>{checks++;if(!c){fails++;console.log('FAIL',m)}};
  pg.on('pageerror',e=>errs.push('pageerror: '+e.message));pg.on('console',m=>{if(m.type()==='error'&&!/404|Failed to load/.test(m.text()))errs.push('console: '+m.text())});
  if(TS!==100)await pg.addInitScript(ts=>{document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=`html{-webkit-text-size-adjust:${ts}%;text-size-adjust:${ts}%}body{zoom:${ts/100}}`;document.head.appendChild(s)})},TS);
  await pg.addInitScript(()=>{try{if(!localStorage.getItem('mc-sound-v1'))localStorage.setItem('mc-sound-v1',JSON.stringify({music:false,roll:false}))}catch(e){}});
  await pg.goto(URL);await pg.waitForTimeout(700);
  const tag=`${W}x${H}-${TS}`,shot=async n=>{await pg.screenshot({path:`${OUT}/${tag}-${n}.png`})};
  const tap=async sel=>{const el=await pg.$(sel);if(!el)throw new Error('no '+sel);await el.scrollIntoViewIfNeeded();const bb=await el.boundingBox();await pg.touchscreen.tap(bb.x+bb.width/2,bb.y+bb.height/2);await pg.waitForTimeout(150)};
  const fits=async where=>{const bad=await pg.evaluate(()=>{const bad=[];
    document.querySelectorAll('section:not([hidden]) *, .modal:not([hidden]) *').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||e.closest('textarea,#mapScroll'))return;if(r.right>innerWidth+1||r.left<-1)bad.push('offscreen: '+(e.id||e.className.baseVal||e.className||e.tagName)+' '+Math.round(r.left)+'..'+Math.round(r.right))});
    document.querySelectorAll('.mcard b,.mcard span,.chips button,.big,.tile b,.li .r,.top h2,.award').forEach(e=>{if(e.offsetParent&&e.scrollWidth>e.clientWidth+2)bad.push('clipped: '+e.textContent.slice(0,30)+' '+e.scrollWidth+'/'+e.clientWidth)});
    const hud=document.querySelector('#game:not([hidden]) .hud');if(hud){const r=hud.getBoundingClientRect();if(r.height>90)bad.push('top bar too tall '+r.height)}
    const area=document.querySelector('#game:not([hidden]) #area');if(area){const r=area.getBoundingClientRect();if(r.height<innerHeight*.5)bad.push('canyon too small '+Math.round(r.height))}
    const sh=document.querySelector('.modal:not([hidden]) .sheet');if(sh&&sh.getBoundingClientRect().bottom>innerHeight+1)bad.push('sheet runs off the bottom');
    return[...new Set(bad)].slice(0,8)});ok(!bad.length,where+' layout: '+bad.join(' | '))};
  const waitFor=async(fn,ms=9000,arg)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await pg.evaluate(fn,arg))return true;await pg.waitForTimeout(100)}return false};
  const scr=p=>pg.evaluate(p=>__mc.DR.toScreen(p[0],p[1]),p);
  // drag a finger along a stroke given in canyon units
  const drag=async(s)=>{const pts=[];for(let i=0;i<s.length;i+=2)pts.push(await scr([s[i],s[i+1]]));await pg.mouse.move(pts[0][0],pts[0][1]);await pg.mouse.down();
    for(let i=1;i<pts.length;i++){const[a,b2]=pts[i-1],[c,d]=pts[i];const n=Math.max(2,Math.ceil(Math.hypot(c-a,d-b2)/6));for(let k=1;k<=n;k++)await pg.mouse.move(a+(c-a)*k/n,b2+(d-b2)*k/n)}await pg.mouse.up();await pg.waitForTimeout(60)};
  const tapAt=async p=>{const q=await scr(p);await pg.mouse.click(q[0],q[1]);await pg.waitForTimeout(80)};
  // draws the canyon's kept drawing like a player would: strokes, then bumpers placed and aimed with the knob
  const drawSol=async(nailFirst)=>{const sol=await pg.evaluate(()=>__mc.G.lesson&&__mc.G.L.les||__mc.G.L.sol);
    if((await pg.getAttribute('#tDraw','aria-pressed'))!=='true')await tap('#tDraw');
    for(let i=0;i<sol.s.length;i++)await drag(sol.s[i]);
    if(sol.pin&&nailFirst!==false)for(const q of sol.pin)await tapAt(q);
    if(sol.b.length){await tap('#tBump');for(const bb of sol.b){await tapAt(bb);const cur=await pg.evaluate(()=>__mc.G.D.b[__mc.G.D.b.length-1]);
      const kx=cur[0]+Math.cos(cur[2])*8.4,ky=cur[1]+Math.sin(cur[2])*8.4;const a0=Math.atan2(ky-cur[1],kx-cur[0]);let a1=bb[2];
      const path=[];for(let k=0;k<=12;k++){const a=a0+(a1-a0)*k/12;path.push(cur[0]+Math.cos(a)*8.4,cur[1]+Math.sin(a)*8.4)}await drag(path)}await tap('#tDraw')}
    return sol};
  const play=async()=>{await pg.evaluate(()=>document.getElementById('tPlay').click());await pg.waitForTimeout(100)};
  const winSheet=()=>waitFor(()=>!document.getElementById('endM').hidden,20000);

  /* ---- home ---- */
  await shot('home');await fits('home');
  ok(await pg.isHidden('#cCont'),'no Continue card on a fresh start');
  /* ---- first time: Canyons starts the lesson ---- */
  await tap('#cCanyons');await pg.waitForTimeout(400);
  ok(await pg.evaluate(()=>__mc.G&&__mc.G.lesson),'first Canyons tap opens the lesson');
  ok(await pg.isVisible('#hand'),'the lesson shows the pointing hand');ok(await pg.isVisible('#tip'),'the lesson shows a tip');
  await shot('lesson');await fits('lesson');
  await drawSol(false);ok(await pg.evaluate(()=>__mc.G.D.s.length===1),'tracing the dotted ramp draws a ramp');
  ok(/nail/.test(await pg.textContent('#tip')),'then it says to nail the ramp');ok(await pg.isVisible('#hand'),'the hand points at the ramp');await shot('lesson-nail');
  await tapAt(await pg.evaluate(()=>__mc.G.L.les.pin[0]));ok(await pg.evaluate(()=>__mc.G.D.pin.length===1),'tapping the ramp nails it');
  ok(/second/.test(await pg.textContent('#tip')),'then it asks for a second nail');
  await tapAt(await pg.evaluate(()=>__mc.G.L.les.pin[1]));ok(await pg.evaluate(()=>__mc.G.D.pin.length===2),'second nail');
  ok(/Play/.test(await pg.textContent('#tip')),'then it says to tap Play');
  await play();ok(await waitFor(()=>__mc.G&&__mc.G.w&&__mc.G.w.won,9000),'lesson marbles fill the pot');await shot('lesson-roll');
  ok(await waitFor(()=>__mc.G&&!__mc.G.lesson&&__mc.G.key===1,9000),'after the lesson, canyon 1 opens');
  ok(await pg.evaluate(()=>PLAY.seenTut),'lesson marked as seen');
  /* ---- canyon 1 with a finger ---- */
  await drawSol();await play();await pg.waitForTimeout(1200);await shot('c1-roll');
  ok(await winSheet(),'canyon 1 end sheet shows');await pg.waitForTimeout(900);await shot('end');await fits('end sheet');
  ok(/Canyon 1 done/.test(await pg.textContent('#endT')),'end title');
  ok(await pg.evaluate(()=>(__mc.best().get(1)&5)===5),'canyon 1 recorded with pots and light ink');
  ok(await pg.isVisible('#awPot.on'),'pots award lit');
  await tap('#endNext');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>__mc.G&&__mc.G.key===2),'Next canyon opens canyon 2');
  /* ---- drawing, undo, erase, clear ---- */
  await drag([20,60,50,70]);ok(await pg.evaluate(()=>__mc.G.D.s.length===1),'drag draws a ramp');
  const used=await pg.evaluate(()=>parseFloat(document.getElementById('inkUsed').style.width));ok(used>0,'ink bar fills as you draw');
  await drag([20,90,60,100]);ok(await pg.evaluate(()=>__mc.G.D.s.length===2),'second ramp');
  await tap('#tUndo');ok(await pg.evaluate(()=>__mc.G.D.s.length===1),'undo takes the last ramp away');
  /* ---- nails ---- */
  const nl0=await pg.evaluate(()=>+document.getElementById('nailN').textContent);ok(nl0>=2,'nails left shows in the ink row');
  await tapAt([35,65]);ok(await pg.evaluate(()=>__mc.G.D.pin.length===1),'a tap on a line nails it');
  ok(await pg.evaluate(n=>+document.getElementById('nailN').textContent===n-1,nl0),'one nail fewer left');await shot('nailed');
  await tapAt([35,65]);ok(await pg.evaluate(()=>__mc.G.D.pin.length===0),'a tap on a nail takes it out');
  await tap('#tUndo');ok(await pg.evaluate(()=>__mc.G.D.pin.length===1),'undo puts the nail back');
  await tap('#tUndo');ok(await pg.evaluate(()=>__mc.G.D.pin.length===0),'undo again takes it out');
  await play();ok(await waitFor(()=>__mc.G.w&&__mc.G.w.bodies.length===1&&__mc.G.w.bodies[0].y>70,4000),'a line without a nail falls when the marbles roll');
  await pg.waitForTimeout(500);await shot('fallen');await tap('#tPlay');
  // one nail: the line swings
  await tapAt([22,60.7]);await play();ok(await waitFor(()=>__mc.G.w&&__mc.G.w.bodies[0]&&__mc.G.w.bodies[0].j&&Math.abs(__mc.G.w.bodies[0].a)>.5,4000),'a line with one nail swings');
  await pg.waitForTimeout(300);await shot('swing');await tap('#tPlay');
  // a nail on its own
  await tapAt([70,40]);ok(await pg.evaluate(()=>__mc.G.D.pin.length===2),'a tap on open sand puts a nail on its own');
  /* ---- rubber bands ---- */
  await tap('#tBand');ok((await pg.getAttribute('#tBand','aria-pressed'))==='true','band tool');
  await drag([35,110,50,111]);ok(await pg.evaluate(()=>__mc.G.D.k.length===1),'dragging stretches a rubber band');
  await drag([50,111,52,104]);ok(await pg.evaluate(()=>__mc.G.D.k.length===1&&Math.abs(__mc.G.D.k[0][3]-104)<1.5),'dragging its end moves it');
  await shot('band');await tap('#tUndo');await tap('#tUndo');ok(await pg.evaluate(()=>__mc.G.D.k.length===0),'undo takes the band away');
  await tap('#tDraw');
  ok(await pg.evaluate(()=>!__mc.G.w&&Math.abs(__mc.G.D.s[0][1]-60)<1.5),'stopping puts the line back where it was drawn');
  await tap('#tErase');ok(await pg.isVisible('#clearBtn'),'erase shows Clear all');
  await drag([35,55,35,80]);ok(await pg.evaluate(()=>__mc.G.D.s.length===0),'rubbing out a ramp erases it');
  await tap('#tUndo');ok(await pg.evaluate(()=>__mc.G.D.s.length===1),'undo brings it back');
  await tap('#clearBtn');ok(await pg.evaluate(()=>__mc.G.D.s.length===1),'clear all needs a second tap');await tap('#clearBtn');
  ok(await pg.evaluate(()=>__mc.G.D.s.length===0),'clear all clears');await tap('#tDraw');
  // running out of ink stops the line
  const max=await pg.evaluate(()=>__mc.G.L.ink);const zig=[];for(let k=0;k<14;k++)zig.push(k%2?92:8,20+k*8);await drag(zig);
  ok(await pg.evaluate(max=>PHYS.ink(__mc.G.D)<=max+.5,max),'a line stops when the ink runs out');
  await tap('#tErase');await tap('#clearBtn');await tap('#clearBtn');await tap('#tDraw');
  /* ---- a run that misses goes back to drawing, with its paths showing ---- */
  await drag([40,30,10,40]);await play();ok(await waitFor(()=>!__mc.G.w,15000),'a missed run ends by itself');
  ok(await pg.evaluate(()=>__mc.G.trail&&__mc.G.trail.length>0),'last paths are kept');await shot('missed');
  /* ---- hints ---- */
  await tap('#tHint');ok(await pg.evaluate(()=>__mc.G.hints===1&&__mc.G.ghost.length===1),'hint shows a dotted ramp');await shot('hint');
  /* ---- save and resume after closing the app ---- */
  await tap('#tErase');await tap('#clearBtn');await tap('#clearBtn');await tap('#tDraw');
  const sol2=await pg.evaluate(()=>__mc.G.L.sol);await drag(sol2.s[0]);
  const mid=await pg.evaluate(()=>JSON.stringify(__mc.G.D));
  await pg.reload();await pg.waitForTimeout(700);
  ok(await pg.isVisible('#cCont'),'Continue card after reopening');ok(/Canyon 2/.test(await pg.textContent('#cContSub')),'Continue names canyon 2');
  await tap('#cCont');await pg.waitForTimeout(300);
  ok(await pg.evaluate(mid=>__mc.G&&__mc.G.key===2&&JSON.stringify(__mc.G.D)===mid&&__mc.G.hints===1,mid),'canyon 2 comes back exactly as it was, hint and all');
  await tap('#tErase');await tap('#clearBtn');await tap('#clearBtn');await drawSol();await play();ok(await winSheet(),'canyon 2 finishes');
  await tap('#endBack');ok(await pg.isVisible('#map'),'Map button opens the map');
  await pg.waitForTimeout(400);await shot('map');await fits('map');
  ok(await pg.evaluate(()=>{__mc.openCanyon(9);return !__mc.G}),'a locked canyon does not open');
  ok(await pg.evaluate(()=>document.querySelectorAll('.cn:not([disabled])').length===4),'canyons 1 to 4 are open');
  /* ---- a bumper canyon: place it and aim it with the knob ---- */
  await pg.evaluate(()=>__mc.openCanyon(17,true));await pg.waitForTimeout(300);
  ok(await pg.isVisible('#tBump'),'bumper button shows when bumpers are allowed');
  await drawSol();ok(await pg.evaluate(()=>__mc.G.D.b.length===1&&Math.abs(__mc.G.D.b[0][2]-__mc.G.L.sol.b[0][2])<.08),'bumper placed and aimed');
  await tap('#tBump');await shot('bumper');await tap('#tDraw');
  await play();ok(await winSheet(),'canyon 17 finishes with a bumper bounce');await shot('bumper-end');
  await tap('#endBack');
  /* ---- colours, cactus, gates and windmills ---- */
  for(const n of[25,35,40]){await pg.evaluate(n=>__mc.openCanyon(n,true),n);await pg.waitForTimeout(300);await shot('canyon'+n);await fits('canyon '+n);
    await drawSol();await play();ok(await winSheet(),'canyon '+n+' finishes with its kept drawing');await tap('#endBack')}
  /* ---- daily ---- */
  await tap('#mBack');await tap('#cDaily');await pg.waitForTimeout(300);ok(await pg.evaluate(()=>__mc.G&&__mc.G.mode==='daily'),'daily opens');
  await shot('daily');await fits('daily');
  await drawSol();await play();ok(await winSheet(),'daily finishes');
  await tap('#endBack');ok(/Done today/.test(await pg.textContent('#cDailySub')),'home says the daily is done');
  /* ---- workshop ---- */
  await tap('#cShop');await pg.waitForTimeout(300);ok(await pg.evaluate(()=>__mc.G&&__mc.G.mode==='shop'),'workshop opens');
  await shot('shop');await fits('workshop');
  await play();await pg.waitForTimeout(4000);ok(await pg.evaluate(()=>__mc.G.w&&__mc.G.w.cups[0].n>0&&__mc.G.w.bells.every(b=>b.rung)),'the ready-made run rings its bells and fills its pot');
  await tap('#wtools [data-t=bell]');await tapAt([30,140]);ok(await pg.evaluate(()=>__mc.G.L.bells.length===4),'add a bell');
  await tap('#wtools [data-t=cup]');await tapAt([24,138]);ok(await pg.evaluate(()=>__mc.G.L.cups.length===2),'add a pot');
  await tap('#wtools [data-t=chute]');await tapAt([80,12]);ok(await pg.evaluate(()=>__mc.G.L.chutes.length===2),'add a second chute');
  await tap('#wtools [data-t=draw]');await drag([60,20,96,30]);
  await pg.waitForTimeout(2500);ok(await pg.evaluate(()=>__mc.G.w&&__mc.G.w.m.filter(m=>m.st===0).length>2),'marbles keep coming');
  ok(await pg.evaluate(()=>!!__mc.G.w),'building while it runs keeps it running');
  await pg.waitForTimeout(2000);await shot('shop-run');
  await play();await tap('#gBack');await tap('#cShop');await pg.waitForTimeout(200);
  ok(await pg.evaluate(()=>__mc.G.L.bells.length===4&&__mc.G.L.chutes.length===2&&__mc.G.D.s.length===4),'workshop is kept');await tap('#gBack');
  /* ---- every style and marble look ---- */
  for(const s of['canyon','dusk','night','mesa','bold']){await tap('#hStyle');await tap(`#stChips [data-k=${s}]`);await tap('#styleM .big');await pg.waitForTimeout(150);await shot('style-'+s);await fits('style '+s)}
  await tap('#hStyle');await fits('style sheet');await shot('style-sheet');for(const l of['cats','steel','clay','glass'])await tap(`#mlChips [data-k=${l}]`);await tap('#styleM .big');
  await tap('#hStyle');await tap('#stChips [data-k=canyon]');await tap('#styleM .big');
  await pg.evaluate(()=>__mc.openCanyon(25,true));await pg.waitForTimeout(200);await tap('#gStyle');await tap('#mlChips [data-k=steel]');await tap('#styleM .big');await shot('steel');await tap('#gStyle');await tap('#mlChips [data-k=glass]');await tap('#styleM .big');await tap('#gBack');await tap('#mBack');
  /* ---- how to play ---- */
  await tap('#hHelp');await pg.waitForTimeout(200);await shot('help');await fits('help');await tap('#helpM [data-close]');
  /* ---- results ---- */
  await tap('#hStats');await pg.waitForTimeout(200);await shot('stats');await fits('results');
  const n0=await pg.evaluate(()=>__mc.RES.size);ok(n0>=7,'results recorded ('+n0+')');
  await tap('#csvBtn');const text=await pg.inputValue('#csvBox textarea');ok(text.split('\n').length===n0+1,'CSV has every result');
  await tap('#resetBtn');await tap('#resetBtn');ok(await pg.evaluate(()=>__mc.RES.size===0),'clear empties results');
  await tap('#impBtn');await pg.fill('#impText',text);await tap('#impGo');ok(await pg.evaluate(n=>__mc.RES.size===n,n0),'import brings them back');
  await tap('#impBtn');await pg.fill('#impText',text);await tap('#impGo');ok(await pg.evaluate(n=>__mc.RES.size===n,n0),'importing twice adds nothing');
  ok(await pg.evaluate(()=>__mc.best().has(17)),'map progress comes back with imported results');
  /* ---- the Android back button ---- */
  ok(await pg.evaluate(()=>window.__back()===true)&&await pg.isVisible('#home'),'back from results goes home');
  await pg.evaluate(()=>__mc.openCanyon(3,true));await tap('#gStyle');
  ok(await pg.evaluate(()=>window.__back()===true)&&await pg.isHidden('#styleM'),'back closes a sheet');
  ok(await pg.evaluate(()=>window.__back()===true)&&await pg.isVisible('#map'),'back leaves a canyon to the map');
  await pg.evaluate(()=>window.__back());ok(await pg.evaluate(()=>window.__back()===false),'back at home leaves the app');
  /* ---- deep links from the Android shortcuts ---- */
  await pg.evaluate(()=>{location.hash='workshop'});await pg.waitForTimeout(300);ok(await pg.evaluate(()=>__mc.G&&__mc.G.mode==='shop'),'#workshop opens the workshop');
  await pg.evaluate(()=>{location.hash='daily'});await pg.waitForTimeout(300);ok(await pg.evaluate(()=>__mc.G&&__mc.G.mode==='daily'),'#daily opens the daily');
  await pg.evaluate(()=>{location.hash='canyons'});await pg.waitForTimeout(300);ok(await pg.isVisible('#map'),'#canyons opens the map');

  ok(!errs.length,'no errors: '+errs.slice(0,4).join(' | '));
  console.log(`${tag}: ${checks-fails}/${checks} checks passed`);await b.close();process.exit(fails?1:0);
})();
