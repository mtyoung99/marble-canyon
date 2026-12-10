/* Marble Canyon sounds, made with Web Audio (no sound files): wooden knocks, glass clicks, the rolling rumble,
   bells, clay-pot plinks, a splash in the river and slow desert guitar. All written for this game.
   Needs a global SO = {sfx, music, roll, vol, mute}. */
const SND=(()=>{
  let ac=null,master,fx,mus,rollG,rollF,noiseBuf,timer=null,nextT=0,bar=0;
  const m2f=m=>440*Math.pow(2,(m-69)/12);
  const on=()=>ac&&!SO.mute;
  const fxOn=()=>on()&&SO.sfx!==false;
  // D minor pentatonic: any notes sound fine together
  const SCALE=[50,53,55,57,60,62,65,67,69,72,74,77,79,81,84,86,89,91,93,96];
  function init(){
    if(ac){if(ac.state==='suspended'&&!document.hidden)ac.resume().catch(()=>{});return}
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    try{ac=new AC()}catch(e){return}
    master=ac.createGain();master.gain.value=vol();
    const lim=ac.createDynamicsCompressor();lim.threshold.value=-14;lim.ratio.value=8;lim.attack.value=.004;lim.release.value=.25;
    master.connect(lim);lim.connect(ac.destination);
    const verb=ac.createConvolver();verb.buffer=room(2.2);const wet=ac.createGain();wet.gain.value=.26;verb.connect(wet);wet.connect(master);
    fx=ac.createGain();fx.gain.value=.8;fx.connect(master);fx.connect(verb);
    mus=ac.createGain();mus.gain.value=0;const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3000;mus.connect(lp);lp.connect(master);lp.connect(verb);
    noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseBuf.getChannelData(0);let b=0;
    for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=(b+.04*w)/1.04;d[i]=b*2.5+w*.15}
    // the rolling rumble: noise through a moving band filter, loud only while marbles roll on track
    const src=ac.createBufferSource();src.buffer=noiseBuf;src.loop=true;rollF=ac.createBiquadFilter();rollF.type='bandpass';rollF.frequency.value=300;rollF.Q.value=.9;
    rollG=ac.createGain();rollG.gain.value=0;src.connect(rollF);rollF.connect(rollG);rollG.connect(master);src.start();
    apply();
  }
  function room(sec){const n=ac.sampleRate*sec,buf=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=buf.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.4)}return buf}
  const vol=()=>SO.mute?0:.15+.85*(SO.vol==null?.6:SO.vol);
  function tone(f,t,dur,type,v,dest,att=.006,rel){
    const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+(rel||dur));
    o.connect(g);g.connect(dest||fx);o.start(t);o.stop(t+(rel||dur)+.05);return o;
  }
  const bell=(f,t,v=.12,dest)=>{tone(f,t,1.8,'sine',v,dest);tone(f*2.76,t,.6,'sine',v*.22,dest);tone(f*5.4,t,.2,'sine',v*.07,dest);tone(f*1.002,t,1.8,'sine',v*.4,dest)};
  const pluck=(f,t,v,dest)=>{tone(f,t,1.1,'triangle',v,dest,.003);tone(f*2,t,.45,'sine',v*.3,dest,.002);tone(f*3,t,.18,'sine',v*.12,dest,.002)};
  function noise(t,f,q,v,len,type='bandpass',dest){const n=ac.createBufferSource(),bq=ac.createBiquadFilter(),g=ac.createGain();n.buffer=noiseBuf;bq.type=type;bq.frequency.value=f;bq.Q.value=q;
    g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);n.connect(bq);bq.connect(g);g.connect(dest||fx);n.start(t,Math.random());n.stop(t+len+.02);return bq}
  function knock(t,f,v){noise(t,f*3,2.2,v*2,.08);tone(f,t,.16,'sine',v,fx,.002)}
  const now=()=>ac.currentTime;

  /* ---------- slow desert guitar ---------- */
  const CH=[[50,57,62,65],[48,55,60,64],[46,53,58,62],[48,55,60,64]]; // Dm  C  Bb  C
  let mel=8;
  function sched(){
    if(!ac)return;
    while(nextT<now()+1.2){
      const t=nextT,ch=CH[bar%4],beat=.9; // about 66 beats a minute
      // a strummed chord, low to high
      ch.forEach((m,i)=>pluck(m2f(m),t+i*.035,.035,mus));
      tone(m2f(ch[0]-12),t,beat*3.5,'sine',.045,mus,.05,beat*3.8);
      const R=Math.random;
      for(let k=1;k<4;k++){if(R()<.32)ch.slice(1).forEach((m,i)=>pluck(m2f(m),t+k*beat+i*.03,.02,mus))}
      for(let k=0;k<8;k++){if(R()<(k===0?.55:k%2?.18:.32)){mel=Math.max(4,Math.min(SCALE.length-6,mel+[-2,-1,-1,0,1,1,2][Math.floor(R()*7)]));
        pluck(m2f(SCALE[mel]),t+k*beat/2,.05,mus)}}
      nextT+=beat*4;bar++;
    }
  }
  function music(){
    if(!ac)return;
    const want=on()&&SO.music!==false;
    mus.gain.setTargetAtTime(want?.85:0,now(),.6);
    if(want&&!timer){nextT=Math.max(nextT,now()+.1);timer=setInterval(sched,400);sched()}
    if(!want&&timer){clearInterval(timer);timer=null}
  }
  function apply(){if(!ac)return;master.gain.setTargetAtTime(vol(),now(),.05);music();if(SO.roll===false||!on())rollG.gain.setTargetAtTime(0,now(),.05)}
  document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend().catch(()=>{});else ac.resume().catch(()=>{})});

  let lastHit=0,lastClack=0,lastBump=0,hits=0;
  const SURF={track:240,rock:140,cup:520,gate:190,spin:210,wall:120};
  return{
    init,apply,SCALE,
    tap(){if(!fxOn())return;tone(1100,now(),.05,'sine',.03)},
    // how loud the rolling is: amount 0..1, speed 0..1
    roll(a,sp){if(!ac)return;const want=on()&&SO.roll!==false?Math.min(.5,a*.5):0;rollG.gain.setTargetAtTime(want,now(),.06);rollF.frequency.setTargetAtTime(180+sp*900,now(),.08)},
    drop(){if(!fxOn())return;knock(now(),330,.05)},
    hit(v,surf){if(!fxOn())return;const t=now();if(t-lastHit<.025)return;lastHit=t;const k=Math.min(1,v/160);knock(t,(SURF[surf]||220)*(.9+Math.random()*.2),.03+k*.1)},
    clack(v){if(!fxOn())return;const t=now();if(t-lastClack<.03)return;lastClack=t;const k=Math.min(1,v/150);tone(2600+Math.random()*500,t,.05,'sine',.03+k*.06,fx,.001);noise(t,5000,3,.05*k,.04)},
    bump(){if(!fxOn())return;const t=now();if(t-lastBump<.05)return;lastBump=t;const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(240,t);o.frequency.exponentialRampToValueAtTime(620,t+.12);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(g);g.connect(fx);o.start(t);o.stop(t+.25);knock(t,300,.05)},
    // a bell: by its number in the canyon, or by height in the workshop (higher = higher note)
    bell(n){if(!fxOn())return;const t=now();const m=SCALE[Math.max(0,Math.min(SCALE.length-1,n))]+12;bell(m2f(m),t,.11)},
    cup(n,need,ok){if(!fxOn())return;const t=now();if(!ok){tone(m2f(57),t,.35,'triangle',.06);tone(m2f(56),t+.08,.4,'triangle',.05);return}
      const m=SCALE[Math.min(SCALE.length-1,5+n)]+12;pluck(m2f(m),t,.09,fx);noise(t,900,1.5,.06,.12);
      if(n===need){[0,2,4].forEach((k,i)=>bell(m2f(SCALE[5+n+k]+12),t+.08+i*.07,.05))}},
    splash(){if(!fxOn())return;const t=now();const f=noise(t,1800,.7,.09,.45,'bandpass');f.frequency.setValueAtTime(2400,t);f.frequency.exponentialRampToValueAtTime(400,t+.4)},
    fade(){if(!fxOn())return;noise(now(),700,1,.04,.25)},
    gate(){if(!fxOn())return;const t=now();knock(t,160,.09);const f=noise(t+.05,600,2,.06,.35);f.frequency.setValueAtTime(500,t+.05);f.frequency.linearRampToValueAtTime(900,t+.35)},
    scratch(){if(!fxOn())return;noise(now(),3500,1.2,.025,.06)},
    erase(){if(!fxOn())return;noise(now(),1500,.8,.04,.15)},
    place(){if(!fxOn())return;knock(now(),420,.07)},
    // a nail going in (two quick taps of a hammer) and coming out
    nail(){if(!fxOn())return;const t=now();knock(t,900,.06);knock(t+.09,1150,.08);tone(2400,t+.09,.12,'triangle',.025,fx,.001)},
    // a rubber band twangs: shorter bands sound higher, harder hits louder
    band(v,l){if(!fxOn())return;const t=now();if(t-lastHit<.03)return;lastHit=t;const k=Math.min(1,v/180),f=90+2600/Math.max(6,l);
      const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(f*1.5,t);o.frequency.exponentialRampToValueAtTime(f,t+.06);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05+k*.1,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+.35);o.connect(g);g.connect(fx);o.start(t);o.stop(t+.4)},
    unnail(){if(!fxOn())return;const t=now();tone(1500,t,.08,'sine',.03);tone(900,t+.05,.1,'sine',.025)},
    hint(){if(!fxOn())return;const t=now();[86,89,93].forEach((m,i)=>tone(m2f(m),t+i*.06,.4,'sine',.035))},
    undo(){if(!fxOn())return;knock(now(),200,.06)},
    // the canyon is done: a run of marimba notes and bells
    win(){if(!fxOn())return;const t=now();[62,65,69,72,74,77,81].forEach((m,i)=>{pluck(m2f(m),t+i*.09,.08,fx);if(i%2===0)bell(m2f(m+12),t+i*.09+.02,.04)});pluck(m2f(50),t,.09,fx)},
    award(i){if(!fxOn())return;bell(m2f([74,79,84][i%3]+12),now(),.08)},
    test(){if(!on())return;const t=now();bell(m2f(74),t,.1);bell(m2f(81),t+.15,.08)},
    get ctx(){return ac}
  };
})();
