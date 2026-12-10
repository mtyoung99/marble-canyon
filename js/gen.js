/* The canyon maker: builds a new canyon from a seed (the Daily Canyon, and the village of frozen canyons).
   It works backwards: it draws a hidden path that works, lets marbles run it, puts the cup where they land,
   hangs bells along the way, then scatters rocks and cactus patches that stay clear of that path.
   So every canyon it makes has at least one way through, and that way is kept for hints. No DOM. */
const GEN=(()=>{
  const P=typeof PHYS!=='undefined'?PHYS:require('./phys.js');
  const W=P.W,H=P.H,R=P.R;
  function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
  function rng(seed){let s=typeof seed==='string'?hash(seed):seed>>>0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  const r2=P.r2;

  // the path of one marble from a chute through the drawing (no cup yet)
  function path(L,D,ci){const L1={...L,cups:[],bells:[],gates:[],chutes:L.chutes.map((c,i)=>({...c,n:i===ci?1:0}))};const r=P.sim(L1,D,{trace:1,maxT:12});return(Object.values(r.trace)[0])||[]}
  const near=(tr,x,y,d)=>{for(let i=0;i<tr.length;i+=2)if((tr[i]-x)**2+(tr[i+1]-y)**2<d*d)return true;return false};
  function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1e-9;let u=((px-ax)*dx+(py-ay)*dy)/l2;u=Math.max(0,Math.min(1,u));return Math.hypot(px-ax-u*dx,py-ay-u*dy)}
  const nearStroke=(D,x,y,d)=>D.s.some(s=>{for(let i=2;i<s.length;i+=2)if(segDist(x,y,s[i-2],s[i-1],s[i],s[i+1])<d)return true;return false});
  const inBoard=(x,y,m=3)=>x>m&&x<W-m&&y>m&&y<H-m;

  // a ramp that catches the marble at a point of its path and sends it on downhill
  function ramp(R1,tr,i,D,dirBias){
    const x=tr[i],y=tr[i+1];
    let dir=R1()<.5?-1:1;if(dirBias)dir=dirBias;if(x<28)dir=1;if(x>72)dir=-1;
    const ang=(.18+R1()*.42)*dir,l=16+R1()*22,ux=Math.cos(ang)*dir*Math.sign(Math.cos(ang)),uy=Math.abs(Math.sin(ang));
    const back=l*(.2+R1()*.2),cx=x,cy=y+R+P.TH+.2;
    const ax=cx-ux*back,ay=cy-uy*back,bx=cx+ux*(l-back),by=cy+uy*(l-back);
    if(!inBoard(ax,ay,4)||!inBoard(bx,by,4))return null;
    if(R1()<.35){// a gentle curve: bend the middle down a little, then lift the end so it throws
      const mx=(ax+bx)/2,my=(ay+by)/2+2+R1()*3;return P.smooth([r2(ax),r2(ay),r2(mx),r2(my),r2(bx),r2(by)])}
    return[r2(ax),r2(ay),r2(bx),r2(by)];
  }

  // cfg: {chutes:1|2, strokes:[a,b], bells:[a,b], rocks:[a,b], nd:0|1, bump:0|1, colors:bool, n:3}
  function make(seed,cfg={}){
    const R1=rng(seed);
    for(let tries=0;tries<(cfg.tries||200);tries++){
      const out=attempt(R1,cfg);if(out)return out;
    }
    return null;
  }
  const pick=(R1,[a,b])=>a+Math.floor(R1()*(b-a+1));
  const FAIL={};const fail=k=>{FAIL[k]=(FAIL[k]||0)+1;return null};
  function attempt(R1,cfg){
    const nCh=cfg.chutes||1,n=cfg.n||3;
    const L={chutes:[],cups:[],bells:[],rocks:[],nd:[]},D={s:[],b:[]};if(cfg.colors)L.colors=true;
    const xs=nCh===1?[14+R1()*72]:R1()<.5?[10+R1()*25,65+R1()*25]:[65+R1()*25,10+R1()*25];
    const traces=[];
    for(let ci=0;ci<nCh;ci++){
      const x=xs[ci],vx=(x<50?1:-1)*(12+R1()*22)*(R1()<.2?-1:1);
      L.chutes.push({x:r2(x),y:r2(7+R1()*6),vx:r2(vx),vy:0,c:cfg.colors?ci:0,n,d:ci*1.2});
      const K=pick(R1,cfg.strokes||[1,2]);let tr=path(L,D,ci),lastY=0;
      for(let k=0;k<K;k++){
        // pick a point on the path a bit lower than the last ramp
        const lo=k===0?22:0,cand=[];
        for(let i=0;i<tr.length;i+=2){const y=tr[i+1];if(y>Math.max(lo,lastY+12)&&y<H-55&&inBoard(tr[i],y,8))cand.push(i)}
        if(!cand.length)return fail('nocand');
        const i=cand[Math.floor(R1()*Math.min(cand.length,40))];
        const s=ramp(R1,tr,i,D);if(!s)return fail('ramp');
        if(s.some((v,j)=>j%2===0&&!P.canDraw(L,v,s[j+1])))return fail('rampnd');
        D.s.push(s);lastY=Math.max(...s.filter((_,j)=>j%2));const t2=path(L,D,ci);
        // the marble must ride along the ramp, not just clip it
        if(!t2.length||!nearStroke({s:[s]},t2[Math.min(t2.length-2,i+40)],t2[Math.min(t2.length-1,i+41)],R+3)&&!near(t2,s[s.length-2],s[s.length-1],R+3))return fail('noride');
        tr=t2;
      }
      if(cfg.bump&&ci===0&&R1()<.8){
        // swap in a bumper somewhere along the path
        const cand=[];for(let i=0;i<tr.length;i+=2)if(tr[i+1]>40&&tr[i+1]<H-50&&inBoard(tr[i],tr[i+1],12)&&!nearStroke(D,tr[i],tr[i+1],12))cand.push(i);
        if(cand.length){const i=cand[Math.floor(R1()*cand.length)],x=tr[i],lean=(x<50?1:-1)*(.15+R1()*.75)*(R1()<.2?-1:1);D.b.push([r2(x),r2(tr[i+1]+P.BR+R-1),Math.round((P.UP+lean)*1000)/1000]);tr=path(L,D,ci)}
      }
      // the cup goes where the marble falls steeply through the lower canyon
      const cs=[];for(let i=2;i<tr.length;i+=2){const x=tr[i],y=tr[i+1],dx=x-tr[i-2],dy=y-tr[i-1];
        if(y>H-48&&y<H-14&&x>10&&x<W-10&&dy>0&&Math.abs(dx/dy)<.55&&!nearStroke(D,x,y,12)&&!L.cups.some(c=>Math.abs(c.x-x)<20))cs.push(i)}
      if(!cs.length)return fail('nocup');
      const ci2=cs[Math.floor(R1()*cs.length)];
      L.cups.push({x:r2(tr[ci2]),y:r2(tr[ci2+1]),w:12,c:cfg.colors?ci:-1,need:n});
      traces.push(tr);
    }
    // all chutes together must work, many times over with small wobbles (a finger is never exact)
    let res=P.sim(L,D,{trace:1});if(!res.won)return fail('combined');
    const all=Object.values(res.trace);
    for(let k=0;k<6;k++){const J={s:D.s.map(s=>s.map(v=>r2(v+(R1()-.5)*.8))),b:D.b.map(b=>[r2(b[0]+(R1()-.5)*.6),r2(b[1]+(R1()-.5)*.6),b[2]+(R1()-.5)*.03])};if(!P.sim(L,J).won)return fail('jitter1')}
    // nothing drawn must not work
    if(P.sim(L,{s:[],b:[]}).won)return fail('empty1');
    // bells along the way
    const nb=pick(R1,cfg.bells||[1,2]);
    for(let k=0;k<nb;k++){const tr=all[Math.floor(R1()*all.length)];
      for(let tt=0;tt<20;tt++){const i=2*Math.floor(R1()*tr.length/2),x=tr[i],y=tr[i+1];
        if(y<22||y>H-28||!inBoard(x,y,6)||L.bells.some(b=>Math.hypot(b.x-x,b.y-y)<14)||L.cups.some(c=>Math.hypot(c.x-x,c.y-y)<16)||nearStroke(D,x,y,4))continue;
        L.bells.push({x:r2(x),y:r2(y)});break}}
    // rocks that stay clear of every marble and of the hidden drawing
    const clear=(x,y,d)=>!all.some(tr=>near(tr,x,y,d))&&!nearStroke(D,x,y,d)&&!L.cups.some(c=>Math.hypot(c.x-x,c.y-y-4)<d+10)&&!L.chutes.some(c=>Math.hypot(c.x-x,c.y-y)<d+8)&&!L.bells.some(b=>Math.hypot(b.x-x,b.y-y)<d+4);
    if(cfg.gate){
      // a wooden lid over the first pot; a bell earlier on its marbles' way opens it
      const c=L.cups[0],tr=traces[0];let ic=-1;for(let i=0;i<tr.length;i+=2)if(Math.abs(tr[i]-c.x)<c.w/2&&tr[i+1]>c.y-1){ic=i;break}
      if(ic<0)return fail('gate');
      const cand=[];for(let i=0;i<ic-60;i+=2){const x=tr[i],y=tr[i+1];if(y>20&&y<c.y-25&&inBoard(x,y,6)&&!nearStroke(D,x,y,4)&&!L.bells.some(b=>Math.hypot(b.x-x,b.y-y)<12))cand.push(i)}
      if(!cand.length)return fail('gate');
      const i=cand[Math.floor(R1()*cand.length)];L.bells.push({x:r2(tr[i]),y:r2(tr[i+1]),g:0});
      L.gates=[[r2(c.x-c.w/2-3.5),r2(c.y-3.4),r2(c.x+c.w/2+3.5),r2(c.y-3.4)]];
      if(!P.sim(L,D).won)return fail('gate2');
    }
    // with nothing drawn, where would the marbles go? rocks and cactus like to sit in those easy ways
    const easy=[];for(const c of L.chutes){const t=path({...L,rocks:[]},{s:[],b:[]},L.chutes.indexOf(c));easy.push(t)}
    for(const cup of L.cups)for(const c of L.chutes){const t=[];for(let f=0;f<=1;f+=.05)t.push(c.x+(cup.x-c.x)*f,c.y+(cup.y-c.y)*f);easy.push(t)}
    const easyNear=(x,y,d)=>easy.some(tr=>near(tr,x,y,d));
    const nr=pick(R1,cfg.rocks||[1,2]);
    // a rock is fine if no part of its outline comes near a marble, the hidden drawing, a pot, a chute or a bell
    const polyOK=p=>{for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length,ax=p[i],ay=p[i+1],bx=p[j],by=p[j+1],l=Math.hypot(bx-ax,by-ay);
      for(let f=0;f<=l;f+=1.5){const x=ax+(bx-ax)*f/l,y=ay+(by-ay)*f/l;if(!clear(x,y,R+1.6))return false}}return true};
    for(let k=0,tt=0;k<nr&&tt<200;tt++){
      let p;
      if(R1()<.4){
        // a ledge growing out of the canyon wall
        const side=R1()<.5?0:W,len=12+R1()*24,th=4+R1()*3,y=30+R1()*(H-70),tilt=(R1()-.5)*8,dir=side?-1:1,tip=side+dir*len;
        if(tt<130&&!easyNear(tip,y,8))continue;
        p=[side-dir*2,y,tip,y+tilt,tip-dir*1.5,y+tilt+th,side-dir*2,y+th+2].map(r2);
      }else{
        const rad=5+R1()*8,x=8+R1()*84,y=26+R1()*(H-60);if(!clear(x,y,rad+R+1.5))continue;
        if(tt<130&&!easyNear(x,y,rad+3))continue;
        const v=5+Math.floor(R1()*3);p=[];for(let j=0;j<v;j++){const a=j/v*Math.PI*2+R1()*.5,rr=rad*(.7+R1()*.3);p.push(r2(x+Math.cos(a)*rr),r2(y+Math.sin(a)*rr*.8))}
      }
      if(!polyOK(p))continue;
      L.rocks.push(p);k++;
    }
    if(cfg.spin){
      // a windmill that turns where the easy way would go
      for(let tt=0;tt<120;tt++){const l=9+R1()*5,x=12+l+R1()*(W-24-2*l),y=30+R1()*(H-75);
        if(!clear(x,y,l+R+2)||L.rocks.some(p=>{for(let i=0;i<p.length;i+=2)if(Math.hypot(p[i]-x,p[i+1]-y)<l+3)return true;return false}))continue;
        if(tt<90&&!easyNear(x,y,l+2))continue;
        L.spin=[{x:r2(x),y:r2(y),l:r2(l),w:r2((R1()<.5?-1:1)*(1+R1()*.9)),n:R1()<.5?2:3}];break}
    }
    if(cfg.nd){
      // a cactus patch where you can't draw, sitting on part of the path the marbles fall through
      for(let tt=0;tt<80;tt++){const w=14+R1()*20,h=12+R1()*16,x=4+R1()*(W-8-w),y=24+R1()*(H-70);
        if(tt<50&&!easyNear(x+w/2,y+h/2,Math.max(w,h)/2))continue;
        if(nearStroke(D,x+w/2,y+h/2,Math.max(w,h)/2+4)||D.s.some(s=>s.some((v,j)=>j%2===0&&v>x-3&&v<x+w+3&&s[j+1]>y-3&&s[j+1]<y+h+3))||D.b.some(b=>b[0]>x-5&&b[0]<x+w+5&&b[1]>y-5&&b[1]<y+h+5))continue;
        if(L.cups.some(c=>c.x>x-10&&c.x<x+w+10&&c.y>y-12&&c.y<y+h+6)||L.chutes.some(c=>c.x>x-6&&c.x<x+w+6&&c.y>y-6))continue;
        L.nd.push({x:r2(x),y:r2(y),w:r2(w),h:r2(h)});break}
    }
    res=P.sim(L,D);if(!res.won)return fail('final');
    if(P.sim(L,{s:[],b:[]}).won)return fail('empty2');
    for(let k=0;k<6;k++){const J={s:D.s.map(s=>s.map(v=>r2(v+(R1()-.5)*.8))),b:D.b.map(b=>[r2(b[0]+(R1()-.5)*.6),r2(b[1]+(R1()-.5)*.6),b[2]+(R1()-.5)*.03])};if(!P.sim(L,J).won)return fail('jitter2')}
    const full=P.ink(D);const T=trim(L,D,cfg.trim||160);const sol=P.ink(T);
    L.par=parFor(sol);L.ink=Math.max(L.par+40,Math.ceil((full+8)*1.8/5)*5);L.bump=D.b.length;
    L.sol=P.pinAll(T);L.pins=2*T.s.length+2;
    return L;
  }
  // the green ink mark: a little above the shortest drawing found that still works with a real finger
  const parFor=ink=>Math.max(15,Math.ceil((ink*1.15+3)/5)*5);
  // shorten the hidden drawing as far as it still works (with small wobbles), so the ink mark is a real challenge
  function trim(L,D,iters=300,seed=7,amp=1){
    const R1=rng(seed);let best={s:D.s.map(s=>s.slice()),b:D.b.map(b=>b.slice())},bi=P.ink(best);
    // a real finger is not exact: the shorter drawing must still work moved a little, turned a little and wobbly
    const shake=X=>({s:X.s.map(s=>{let cx=0,cy=0;for(let i=0;i<s.length;i+=2){cx+=s[i];cy+=s[i+1]}cx/=s.length/2;cy/=s.length/2;
        const dx=(R1()-.5)*2.4*amp,dy=(R1()-.5)*2.4*amp,a=(R1()-.5)*.14*amp,c=Math.cos(a),sn=Math.sin(a),o=[];
        for(let i=0;i<s.length;i+=2){const x=s[i]-cx,y=s[i+1]-cy;o.push(r2(cx+x*c-y*sn+dx+(R1()-.5)*1.2),r2(cy+x*sn+y*c+dy+(R1()-.5)*1.2))}return o}),
      b:X.b.map(b=>[r2(b[0]+(R1()-.5)*1.2),r2(b[1]+(R1()-.5)*1.2),b[2]+(R1()-.5)*.06])});
    // it must also still ring every bell the longer drawing rang
    const need=P.sim(L,D).rung;
    const works=X=>{const r=P.sim(L,X);if(!r.won||r.rung<need)return false;for(let k=0;k<10;k++)if(!P.sim(L,shake(X)).won)return false;return true};
    for(let it=0;it<iters;it++){
      if(!best.s.length)break;
      const N={s:best.s.map(s=>s.slice()),b:best.b.map(b=>b.slice())},si=Math.floor(R1()*N.s.length),s=N.s[si],n=s.length/2;
      const r=R1(),f=.05+R1()*.25;
      if(r<.12&&N.s.length>1){N.s.splice(si,1)}
      else if(n>2&&r<.3){// drop a point at an end
        if(R1()<.5)s.splice(0,2);else s.splice(s.length-2,2)}
      else{// pull one end in along the line
        const fromStart=R1()<.5,i=fromStart?0:s.length-2,j=fromStart?2:s.length-4;
        s[i]=r2(s[i]+(s[j]-s[i])*f);s[i+1]=r2(s[i+1]+(s[j+1]-s[i+1])*f);if(P.len(s)<8)continue}
      if(N.s.some(q=>P.len(q)<8))continue;
      const ni=P.ink(N);if(ni>=bi-.2)continue;
      if(works(N)){best=N;bi=ni}
    }
    return best;
  }
  // the Daily Canyon: the same for everyone on a date, a little harder towards the weekend
  const DAILY=[{strokes:[1,2],bells:[1,2],rocks:[2,3],nd:1,bump:1},{strokes:[1,2],bells:[1,2],rocks:[1,2]},{strokes:[1,2],bells:[1,3],rocks:[1,3],nd:1},
    {strokes:[1,2],bells:[1,2],rocks:[1,2],bump:1},{chutes:2,colors:true,strokes:[1,2],bells:[1,2],rocks:[1,2]},{strokes:[2,3],bells:[2,3],rocks:[2,3],nd:1},
    {chutes:2,colors:true,strokes:[1,2],bells:[1,3],rocks:[1,3],nd:1}];
  function daily(d){
    const[y,m,dd]=d.split('-').map(Number),wd=new Date(y,m-1,dd).getDay();
    return make('daily-'+d,DAILY[wd])||make('daily-'+d+'-b',{strokes:[1,2],bells:[1,2],rocks:[1,2]});
  }
  return{make,daily,trim,parFor,rng,hash,FAIL};
})();
if(typeof module!=='undefined')module.exports=GEN;
