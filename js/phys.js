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
  // ink: every drawn line and every rubber band, by length (bumpers and nails are free)
  const ink=D=>(D&&D.s?D.s.reduce((a,s)=>a+len(s),0):0)+(D&&D.k?D.k.reduce((a,k)=>a+Math.hypot(k[2]-k[0],k[3]-k[1]),0):0);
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

  /* ---------- loose lines: stiff pieces that fall, tumble and come to rest ---------- */
  const PIN=1.8,RHO=.12,BG=.6,PEG=1.1;
  const BK=1300,BMAX=9,BANDMIN=6,BANDMAX=45;   // rubber bands: springiness, how far one stretches, shortest and longest   // PEG: radius of a nail on its own   // how close a pin must be, weight per unit of line, line-on-rock grip
  function segD(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1e-9;let u=((px-ax)*dx+(py-ay)*dy)/l2;u=u<0?0:u>1?1:u;return Math.hypot(px-ax-u*dx,py-ay-u*dy)}
  function pinnedBy(s,pins){for(const p of pins){for(let i=2;i<s.length;i+=2)if(segD(p[0],p[1],s[i-2],s[i-1],s[i],s[i+1])<PIN)return true;if(s.length===2&&Math.hypot(p[0]-s[0],p[1]-s[1])<PIN)return true}return false}
  function makeBody(s,src){
    let M=0,cx=0,cy=0;const segs=[];
    for(let i=2;i<s.length;i+=2){const l=Math.hypot(s[i]-s[i-2],s[i+1]-s[i-1]);if(l<1e-6)continue;const m=l*RHO;M+=m;cx+=m*(s[i]+s[i-2])/2;cy+=m*(s[i+1]+s[i-1])/2;segs.push([s[i-2],s[i-1],s[i],s[i+1],m,l])}
    if(!segs.length)return null;cx/=M;cy/=M;
    let I=0;for(const[a,b,c,d,m,l]of segs){const mx=(a+c)/2-cx,my=(b+d)/2-cy;I+=m*l*l/12+m*(mx*mx+my*my)}
    const lp=[];for(let i=0;i<s.length;i+=2)lp.push(s[i]-cx,s[i+1]-cy);
    return{src,lp,wp:lp.slice(),x:cx,y:cy,a:0,vx:0,vy:0,w:0,iM:1/M,iI:1/Math.max(I,M*.5),M,still:0,sleep:false,gone:false,r:0,j:null};
  }
  // a line with one nail swings on it: keep that point of the line on the nail
  function joint(b){
    const j=b.j;if(!j)return;const c=Math.cos(b.a),sn=Math.sin(b.a),rx=j.lx*c-j.ly*sn,ry=j.lx*sn+j.ly*c;
    // velocity of the nailed point must be zero
    const vx=b.vx-b.w*ry,vy=b.vy+b.w*rx,iM=b.iM,iI=b.iI;
    const k11=iM+iI*ry*ry,k12=-iI*rx*ry,k22=iM+iI*rx*rx,det=k11*k22-k12*k12||1e-9;
    const px=-(k22*vx-k12*vy)/det,py=-(-k12*vx+k11*vy)/det;
    b.vx+=px*iM;b.vy+=py*iM;b.w+=(rx*py-ry*px)*iI;
    // and it stays exactly on the nail
    b.x=j.x-rx;b.y=j.y-ry;
  }
  function place(b){const c=Math.cos(b.a),s=Math.sin(b.a),lp=b.lp,wp=b.wp;let r=0;
    for(let i=0;i<lp.length;i+=2){wp[i]=b.x+lp[i]*c-lp[i+1]*s;wp[i+1]=b.y+lp[i]*s+lp[i+1]*c;r=Math.max(r,lp[i]*lp[i]+lp[i+1]*lp[i+1])}b.r=Math.sqrt(r)}
  // push two things apart at a contact: A and B are bodies, marbles (no turning) or null (fixed)
  function resolve(A,B,cx,cy,nx,ny,pen,e,mu,svx=0,svy=0){
    const iMa=A?A.iM:0,iMb=B?B.iM:0,iIa=A&&A.iI||0,iIb=B&&B.iI||0;
    const rax=A?cx-A.x:0,ray=A?cy-A.y:0,rbx=B?cx-B.x:0,rby=B?cy-B.y:0;
    const vax=A?A.vx-(A.w||0)*ray:0,vay=A?A.vy+(A.w||0)*rax:0,vbx=B?B.vx-(B.w||0)*rby:svx,vby=B?B.vy+(B.w||0)*rbx:svy;
    const tot=iMa+iMb;if(tot<=0)return 0;
    const cor=Math.max(0,pen-.03)*.7;if(A){A.x+=nx*cor*iMa/tot;A.y+=ny*cor*iMa/tot}if(B){B.x-=nx*cor*iMb/tot;B.y-=ny*cor*iMb/tot}
    const rvx=vax-vbx,rvy=vay-vby,vn=rvx*nx+rvy*ny;if(vn>=0)return 0;
    const ran=rax*ny-ray*nx,rbn=rbx*ny-rby*nx,k=iMa+iMb+ran*ran*iIa+rbn*rbn*iIb;
    const j=-(1+(vn<-14?e:0))*vn/k;
    const tx=-ny,ty=nx,vt=rvx*tx+rvy*ty,rat=rax*ty-ray*tx,rbt=rbx*ty-rby*tx,kt=iMa+iMb+rat*rat*iIa+rbt*rbt*iIb;
    let jt=-vt/kt;const lim=mu*j;jt=jt>lim?lim:jt<-lim?-lim:jt;
    const px=j*nx+jt*tx,py=j*ny+jt*ty;
    if(A){A.vx+=px*iMa;A.vy+=py*iMa;if(A.iI)A.w+=(rax*py-ray*px)*iIa}
    if(B){B.vx-=px*iMb;B.vy-=py*iMb;if(B.iI)B.w-=(rbx*py-rby*px)*iIb}
    return-vn;
  }
  function wake(b){if(b&&b.sleep){b.sleep=false;b.still=0}}
  // one step for the loose lines: fall, then rest on rocks, pinned lines, pots, gates and each other
  function stepBodies(w,t){
    const bs=w.bodies;if(!bs.length)return;
    for(const b of bs){if(b.gone||b.sleep)continue;b.vy+=G*DT;b.vx*=.9995;b.vy*=.9995;b.w*=.998;if(b.j){b.w*=.997;joint(b)}b.x+=b.vx*DT;b.y+=b.vy*DT;b.a+=b.w*DT;if(b.j)joint(b);place(b);
      if(b.y>H+40||b.x<-60||b.x>W+60){b.gone=true;w.ev.push({k:'drop-line',x:b.x})}}
    const rr=TH*2;
    for(let it=0;it<2;it++){
      for(const b of bs){if(b.gone||b.sleep)continue;const p=b.wp;
        // its corners against fixed walls
        for(let i=0;i<p.length;i+=2){const px=p[i],py=p[i+1];const gx=Math.floor((px-GX0)/CELL),gy=Math.floor((py-GY0)/CELL);if(gx<0||gy<0||gx>=GW||gy>=GH)continue;const cell=w.grid[gy*GW+gx];if(!cell)continue;
          for(const si of cell){const sg=w.segs[si];let u=((px-sg.ax)*sg.dx+(py-sg.ay)*sg.dy)/sg.l2;u=u<0?0:u>1?1:u;const qx=sg.ax+u*sg.dx,qy=sg.ay+u*sg.dy,dx=px-qx,dy=py-qy,d2=dx*dx+dy*dy;
            if(d2>=rr*rr)continue;const d=Math.sqrt(d2)||1e-6;const v=resolve(b,null,px,py,dx/d,dy/d,rr-d,.1,BG);if(v>25)w.ev.push({k:'clunk',v,x:px,y:py})}}
        // corners of rocks and pinned lines poking into its sides
        const c=w.corners;for(let k=0;k<c.length;k+=2){const qx=c[k],qy=c[k+1];if(Math.abs(qx-b.x)>b.r+rr||Math.abs(qy-b.y)>b.r+rr)continue;
          for(let i=2;i<p.length;i+=2){const ax=p[i-2],ay=p[i-1],dx=p[i]-ax,dy=p[i+1]-ay,l2=dx*dx+dy*dy||1e-9;let u=((qx-ax)*dx+(qy-ay)*dy)/l2;if(u<=0||u>=1)continue;
            const sx=ax+u*dx,sy=ay+u*dy,ex=sx-qx,ey=sy-qy,d2=ex*ex+ey*ey;if(d2>=rr*rr)continue;const d=Math.sqrt(d2)||1e-6;resolve(b,null,sx,sy,ex/d,ey/d,rr-d,.1,BG)}}
        // closed gates and windmill arms
        const mov=[];for(const g of w.gates)if(!g.open)mov.push([g.g[0],g.g[1],g.g[2],g.g[3],null]);for(const k of w.bands)mov.push([k.ax,k.ay,k.bx,k.by,null]);for(const sp of w.spin)for(const a of arms(sp,t))mov.push([a[0],a[1],a[2],a[3],sp]);
        for(const[ax,ay,bx,by,sp]of mov){const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;for(let i=0;i<p.length;i+=2){const px=p[i],py=p[i+1];let u=((px-ax)*dx+(py-ay)*dy)/l2;u=u<0?0:u>1?1:u;const qx=ax+u*dx,qy=ay+u*dy,ex=px-qx,ey=py-qy,d2=ex*ex+ey*ey;
          if(d2>=rr*rr)continue;const d=Math.sqrt(d2)||1e-6;const ww=sp?sp.w||0:0;resolve(b,null,px,py,ex/d,ey/d,rr-d,.2,BG,sp?-ww*(qy-sp.y):0,sp?ww*(qx-sp.x):0)}}
      }
      // loose lines against each other
      for(let i=0;i<bs.length;i++)for(let j=0;j<bs.length;j++){if(i===j)continue;const A=bs[i],B=bs[j];if(A.gone||B.gone||(A.sleep&&B.sleep))continue;
        if(Math.abs(A.x-B.x)>A.r+B.r+rr||Math.abs(A.y-B.y)>A.r+B.r+rr)continue;const p=A.wp,q=B.wp;
        for(let k=0;k<p.length;k+=2){const px=p[k],py=p[k+1];for(let m=2;m<q.length;m+=2){const ax=q[m-2],ay=q[m-1],dx=q[m]-ax,dy=q[m+1]-ay,l2=dx*dx+dy*dy||1e-9;let u=((px-ax)*dx+(py-ay)*dy)/l2;u=u<0?0:u>1?1:u;
          const sx=ax+u*dx,sy=ay+u*dy,ex=px-sx,ey=py-sy,d2=ex*ex+ey*ey;if(d2>=rr*rr)continue;const d=Math.sqrt(d2)||1e-6;wake(A);wake(B);resolve(A,B,px,py,ex/d,ey/d,rr-d,.1,BG)}}}
      for(const b of bs)if(!b.gone&&!b.sleep){if(b.j)joint(b);place(b)}
    }
    // a line that has stopped moving goes to sleep until something knocks it
    for(const b of bs){if(b.gone||b.sleep)continue;if(Math.abs(b.vx)+Math.abs(b.vy)<2.5&&Math.abs(b.w)<.06){b.still+=DT;if(b.still>.4){b.sleep=true;b.vx=b.vy=b.w=0}}else b.still=0}
  }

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
    // a drawn line is fixed only where a pin holds it; loose lines become pieces that fall (no pin list = all fixed)
    // one nail: it swings on that nail; two or more: it stays put; a nail on no line is a peg of its own
    const strokes=(D&&D.s)||[],pins=D&&D.pin,loose=[],pegs=[];
    strokes.forEach((s,i)=>{if(!pins){poly(s,.22,'track',false,i);return}const on=pins.filter(p=>pinnedBy(s,[p]));
      if(on.length>=2)poly(s,.22,'track',false,i);else loose.push([i,on[0]||null])});
    if(pins)for(const p of pins)if(!strokes.some(s=>pinnedBy(s,[p])))pegs.push(p[0],p[1]);
    // broad phase: each cell lists the walls near it
    const grid=new Array(GW*GH);const pad=R+TH+1;
    segs.forEach((s,i)=>{
      const x0=Math.max(0,Math.floor((Math.min(s.ax,s.bx)-pad-GX0)/CELL)),x1=Math.min(GW-1,Math.floor((Math.max(s.ax,s.bx)+pad-GX0)/CELL));
      const y0=Math.max(0,Math.floor((Math.min(s.ay,s.by)-pad-GY0)/CELL)),y1=Math.min(GH-1,Math.floor((Math.max(s.ay,s.by)+pad-GY0)/CELL));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const k=y*GW+x;(grid[k]||(grid[k]=[])).push(i)}
    });
    const bumps=[...(L.pads||[]).map(p=>({x:p.x,y:p.y,a:p.a==null?UP:p.a,r:BR,fixed:true,hit:0})),...((D&&D.b)||[]).map(b=>({x:b[0],y:b[1],a:b[2]==null?UP:b[2],r:BR,fixed:false,hit:0}))];
    // static corners, so a falling line can rest on the point of a rock
    const corners=[];for(const sg of segs){corners.push(sg.ax,sg.ay,sg.bx,sg.by)}corners.push(...pegs);
    const bodies=loose.map(([i,p])=>{const b=makeBody(strokes[i],i);if(b&&p){
      // where on the line the nail is (nearest point), in the line's own frame
      const s=strokes[i];let best=1e9,qx=p[0],qy=p[1];for(let k=2;k<s.length;k+=2){const ax=s[k-2],ay=s[k-1],dx=s[k]-ax,dy=s[k+1]-ay,l2=dx*dx+dy*dy||1e-9;let u=((p[0]-ax)*dx+(p[1]-ay)*dy)/l2;u=u<0?0:u>1?1:u;const x=ax+u*dx,y=ay+u*dy,d=Math.hypot(p[0]-x,p[1]-y);if(d<best){best=d;qx=x;qy=y}}
      b.j={x:p[0],y:p[1],lx:qx-b.x,ly:qy-b.y};b.x=p[0]-b.j.lx;b.y=p[1]-b.j.ly;place(b)}return b}).filter(Boolean);
    const bands=((D&&D.k)||[]).map(k=>{const dx=k[2]-k[0],dy=k[3]-k[1],l=Math.hypot(dx,dy)||1;return{ax:k[0],ay:k[1],bx:k[2],by:k[3],dx,dy,l,nx:-dy/l,ny:dx/l,touch:null,at:-9}});
    for(const b of bands)corners.push(b.ax,b.ay,b.bx,b.by);
    return{L,segs,grid,bumps,bodies,corners,pegs,bands,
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
      if(ny<-.2)vt-=(G*DT*ty)*2/7;                     // a rolling ball speeds up only 5/7 as fast as a sliding one
      vt=vt>ROLL?vt-ROLL:vt<-ROLL?vt+ROLL:0;           // a little rolling resistance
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
    stepBodies(w,t);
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
      // nails on their own: little pegs the marble bounces off
      for(let k=0;k<w.pegs.length;k+=2){const ex=m.x-w.pegs[k],ey=m.y-w.pegs[k+1],d2=ex*ex+ey*ey,rr=R+PEG;if(d2>=rr*rr)continue;const d=Math.sqrt(d2)||1e-6;
        m.iM=1;const v=resolve(m,null,w.pegs[k],w.pegs[k+1],ex/d,ey/d,rr-d,.3,.05);m.touch=1;if(v>18)ev.push({k:'hit',v,x:m.x,y:m.y,w:'spin'})}
      // loose lines: the marble rolls on them and pushes them about
      for(const b of w.bodies){if(b.gone||Math.abs(m.x-b.x)>b.r+R+TH||Math.abs(m.y-b.y)>b.r+R+TH)continue;const p=b.wp;
        for(let i=2;i<p.length;i+=2){const ax=p[i-2],ay=p[i-1],dx=p[i]-ax,dy=p[i+1]-ay,l2=dx*dx+dy*dy||1e-9;let u=((m.x-ax)*dx+(m.y-ay)*dy)/l2;u=u<0?0:u>1?1:u;
          const qx=ax+u*dx,qy=ay+u*dy,ex=m.x-qx,ey=m.y-qy,d2=ex*ex+ey*ey,rr=R+TH;if(d2>=rr*rr)continue;const d=Math.sqrt(d2)||1e-6;
          m.iM=1;wake(b);const v=resolve(m,b,qx,qy,ex/d,ey/d,rr-d,.22,.03);m.touch=1;if(v>18)ev.push({k:'hit',v,x:m.x,y:m.y,w:'track'})}}
      // rubber bands: a marble pushes in, the band stretches and throws it back (stiffer near the posts)
      for(let bi=0;bi<w.bands.length;bi++){const k=w.bands[bi];
        let u=((m.x-k.ax)*k.dx+(m.y-k.ay)*k.dy)/(k.l*k.l);
        const sd=(m.x-k.ax)*k.nx+(m.y-k.ay)*k.ny,side=m.bs||(m.bs={});
        if(u<-.05||u>1.05||Math.abs(sd)>R+TH+BMAX+2){side[bi]=0;continue}
        if(!side[bi])side[bi]=sd>=0?1:-1;
        const sg=side[bi],pen=R+TH-sd*sg;if(pen<=0){if(k.touch&&k.touch.id===m.id)k.touch=null;continue}
        u=u<0?0:u>1?1:u;const stiff=BK/Math.max(.25,4*u*(1-u));
        const nx=k.nx*sg,ny=k.ny*sg,vn=m.vx*nx+m.vy*ny;
        if(!k.touch||k.touch.id!==m.id){if(vn<-30){ev.push({k:'band',v:-vn,i:bi,l:k.l,x:m.x,y:m.y})}k.at=t}
        let a=stiff*pen;if(vn>0)a*=.92;          // a little loss on the way back out
        m.vx+=nx*a*DT;m.vy+=ny*a*DT;m.touch=1;
        if(pen>BMAX){const c=pen-BMAX;m.x+=nx*c;m.y+=ny*c;if(vn<0){m.vx-=nx*vn;m.vy-=ny*vn}}
        k.touch={id:m.id,u,x:m.x-nx*(R+TH*.5),y:m.y-ny*(R+TH*.5),pen};k.last=t;
      }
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

  // a nail spot in the middle of a stroke (a point that lies on the line)
  function mid(s){const n=s.length/2,i=Math.floor((n-1)/2)*2;if(n%2===0)return[r2((s[i]+s[i+2])/2),r2((s[i+1]+s[i+3])/2)];return[s[i],s[i+1]]}
  // a solution with a nail in each of its lines
  // a point a fraction f of the way along a stroke
  function along(s,f){let want=len(s)*f;for(let i=2;i<s.length;i+=2){const d=Math.hypot(s[i]-s[i-2],s[i+1]-s[i-1]);if(want<=d&&d>0)return[r2(s[i-2]+(s[i]-s[i-2])*want/d),r2(s[i-1]+(s[i+1]-s[i-1])*want/d)];want-=d}return[s[s.length-2],s[s.length-1]]}
  // two nails in each line hold it still
  function nail2(s){return[along(s,.25),along(s,.75)]}
  function pinAll(D){return{s:D.s.map(s=>s.slice()),b:D.b.map(b=>b.slice()),pin:D.s.flatMap(nail2)}}
  /* tidy a drawing from storage: numbers only, inside the board, rounded so it always replays the same */
  function clean(D,L){
    const out={s:[],b:[],pin:[],k:[]};if(!D||typeof D!=='object')return out;
    for(const s of Array.isArray(D.s)?D.s.slice(0,40):[]){if(!Array.isArray(s))continue;const p=[];
      for(let i=0;i+1<s.length&&p.length<800;i+=2){const x=+s[i],y=+s[i+1];if(Number.isFinite(x)&&Number.isFinite(y))p.push(r2(Math.max(-2,Math.min(W+2,x))),r2(Math.max(-4,Math.min(H+2,y))))}
      if(p.length>=4)out.s.push(p)}
    // drawings saved before lines could fall have no nails: nail every line so they still work
    if(!Array.isArray(D.pin))out.pin=out.s.flatMap(nail2);
    else for(const p of D.pin.slice(0,40)){if(Array.isArray(p)&&Number.isFinite(+p[0])&&Number.isFinite(+p[1]))out.pin.push([r2(+p[0]),r2(+p[1])])}
    out.k=[];for(const k of Array.isArray(D.k)?D.k.slice(0,12):[]){if(Array.isArray(k)&&k.length===4&&k.every(v=>Number.isFinite(+v))){const q=k.map(v=>r2(+v));if(Math.hypot(q[2]-q[0],q[3]-q[1])>=BANDMIN-.01)out.k.push(q)}}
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

  return{W,H,R,TH,BR,KICK,UP,PIN,PEG,BMAX,BANDMIN,BANDMAX,pinnedBy,segD,mid,along,nail2,pinAll,BELL,CUPD,DT,IV,MAXT,build,step,sim,arms,cupSegs,canDraw,ink,len,clean,simplify,smooth,r2};
})();
if(typeof module!=='undefined')module.exports=PHYS;
