/* Marble Canyon physics: marbles, drawn track, bumpers, rocks, cups, bells, gates and windmills.
   Fixed time step, no randomness, so the same drawing always gives the same run. No DOM. */
const PHYS=(()=>{
  const W=100,H=150;          // the board, in canyon units (portrait)
  const R=2.4;                // marble radius
  const TH=0.8;               // half the thickness of a drawn track
  const BR=3.4;               // bumper radius
  const KICK=180;             // how fast a bumper throws a marble, always the way its arrow points
  const UP=-Math.PI/2;
  const BELL=3.6;             // how close a marble must pass to ring a bell
  const G=200,DT=1/240,VMAX=300,IV=.8; // gravity, step, top speed, seconds between marbles from one chute
  const CUPD=9;               // cup depth
  const CELL=8,GX0=-24,GY0=-60,GW=Math.ceil((W+48)/CELL),GH=Math.ceil((H+90)/CELL);
  const MAXT=60;
  const DRAG=1-.3/240;          // a little air: long falls don't fly quite so far
  const ROLL=.035*200/240;      // rolling friction on track, per step (speed units)              // a run never lasts longer than this

  /* ---------- small geometry ---------- */
  const len=(s)=>{let L=0;for(let i=2;i<s.length;i+=2)L+=Math.hypot(s[i]-s[i-2],s[i+1]-s[i-1]);return L};
  const ink=D=>(D&&D.s?D.s.reduce((a,s)=>a+len(s),0):0);
  const r2=v=>Math.round(v*100)/100;
  // the cup walls: a rim that leans out a little, straight sides and a flat bottom
  function cupSegs(c){const w=(c.w||12)/2;return[[c.x-w-1.6,c.y,c.x-w,c.y+CUPD],[c.x-w,c.y+CUPD,c.x+w,c.y+CUPD],[c.x+w,c.y+CUPD,c.x+w+1.6,c.y]]}
  function canDraw(L,x,y){
    if(x<-2||x>W+2||y<-4||y>H+2)return false;
    for(const z of L.nd||[])if(x>=z.x&&x<=z.x+z.w&&y>=z.y&&y<=z.y+z.h)return false;
    return true;
  }
  // spinner arm ends at time t
  function arms(s,t){const out=[],n=s.n||2,a=(s.a0||0)+(s.w||0)*t;for(let k=0;k<n;k++){const q=a+k*2*Math.PI/n;out.push([s.x,s.y,s.x+Math.cos(q)*s.l,s.y+Math.sin(q)*s.l])}return out}

  /* ---------- building a run from a canyon (L) and the player's drawing (D) ---------- */
  // L: {chutes:[{x,y,vx,vy,c,n,d}], cups:[{x,y,w,c,need}], bells:[{x,y,g}], rocks:[[x,y,...]], walls:[[x,y,...]],
  //     gates:[[ax,ay,bx,by]], spin:[{x,y,l,w,n,a0}], pads:[{x,y}], nd:[{x,y,w,h}], open:false}
  // D: {s:[[x,y,x,y,...] strokes], b:[[x,y,angle] bumpers]}
  function build(L,D){
    const segs=[];
    const add=(ax,ay,bx,by,e,k,src)=>{const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;if(l2<1e-6)return;segs.push({ax,ay,bx,by,dx,dy,l2,e,k,src})};
    const poly=(p,e,k,closed,src)=>{for(let i=2;i<p.length;i+=2)add(p[i-2],p[i-1],p[i],p[i+1],e,k,src);if(closed&&p.length>4)add(p[p.length-2],p[p.length-1],p[0],p[1],e,k,src)};
    if(!L.open){add(0,-60,0,H+20,.4,'wall',-1);add(W,-60,W,H+20,.4,'wall',-1)}
    (L.rocks||[]).forEach((p,i)=>poly(p,.35,'rock',true,i));
    (L.walls||[]).forEach((p,i)=>poly(p,.3,'rock',false,i));
    (L.cups||[]).forEach((c,i)=>cupSegs(c).forEach(s=>add(s[0],s[1],s[2],s[3],.18,'cup',i)));
    ((D&&D.s)||[]).forEach((s,i)=>poly(s,.22,'track',false,i));
    // broad phase: each cell lists the walls near it
    const grid=new Array(GW*GH);const pad=R+TH+1;
    segs.forEach((s,i)=>{
      const x0=Math.max(0,Math.floor((Math.min(s.ax,s.bx)-pad-GX0)/CELL)),x1=Math.min(GW-1,Math.floor((Math.max(s.ax,s.bx)+pad-GX0)/CELL));
      const y0=Math.max(0,Math.floor((Math.min(s.ay,s.by)-pad-GY0)/CELL)),y1=Math.min(GH-1,Math.floor((Math.max(s.ay,s.by)+pad-GY0)/CELL));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const k=y*GW+x;(grid[k]||(grid[k]=[])).push(i)}
    });
    const bumps=[...(L.pads||[]).map(p=>({x:p.x,y:p.y,a:p.a==null?UP:p.a,r:BR,fixed:true,hit:0})),...((D&&D.b)||[]).map(b=>({x:b[0],y:b[1],a:b[2]==null?UP:b[2],r:BR,fixed:false,hit:0}))];
    return{L,segs,grid,bumps,
      gates:(L.gates||[]).map(g=>({g,open:false,at:0})),
      bells:(L.bells||[]).map(b=>({...b,rung:0,at:-9})),
      cups:(L.cups||[]).map(c=>({...c,w:c.w||12,c:c.c==null?-1:c.c,need:c.need||1,n:0,bad:0,balls:[]})),
      chutes:(L.chutes||[]).map(c=>({...c,c:c.c||0,n:c.n==null?3:c.n,d:c.d||0,out:0,next:c.d||0})),
      spin:(L.spin||[]).map(s=>({...s})),
      m:[],t:0,ev:[],won:false,wonAt:0,done:false,stamp:new Uint32Array(segs.length),sn:0,id:0};
  }

  /* ---------- one wall against one marble ---------- */
  function hitSeg(m,ax,ay,dx,dy,l2,e,svx,svy){
    let u=((m.x-ax)*dx+(m.y-ay)*dy)/l2;u=u<0?0:u>1?1:u;
    const qx=ax+u*dx,qy=ay+u*dy;let px=m.x-qx,py=m.y-qy;const d2=px*px+py*py,rr=R+TH;
    if(d2>=rr*rr)return-1;
    let d=Math.sqrt(d2),nx,ny;
    if(d<1e-6){const l=Math.sqrt(l2);nx=-dy/l;ny=dx/l;if(nx*m.vx+ny*m.vy>0){nx=-nx;ny=-ny}d=0}else{nx=px/d;ny=py/d}
    m.x+=nx*(rr-d);m.y+=ny*(rr-d);
    const rvx=m.vx-svx,rvy=m.vy-svy,vn=rvx*nx+rvy*ny;
    m.touch=1;if(ny<-.3)m.floor=1;
    if(vn<0){
      const tx=-ny,ty=nx;let vt=rvx*tx+rvy*ty;
      if(ny<-.2)vt-=(G*DT*ty)*2/7;                     // a rolling ball speeds up only 5/7 as fast as a sliding onevt=vt>ROLL?vt-ROLL:vt<-ROLL?vt+ROLL:0;  // a little rolling resistance
      const out=vn<-14?-e*vn:0;                         // small bounces die out so marbles roll
      m.vx=svx+out*nx+vt*tx;m.vy=svy+out*ny+vt*ty;
      return-vn;
    }
    return 0;
  }

  /* ---------- one step of the world ---------- */
  function step(w){
    const t=w.t+=DT,L=w.L,ev=w.ev;
    // marbles leave the chutes one at a time
    for(const c of w.chutes){
      if(c.out>=c.n||t<c.next)continue;
      if(L.endless&&w.m.length>=36){w.m=w.m.filter(m=>m.st===0||t-m.end<1);if(w.m.filter(m=>m.st===0).length>=30){c.next=t+.3;continue}}
      if(w.m.some(m=>m.st===0&&(m.x-c.x)**2+(m.y-c.y)**2<(2.2*R)**2)){c.next=t+.1;continue}
      w.m.push({id:w.id++,x:c.x,y:c.y,vx:c.vx||0,vy:c.vy||0,c:c.c,st:0,still:0,rot:0,touch:0,floor:0,bell:0,ch:w.chutes.indexOf(c),born:t,end:0});
      c.out++;c.next=t+IV;ev.push({k:'drop',i:w.chutes.indexOf(c)});
    }
    const live=w.m.filter(m=>m.st===0);
    for(const m of live){
      m.vy+=G*DT;m.vx*=DRAG;m.vy*=DRAG;
      const sp=Math.hypot(m.vx,m.vy);if(sp>VMAX){m.vx*=VMAX/sp;m.vy*=VMAX/sp}
      m.x+=m.vx*DT;m.y+=m.vy*DT;m.touch=0;m.floor=0;
      // walls, rocks, cups and track near the marble
      const gx=Math.floor((m.x-GX0)/CELL),gy=Math.floor((m.y-GY0)/CELL);
      if(gx>=0&&gy>=0&&gx<GW&&gy<GH){
        const cell=w.grid[gy*GW+gx];
        if(cell)for(const i of cell){const s=w.segs[i];const v=hitSeg(m,s.ax,s.ay,s.dx,s.dy,s.l2,s.e,0,0);if(v>18)ev.push({k:'hit',v,x:m.x,y:m.y,w:s.k})}
      }
      for(let gi=0;gi<w.gates.length;gi++){const g=w.gates[gi];if(g.open)continue;const a=g.g;const v=hitSeg(m,a[0],a[1],a[2]-a[0],a[3]-a[1],(a[2]-a[0])**2+(a[3]-a[1])**2,.3,0,0);if(v>18)ev.push({k:'hit',v,x:m.x,y:m.y,w:'gate'})}
      for(const s of w.spin){for(const a of arms(s,t)){const dx=a[2]-a[0],dy=a[3]-a[1];
        // the arm moves, so the marble is pushed by the arm's own speed where it touches
        let u=((m.x-a[0])*dx+(m.y-a[1])*dy)/(dx*dx+dy*dy);u=u<0?0:u>1?1:u;const qx=a[0]+u*dx-s.x,qy=a[1]+u*dy-s.y,ww=s.w||0;
        const v=hitSeg(m,a[0],a[1],dx,dy,dx*dx+dy*dy,.3,-ww*qy,ww*qx);if(v>18)ev.push({k:'hit',v,x:m.x,y:m.y,w:'spin'})}}
      // bumpers: a marble that touches one is thrown the way its arrow points, at the same speed every time
      for(let bi=0;bi<w.bumps.length;bi++){const b=w.bumps[bi];
        const dx=m.x-b.x,dy=m.y-b.y,rr=R+b.r;if(dx*dx+dy*dy>=rr*rr)continue;
        const cx=Math.cos(b.a),cy=Math.sin(b.a);m.x=b.x+cx*(rr+.2);m.y=b.y+cy*(rr+.2);m.vx=cx*KICK;m.vy=cy*KICK;
        b.hit=t;ev.push({k:'bump',i:bi,x:b.x,y:b.y});
      }
    }
    // marbles knock into each other
    for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
      const a=live[i],b=live[j],dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;if(d2>=4*R*R)continue;
      const d=Math.sqrt(d2)||1e-6,nx=dx/d,ny=dy/d,o=(2*R-d)/2;a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;
      const vr=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(vr<0){const j2=-(1.85)*vr/2;a.vx-=j2*nx;a.vy-=j2*ny;b.vx+=j2*nx;b.vy+=j2*ny;if(vr<-20)ev.push({k:'clack',v:-vr,x:(a.x+b.x)/2,y:(a.y+b.y)/2})}
    }
    // bells, cups, falling out, settling
    for(const m of live){
      m.rot+=m.vx*DT/R;
      for(let bi=0;bi<w.bells.length;bi++){const b=w.bells[bi],inside=(m.x-b.x)**2+(m.y-b.y)**2<BELL*BELL,bit=1<<bi;
        if(inside&&!(m.bell&bit)){m.bell|=bit;b.rung++;b.at=t;ev.push({k:'bell',i:bi,x:b.x,y:b.y,first:b.rung===1});
          if(b.g!=null&&b.g>=0&&w.gates[b.g]&&!w.gates[b.g].open){w.gates[b.g].open=true;w.gates[b.g].at=t;ev.push({k:'gate',i:b.g})}}
        else if(!inside)m.bell&=~bit}
      for(let ci=0;ci<w.cups.length;ci++){const c=w.cups[ci];
        if(Math.abs(m.x-c.x)<c.w/2-.4&&m.y>c.y+1.5&&m.y<c.y+CUPD+1){
          m.st=1;m.end=t;m.cup=ci;m.cx=m.x;m.cvx=m.vx;const ok=c.c<0||c.c===m.c;if(ok)c.n++;else c.bad++;c.balls.push(m.c);if(c.balls.length>12)c.balls.shift();
          ev.push({k:'cup',i:ci,ok,n:c.n,x:c.x,y:c.y});break}
      }
      if(m.st)continue;
      if(m.y>H+10||m.x<-12||m.x>W+12||m.y<-80){m.st=2;m.end=t;ev.push({k:'lost',x:m.x,y:m.y});continue}
      // a marble that hasn't really moved for a while (resting, or wedged in a pile) fades away
      if(t-(m.ct||0)>=.6){const d=Math.hypot(m.x-(m.cx0==null?m.x+9:m.cx0),m.y-(m.cy0==null?m.y:m.cy0));m.still=d<1.2?m.still+(t-(m.ct||t)):0;m.ct=t;m.cx0=m.x;m.cy0=m.y}
      if(m.still>1.1||(!L.endless&&t-m.born>45)){m.st=3;m.end=t;ev.push({k:'fade',x:m.x,y:m.y})}
    }
    if(!L.endless&&!w.won&&w.cups.length&&w.cups.every(c=>c.n>=c.need)){w.won=true;w.wonAt=t;w.rungAtWin=w.bells.filter(b=>b.rung).length;ev.push({k:'win'})}
    if(!L.endless&&!w.done&&(t>MAXT||(w.chutes.every(c=>c.out>=c.n)&&!w.m.some(m=>m.st===0)))){w.done=true;w.doneAt=t;for(const m of w.m)if(m.st===0){m.st=3;m.end=t}ev.push({k:'done'})}
  }

  /* run a whole canyon without drawing anything (tests, hints, the daily maker) */
  function sim(L,D,opt={}){
    const w=build(L,D),max=opt.maxT||MAXT,trace=opt.trace?[]:null;let k=0;
    while(!w.done&&w.t<max&&!(opt.stopOnWin&&w.won)){step(w);w.ev.length=0;
      if(trace&&(k++%6===0))for(const m of w.m)if(m.st===0)(trace[m.id]||(trace[m.id]=[])).push(m.x,m.y)}
    return{won:w.won,t:w.wonAt||w.t,rung:w.bells.filter(b=>b.rung).length,bells:w.bells.length,allRung:w.rungAtWin===w.bells.length,cups:w.cups.map(c=>c.n),bad:w.cups.reduce((a,c)=>a+c.bad,0),trace,w};
  }

  /* tidy a drawing from storage: numbers only, inside the board, rounded so it always replays the same */
  function clean(D,L){
    const out={s:[],b:[]};if(!D||typeof D!=='object')return out;
    for(const s of Array.isArray(D.s)?D.s.slice(0,40):[]){if(!Array.isArray(s))continue;const p=[];
      for(let i=0;i+1<s.length&&p.length<800;i+=2){const x=+s[i],y=+s[i+1];if(Number.isFinite(x)&&Number.isFinite(y))p.push(r2(Math.max(-2,Math.min(W+2,x))),r2(Math.max(-4,Math.min(H+2,y))))}
      if(p.length>=4)out.s.push(p)}
    for(const b of Array.isArray(D.b)?D.b.slice(0,12):[]){if(Array.isArray(b)&&Number.isFinite(+b[0])&&Number.isFinite(+b[1]))out.b.push([r2(+b[0]),r2(+b[1]),Number.isFinite(+b[2])?Math.round(+b[2]*1000)/1000:r2(UP)])}
    return out;
  }
  /* smooth and thin a freshly drawn stroke */
  function simplify(p,eps=.35){
    if(p.length<=4)return p.slice();
    const pts=[];for(let i=0;i<p.length;i+=2)pts.push([p[i],p[i+1]]);
    const keep=new Uint8Array(pts.length);keep[0]=keep[pts.length-1]=1;
    const st=[[0,pts.length-1]];
    while(st.length){const[a,b]=st.pop();let md=0,mi=-1;const[ax,ay]=pts[a],[bx,by]=pts[b],dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy)||1e-6;
      for(let i=a+1;i<b;i++){const d=Math.abs((pts[i][0]-ax)*dy-(pts[i][1]-ay)*dx)/l;if(d>md){md=d;mi=i}}
      if(md>eps){keep[mi]=1;st.push([a,mi],[mi,b])}}
    const o=[];pts.forEach((q,i)=>{if(keep[i])o.push(r2(q[0]),r2(q[1]))});return o;
  }
  // round off corners (one pass of corner cutting) so marbles roll smoothly over joins
  function smooth(p){
    if(p.length<6)return p.slice();const o=[p[0],p[1]];
    for(let i=2;i<p.length-2;i+=2){const x0=p[i-2],y0=p[i-1],x=p[i],y=p[i+1],x1=p[i+2],y1=p[i+3];
      o.push(r2(x0*.25+x*.75),r2(y0*.25+y*.75),r2(x*.75+x1*.25),r2(y*.75+y1*.25))}
    o.push(p[p.length-2],p[p.length-1]);return o;
  }

  return{W,H,R,TH,BR,KICK,UP,BELL,CUPD,DT,IV,MAXT,build,step,sim,arms,cupSegs,canDraw,ink,len,clean,simplify,smooth,r2};
})();
if(typeof module!=='undefined')module.exports=PHYS;
