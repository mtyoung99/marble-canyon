/* Draws Marble Canyon on a canvas: sandstone, rocks, drawn track, pots, bells, bumpers, windmills and glass marbles.
   Everything is painted with canvas paths (no images). World units: the board is PHYS.W x PHYS.H. */
const DRAW=(()=>{
  const W=PHYS.W,H=PHYS.H,R=PHYS.R;
  // looks
  const THEMES={
    canyon:{sky:['#ffe2b0','#f6b27a'],far:'rgba(214,120,84,.35)',far2:'rgba(190,98,68,.30)',ground:['#f8e2bf','#efc597'],strata:'rgba(170,90,45,.09)',
      rock:['#cf6d45','#a24a2b'],rockHi:'rgba(255,214,180,.55)',rockLine:'rgba(120,45,20,.22)',rockEdge:'#8a3a20',
      track:'#6a3f22',trackHi:'#b98250',pot:['#d27546','#a1492a'],potIn:'#5a2612',potRim:'#eb9a6b',bell:'#e6a923',bellHi:'#fff0a8',bellIn:'#8a5a08',
      bump:'#1fa597',bumpHi:'#9af3e6',bumpIn:'#0f6a61',nd:'rgba(80,140,70,.16)',ndEdge:'rgba(60,110,50,.5)',cactus:'#4d8a48',
      wood:'#8a5a33',woodHi:'#c18a58',river:['#5fb3c9','#2f7f9e'],cliff:['#d98b5f','#b5603b'],ghost:'rgba(255,255,255,.95)',ghostEdge:'rgba(110,60,30,.7)',
      trail:'rgba(110,60,30,.28)',ink:'#5a2e17',glow:'rgba(255,245,200,',pen:'rgba(106,63,34,.55)'},
    dusk:{sky:['#4b3a78','#e58a6e'],far:'rgba(110,60,110,.45)',far2:'rgba(80,45,95,.45)',ground:['#efb48f','#b97790'],strata:'rgba(90,40,80,.10)',
      rock:['#8e4a6a','#5e2f4e'],rockHi:'rgba(255,200,200,.4)',rockLine:'rgba(50,20,40,.25)',rockEdge:'#4a213c',
      track:'#3b2140',trackHi:'#9a6a8a',pot:['#c8664a','#8a3a3a'],potIn:'#3e1a24',potRim:'#f09a7a',bell:'#f1b84a',bellHi:'#fff0b0',bellIn:'#7a4a10',
      bump:'#38b6a8',bumpHi:'#b5fff3',bumpIn:'#1d6a66',nd:'rgba(60,110,90,.2)',ndEdge:'rgba(40,90,70,.55)',cactus:'#3f7a5e',
      wood:'#6a4050',woodHi:'#b48090',river:['#6c8fd0','#3d5a9e'],cliff:['#a85e78','#7a3d5e'],ghost:'rgba(255,255,255,.95)',ghostEdge:'rgba(60,20,50,.7)',
      trail:'rgba(60,25,55,.3)',ink:'#3b1838',glow:'rgba(255,230,210,',pen:'rgba(59,33,64,.55)'},
    night:{sky:['#0b1430','#1c2a58'],far:'rgba(60,80,140,.35)',far2:'rgba(40,55,110,.45)',ground:['#1f2c58','#0f1834'],strata:'rgba(140,170,255,.05)',
      rock:['#3c4680','#262d5a'],rockHi:'rgba(170,190,255,.35)',rockLine:'rgba(0,0,20,.3)',rockEdge:'#1a1f44',
      track:'#d8b07a',trackHi:'#fff0c8',pot:['#c26a4a','#7c3a2a'],potIn:'#1a0e18',potRim:'#e89a7a',bell:'#ffd25a',bellHi:'#fff6c8',bellIn:'#7a5a10',
      bump:'#3fd6c4',bumpHi:'#c8fff7',bumpIn:'#16706a',nd:'rgba(90,160,110,.14)',ndEdge:'rgba(110,190,130,.45)',cactus:'#5aa572',
      wood:'#9a7a5a',woodHi:'#e2c49a',river:['#2b5a9e','#173a70'],cliff:['#2a3470','#1a2150'],ghost:'rgba(255,255,255,.95)',ghostEdge:'rgba(255,220,150,.8)',
      trail:'rgba(255,230,180,.22)',ink:'#ffe2a8',glow:'rgba(255,240,190,',pen:'rgba(216,176,122,.6)',stars:true},
    mesa:{sky:['#fbf6ea','#f3e8d2'],far:'rgba(120,100,80,.10)',far2:'rgba(120,100,80,.08)',ground:['#fbf7ee','#f2e8d6'],strata:'rgba(90,70,50,.06)',
      rock:['#e2c8a2','#cfae84'],rockHi:'rgba(255,255,255,.6)',rockLine:'rgba(70,50,30,.25)',rockEdge:'#5b4a3a',
      track:'#33291f',trackHi:'#7a6a58',pot:['#d98b62','#b0643e'],potIn:'#4a3020',potRim:'#f0b08a',bell:'#e0a52a',bellHi:'#fff1b5',bellIn:'#7a5410',
      bump:'#2a9d8f',bumpHi:'#a8efe5',bumpIn:'#14635b',nd:'rgba(80,140,80,.12)',ndEdge:'rgba(60,110,60,.5)',cactus:'#5b9157',
      wood:'#7a5a3a',woodHi:'#b58f66',river:['#8cc7d6','#5a9db3'],cliff:['#e6d3b5','#d2b994'],ghost:'rgba(40,30,20,.85)',ghostEdge:'rgba(255,255,255,.9)',
      trail:'rgba(60,45,30,.22)',ink:'#33291f',glow:'rgba(255,240,200,',pen:'rgba(51,41,31,.5)',outline:true},
    bold:{sky:['#000','#000'],far:'rgba(255,255,255,0)',far2:'rgba(255,255,255,0)',ground:['#000','#000'],strata:'rgba(255,255,255,0)',
      rock:['#d9d9d9','#bdbdbd'],rockHi:'rgba(255,255,255,.4)',rockLine:'rgba(0,0,0,.2)',rockEdge:'#fff',
      track:'#ffd23f',trackHi:'#fff2b0',pot:['#ff7b3a','#d8561c'],potIn:'#2a0f00',potRim:'#ffb08a',bell:'#ffe14d',bellHi:'#fff',bellIn:'#7a6000',
      bump:'#2ee6d6',bumpHi:'#fff',bumpIn:'#007a70',nd:'rgba(80,255,120,.14)',ndEdge:'rgba(120,255,150,.8)',cactus:'#5cff8a',
      wood:'#c8a060',woodHi:'#fff',river:['#1e6bff','#0040c0'],cliff:['#333','#222'],ghost:'rgba(255,255,255,1)',ghostEdge:'rgba(0,0,0,1)',
      trail:'rgba(255,255,255,.35)',ink:'#fff',glow:'rgba(255,255,255,',pen:'rgba(255,210,63,.6)'}
  };
  // marble colours: the three that matter for coloured cups, and a jar of pretty ones when colour doesn't matter
  const MC=['#ff6a55','#3b8cff','#2fbf6f'];
  const JAR=['#3aa0ff','#ff6f61','#3fc68a','#f5b83d','#9b7bff','#ff8fc1','#2ec4d6','#ff9a3c'];
  const LOOKS=['glass','cats','steel','clay'];

  function shade(hex,k){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;
    if(k<0){r*=1+k;g*=1+k;b*=1+k}else{r+=(255-r)*k;g+=(255-g)*k;b+=(255-b)*k}
    return`rgb(${r|0},${g|0},${b|0})`}

  // a small shape on a marble or pot so colour is never the only clue
  function symbol(x,k,cx,cy,s,col){
    x.save();x.fillStyle=col;x.strokeStyle=col;x.lineWidth=s*.28;x.beginPath();
    if(k===0){x.moveTo(cx,cy-s);x.lineTo(cx+s*.95,cy+s*.7);x.lineTo(cx-s*.95,cy+s*.7);x.closePath();x.fill()}
    else if(k===1){x.rect(cx-s*.75,cy-s*.75,s*1.5,s*1.5);x.fill()}
    else{x.moveTo(cx-s,cy);x.lineTo(cx+s,cy);x.moveTo(cx,cy-s);x.lineTo(cx,cy+s);x.lineCap='round';x.stroke()}
    x.restore();
  }

  function marble(x,mx,my,r,col,look,rot,sym,alpha){
    x.save();if(alpha!=null)x.globalAlpha=alpha;
    x.beginPath();x.arc(mx,my,r,0,7);x.closePath();
    if(look==='steelc'){
      // steel in a colour canyon: a coloured metal, so the colour still reads
      const g=x.createRadialGradient(mx-r*.35,my-r*.4,r*.08,mx,my,r);g.addColorStop(0,'#fff');g.addColorStop(.3,shade(col,.35));g.addColorStop(.75,col);g.addColorStop(1,shade(col,-.5));x.fillStyle=g;x.fill()}
    else if(look==='steel'){const g=x.createRadialGradient(mx-r*.35,my-r*.4,r*.1,mx,my,r);g.addColorStop(0,'#fff');g.addColorStop(.35,'#c9d2dc');g.addColorStop(.8,'#6c7682');g.addColorStop(1,'#3c434c');x.fillStyle=g;x.fill();
      x.save();x.clip();x.globalAlpha*=.55;x.fillStyle=col;x.fillRect(mx-r,my+r*.35,r*2,r*.7);x.restore()}
    else if(look==='clay'){const g=x.createRadialGradient(mx-r*.3,my-r*.35,r*.1,mx,my,r);g.addColorStop(0,shade(col,.35));g.addColorStop(1,shade(col,-.3));x.fillStyle=g;x.fill()}
    else{
      const g=x.createRadialGradient(mx-r*.3,my-r*.35,r*.15,mx,my,r);g.addColorStop(0,shade(col,.55));g.addColorStop(.7,col);g.addColorStop(1,shade(col,-.35));x.fillStyle=g;x.fill();
      x.save();x.clip();x.translate(mx,my);x.rotate(rot||0);
      if(look==='cats'){x.fillStyle=shade(col,-.25);x.beginPath();x.ellipse(0,0,r*.95,r*.28,0,0,7);x.fill();x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.ellipse(0,0,r*.95,r*.1,0,0,7);x.fill()}
      else{x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=r*.28;x.beginPath();x.moveTo(-r,r*.2);x.bezierCurveTo(-r*.3,-r*.6,r*.3,r*.6,r,-r*.2);x.stroke();
        x.strokeStyle=shade(col,-.3);x.lineWidth=r*.18;x.beginPath();x.moveTo(-r,-r*.3);x.bezierCurveTo(-r*.2,r*.4,r*.4,-r*.5,r,r*.4);x.stroke()}
      x.restore();
    }
    if(sym!=null&&sym>=0)symbol(x,sym,mx,my,r*.42,'rgba(255,255,255,.92)');
    x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.ellipse(mx-r*.35,my-r*.42,r*.28,r*.18,-.6,0,7);x.fill();
    x.restore();
  }

  function make(cv){
    let T=THEMES.canyon,style='canyon',look='glass',shapes=true;
    let cw=0,ch=0,dpr=1,s=1,ox=0,oy=0,L=null,view=null;
    const stat=document.createElement('canvas');let statOK=false;
    const parts=[];

    function layout(){
      const r=cv.getBoundingClientRect();cw=Math.max(1,r.width);ch=Math.max(1,r.height);dpr=Math.min(3,devicePixelRatio||1);
      cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr);
      if(view){s=Math.min(cw/view.w,ch/view.h);ox=-view.x*s+(cw-view.w*s)/2;oy=-view.y*s+(ch-view.h*s)/2}
      else{s=Math.min(cw/W,ch/H);ox=(cw-W*s)/2;oy=(ch-H*s)/2}
      stat.width=cv.width;stat.height=cv.height;statOK=false;
    }
    const toWorld=(cx,cy)=>{const r=cv.getBoundingClientRect();return[(cx-r.left-ox)/s,(cy-r.top-oy)/s]};
    const toScreen=(x,y)=>{const r=cv.getBoundingClientRect();return[r.left+ox+x*s,r.top+oy+y*s]};

    /* ---------- the still parts: sandstone, far mesas, cliffs, river, rocks, cactus patches ---------- */
    function paintStatic(){
      const x=stat.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,stat.width,stat.height);
      x.setTransform(dpr,0,0,dpr,0,0);
      // sky and ground
      let g=x.createLinearGradient(0,0,0,ch);g.addColorStop(0,T.sky[0]);g.addColorStop(.28,T.sky[1]);g.addColorStop(.3,T.ground[0]);g.addColorStop(1,T.ground[1]);
      x.fillStyle=g;x.fillRect(0,0,cw,ch);
      x.setTransform(dpr*s,0,0,dpr*s,dpr*ox,dpr*oy);
      const X0=-ox/s,X1=(cw-ox)/s,Y0=-oy/s,Y1=(ch-oy)/s;
      if(T.stars){x.fillStyle='rgba(255,255,255,.7)';for(let i=0;i<60;i++){const sx=X0+((i*37.7)%100)/100*(X1-X0),sy=Y0+((i*53.3)%100)/100*60;x.globalAlpha=.3+((i*7)%10)/14;x.fillRect(sx,sy,.35,.35)}x.globalAlpha=1}
      // far mesas
      const mesa=(base,col,seed)=>{x.fillStyle=col;x.beginPath();x.moveTo(X0,base+30);let px=X0;let k=seed;
        while(px<X1+10){k=(k*9301+49297)%233280;const w=10+k/233280*26,hgt=6+((k*7)%233280)/233280*16;x.lineTo(px+2,base-hgt);x.lineTo(px+w-2,base-hgt);x.lineTo(px+w,base);px+=w+((k*3)%233280)/233280*10;x.lineTo(px,base)}
        x.lineTo(X1+10,base+30);x.closePath();x.fill()};
      mesa(42,T.far,11);mesa(52,T.far2,77);
      // strata in the ground
      x.strokeStyle=T.strata;x.lineWidth=1.2;
      for(let y=60;y<Y1;y+=7){x.beginPath();for(let px=X0;px<=X1;px+=4)x.lineTo(px,y+Math.sin(px*.07+y)*1.2);x.stroke()}
      // the canyon walls left and right, the river at the bottom
      if(!L||!L.open){for(const side of[0,1]){const gx=side?W:0,dir=side?1:-1;g=x.createLinearGradient(gx,0,gx+dir*6,0);g.addColorStop(0,T.cliff[0]);g.addColorStop(1,T.cliff[1]);x.fillStyle=g;
        x.beginPath();x.moveTo(gx,Y0-10);for(let y=Y0-10;y<Y1+10;y+=6)x.lineTo(gx+dir*(.6+Math.abs(Math.sin(y*.21))*1.2),y);x.lineTo(gx+dir*60,Y1+10);x.lineTo(gx+dir*60,Y0-10);x.closePath();x.fill()}}
      g=x.createLinearGradient(0,H-2,0,Y1+2);g.addColorStop(0,T.river[0]);g.addColorStop(1,T.river[1]);x.fillStyle=g;
      x.beginPath();x.moveTo(X0-5,H-1);for(let px=X0-5;px<=X1+5;px+=3)x.lineTo(px,H-1.5+Math.sin(px*.4)*.6);x.lineTo(X1+5,Y1+5);x.lineTo(X0-5,Y1+5);x.closePath();x.fill();
      if(!L)return;
      // cactus patches: no drawing here
      for(const z of L.nd||[]){
        x.fillStyle=T.nd;x.strokeStyle=T.ndEdge;x.lineWidth=.45;x.setLineDash([1.6,1.2]);
        rr(x,z.x,z.y,z.w,z.h,2.5);x.fill();x.stroke();x.setLineDash([]);
        for(let i=0;i<Math.max(2,Math.round(z.w*z.h/180));i++){const cx=z.x+3+((i*41.3)%1)*0+((i*37)%Math.max(1,z.w-6)),cy=z.y+4+((i*23)%Math.max(1,z.h-7));cactus(x,cx,cy+2.6,1.1)}
      }
      // rocks
      for(const p of L.rocks||[])rock(x,p,true);
      for(const p of L.walls||[])ledge(x,p);
      statOK=true;
    }
    function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
    function cactus(x,cx,cy,k){x.strokeStyle=T.cactus;x.lineCap='round';x.lineWidth=1.3*k;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx,cy-4.2*k);x.stroke();
      x.lineWidth=.9*k;x.beginPath();x.moveTo(cx,cy-1.6*k);x.lineTo(cx-1.5*k,cy-1.6*k);x.lineTo(cx-1.5*k,cy-3*k);x.moveTo(cx,cy-2.4*k);x.lineTo(cx+1.5*k,cy-2.4*k);x.lineTo(cx+1.5*k,cy-3.6*k);x.stroke()}
    function polyPath(x,p,closed){x.beginPath();x.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)x.lineTo(p[i],p[i+1]);if(closed)x.closePath()}
    function rock(x,p){
      let y0=1e9,y1=-1e9,x0=1e9,x1=-1e9;for(let i=0;i<p.length;i+=2){x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);y0=Math.min(y0,p[i+1]);y1=Math.max(y1,p[i+1])}
      const g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,T.rock[0]);g.addColorStop(1,T.rock[1]);
      x.fillStyle=g;polyPath(x,p,true);x.fill();
      x.save();polyPath(x,p,true);x.clip();
      x.strokeStyle=T.rockLine;x.lineWidth=.5;for(let y=y0+2;y<y1;y+=2.4){x.beginPath();x.moveTo(x0-2,y);for(let px=x0;px<=x1+2;px+=3)x.lineTo(px,y+Math.sin(px*.5+y)*.35);x.stroke()}
      x.strokeStyle=T.rockHi;x.lineWidth=1.2;x.beginPath();for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length,ax=p[i],ay=p[i+1],bx=p[j],by=p[j+1];
        // light falls on edges that face up
        if(bx>ax){x.moveTo(ax,ay+.5);x.lineTo(bx,by+.5)}}x.stroke();
      x.restore();
      x.strokeStyle=T.rockEdge;x.lineWidth=T.outline?.6:.35;polyPath(x,p,true);x.stroke();
    }
    function ledge(x,p){x.lineCap='round';x.lineJoin='round';x.strokeStyle=T.rock[1];x.lineWidth=2.2;polyPath(x,p);x.stroke();x.strokeStyle=T.rock[0];x.lineWidth=1.2;polyPath(x,p);x.stroke()}

    /* ---------- moving parts ---------- */
    function track(x,p,alpha,col){
      if(p.length<4)return;x.save();if(alpha!=null)x.globalAlpha=alpha;x.lineCap='round';x.lineJoin='round';
      x.strokeStyle=col||T.track;x.lineWidth=PHYS.TH*2+.5;polyPath(x,p);x.stroke();
      if(!col){x.strokeStyle=T.trackHi;x.lineWidth=.45;x.save();x.translate(0,-.45);polyPath(x,p);x.stroke();x.restore()}
      x.restore();
    }
    // a nail: a little metal head with a shine
    function nail(x,px,py,alpha){x.save();if(alpha!=null)x.globalAlpha=alpha;
      x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.arc(px+.25,py+.35,1.55,0,7);x.fill();
      const g=x.createRadialGradient(px-.5,py-.5,.1,px,py,1.5);g.addColorStop(0,'#f4f4f0');g.addColorStop(.5,'#a9adb3');g.addColorStop(1,'#5d6168');
      x.fillStyle=g;x.beginPath();x.arc(px,py,1.45,0,7);x.fill();x.strokeStyle='rgba(30,30,35,.6)';x.lineWidth=.22;x.stroke();x.restore()}
    // a rubber band between two posts; while a marble pushes into it, it bends around the marble
    const BANDC={canyon:['#b8402a','#e27a5c'],dusk:['#d9506e','#f59ab0'],night:['#ff7a4d','#ffc0a0'],mesa:['#a3362a','#d06a58'],bold:['#ff3df0','#ffb0f8']};
    function band(x,k,bend,alpha){
      const c=BANDC[style]||BANDC.canyon;x.save();if(alpha!=null)x.globalAlpha=alpha;x.lineCap='round';x.lineJoin='round';
      const path=()=>{x.beginPath();x.moveTo(k[0],k[1]);if(bend)x.lineTo(bend[0],bend[1]);x.lineTo(k[2],k[3])};
      x.strokeStyle='rgba(0,0,0,.22)';x.lineWidth=1.5;x.save();x.translate(.25,.35);path();x.stroke();x.restore();
      x.strokeStyle=c[0];x.lineWidth=1.25;path();x.stroke();x.strokeStyle=c[1];x.lineWidth=.35;x.save();x.translate(0,-.3);path();x.stroke();x.restore();
      x.restore();nail(x,k[0],k[1],alpha);nail(x,k[2],k[3],alpha);
    }
    function ghostNail(x,q,t){x.save();x.setLineDash([.7,.6]);x.lineDashOffset=-t*3;x.strokeStyle=T.ghostEdge;x.lineWidth=.7;x.beginPath();x.arc(q[0],q[1],1.5,0,7);x.stroke();x.strokeStyle=T.ghost;x.lineWidth=.35;x.stroke();x.restore()}
    function ghost(x,p,t){x.save();x.lineCap='round';x.lineJoin='round';x.setLineDash([2.2,1.8]);x.lineDashOffset=-t*6;
      x.strokeStyle=T.ghostEdge;x.lineWidth=2.4;polyPath(x,p);x.stroke();x.strokeStyle=T.ghost;x.lineWidth=1.3;polyPath(x,p);x.stroke();x.restore()}
    function bumper(x,b,t,alpha,handle){
      const k=b.hit?Math.max(0,1-(t-b.hit)*5):0,r=PHYS.BR*(1+k*.18),a=b.a==null?PHYS.UP:b.a,ca=Math.cos(a),sa=Math.sin(a);x.save();if(alpha!=null)x.globalAlpha=alpha;
      if(handle){const hx=b.x+ca*(r+5),hy=b.y+sa*(r+5);x.strokeStyle=T.ink;x.globalAlpha*=.55;x.lineWidth=.35;x.setLineDash([.7,.7]);x.beginPath();x.arc(b.x,b.y,r+5,0,7);x.stroke();x.setLineDash([]);x.globalAlpha/=.55;
        x.fillStyle=T.bumpHi;x.strokeStyle=T.bumpIn;x.lineWidth=.45;x.beginPath();x.arc(hx,hy,1.7,0,7);x.fill();x.stroke()}
      const g=x.createRadialGradient(b.x-r*.3,b.y-r*.35,r*.1,b.x,b.y,r);g.addColorStop(0,T.bumpHi);g.addColorStop(.55,T.bump);g.addColorStop(1,T.bumpIn);
      x.fillStyle=g;x.beginPath();x.arc(b.x,b.y,r,0,7);x.fill();
      // the arrow shows which way it throws
      x.translate(b.x,b.y);x.rotate(a);x.fillStyle='rgba(255,255,255,.92)';x.beginPath();x.moveTo(r*.85,0);x.lineTo(-r*.15,-r*.55);x.lineTo(r*.05,0);x.lineTo(-r*.15,r*.55);x.closePath();x.fill();
      if(b.fixed){x.strokeStyle=T.bumpIn;x.lineWidth=.5;x.beginPath();x.arc(0,0,r*.95,0,7);x.stroke()}
      x.restore();
      if(k>0){x.save();x.strokeStyle=T.glow+(k*.8)+')';x.lineWidth=.6;x.beginPath();x.arc(b.x,b.y,r+1+(1-k)*3,0,7);x.stroke();x.restore()}
    }
    function bell(x,b,t,rungNow){
      const since=t-(b.at||-9),sw=since<3?Math.sin(since*16)*Math.exp(-since*2.2)*.55:0;
      x.save();x.translate(b.x,b.y-3.2);
      x.strokeStyle=T.wood;x.lineWidth=.45;x.beginPath();x.moveTo(-2,-1.2);x.lineTo(2,-1.2);x.stroke(); // the little beam it hangs from
      x.rotate(sw);
      if(rungNow){x.fillStyle=T.glow+'.45)';x.beginPath();x.arc(0,3.4,5.2,0,7);x.fill()}
      const g=x.createLinearGradient(-2.4,0,2.4,0);g.addColorStop(0,T.bellHi);g.addColorStop(.45,T.bell);g.addColorStop(1,T.bellIn);
      x.fillStyle=g;x.beginPath();x.moveTo(-.5,-1.2);x.lineTo(.5,-1.2);x.lineTo(.6,.3);
      x.bezierCurveTo(2.2,.6,2.2,3,2.9,5);x.lineTo(-2.9,5);x.bezierCurveTo(-2.2,3,-2.2,.6,-.6,.3);x.closePath();x.fill();
      x.strokeStyle=T.bellIn;x.lineWidth=.3;x.stroke();
      x.fillStyle=T.bellIn;x.beginPath();x.arc(Math.sin(sw*2)*.8,5.3,.75,0,7);x.fill();
      x.restore();
    }
    function cup(x,c,balls,need,t,flash){
      const w=c.w||12,d=PHYS.CUPD,l=c.x-w/2,r=c.x+w/2,top=c.y;
      x.save();
      // inside
      x.fillStyle=T.potIn;x.beginPath();x.moveTo(l-1.6,top);x.lineTo(l,top+d);x.lineTo(r,top+d);x.lineTo(r+1.6,top);x.closePath();x.fill();
      // marbles caught so far, sitting in the pot
      const per=Math.max(1,Math.floor(w/(R*2)));
      balls.slice(0,12).forEach((ci,i)=>{const row=Math.floor(i/per),col=i%per,n=Math.min(per,balls.length-row*per);
        const bx=c.x+(col-(n-1)/2)*R*2.05,by=top+d-R-.2-row*R*1.75;if(by<top-1)return;
        marble(x,bx,by,R*.98,colour(ci,c.c>=0?ci:i),L&&L.colors&&look==='steel'?'steelc':look,i,c.c>=0&&shapes?ci:null)});
      // the pot walls
      const g=x.createLinearGradient(l-3,0,r+3,0);g.addColorStop(0,T.pot[1]);g.addColorStop(.35,T.pot[0]);g.addColorStop(1,T.pot[1]);
      x.fillStyle=g;
      x.beginPath();x.moveTo(l-3.4,top-.4);x.lineTo(l-1.6,top-.4);x.lineTo(l,top+d);x.lineTo(r,top+d);x.lineTo(r+1.6,top-.4);x.lineTo(r+3.4,top-.4);
      x.bezierCurveTo(r+2.6,top+3,r+3.4,top+d-1,r+1.2,top+d+1.4);x.lineTo(l-1.2,top+d+1.4);x.bezierCurveTo(l-3.4,top+d-1,l-2.6,top+3,l-3.4,top-.4);x.closePath();x.fill();
      x.fillStyle=T.potRim;x.fillRect(l-3.6,top-1.2,1.9,1.1);x.fillRect(r+1.7,top-1.2,1.9,1.1);
      // a coloured band and shape when this pot only takes one colour
      if(c.c>=0){x.fillStyle=MC[c.c];x.fillRect(l-2.2,top+d+.1,w+4.4,1.1);if(shapes)symbol(x,c.c,c.x,top+d+3.6,1.3,MC[c.c])}
      // how many it still needs
      const got=Math.min(need,c.n||0),y=top+d+(c.c>=0&&shapes?6.4:3.2),gap=2.3;
      if(need<=12)for(let i=0;i<need;i++){const px=c.x+(i-(need-1)/2)*gap;x.beginPath();x.arc(px,y,.75,0,7);
        if(i<got){x.fillStyle=T.ink;x.fill()}else{x.strokeStyle=T.ink;x.globalAlpha=.55;x.lineWidth=.3;x.stroke();x.globalAlpha=1}}
      if(flash>0){x.fillStyle=T.glow+(flash*.5)+')';x.beginPath();x.ellipse(c.x,top,w*.7,2.2,0,0,7);x.fill()}
      x.restore();
    }
    function colour(c,i){return c>=0&&L&&L.colors?MC[c%3]:JAR[(i>=0?i:0)%JAR.length]}
    function chute(x,c,left,t,i){
      const dir=c.vx<0?-1:c.vx>0?1:0,len=8;
      x.save();x.lineCap='round';
      // a clay pipe that comes from above and opens toward the way the marbles roll
      const sx=c.x-dir*len,sy=c.y-7;
      x.strokeStyle=T.wood;x.lineWidth=R*2+2.2;x.beginPath();x.moveTo(sx,sy-20);x.lineTo(sx,sy);x.quadraticCurveTo(sx,c.y,c.x-dir*1.5,c.y);x.stroke();
      x.strokeStyle=T.woodHi;x.lineWidth=.6;x.beginPath();x.moveTo(sx-R-.6,sy-20);x.lineTo(sx-R-.6,sy);x.stroke();
      x.fillStyle=T.potIn;x.beginPath();x.ellipse(c.x-dir*.6,c.y,dir?1:R+.6,R+.6,0,0,7);x.fill();
      // marbles waiting their turn
      const col=colour(c.c,i),lk=L&&L.colors&&look==='steel'?'steelc':look;for(let k=0;k<Math.min(left,6);k++){marble(x,sx,sy-3-k*(R*1.6),R*.72,L&&L.colors?MC[c.c%3]:JAR[(i*3+k)%JAR.length],lk,0,L&&L.colors&&shapes?c.c:null,.9)}
      // in a colour canyon the pipe wears its colour (and shape) where it bends, like the pots do
      if(L&&L.colors&&c.c>=0){const bx=sx+dir*1.6,by=c.y-2.2;x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.arc(bx+.2,by+.3,2.6,0,7);x.fill();
        x.fillStyle=col;x.beginPath();x.arc(bx,by,2.5,0,7);x.fill();x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=.35;x.stroke();
        if(shapes)symbol(x,c.c,bx,by,1.15,'rgba(255,255,255,.95)')}
      x.restore();
    }
    function gate(x,g,open,t){
      const k=open?Math.min(1,(t-open)/.35):0;if(k>=1)return;
      x.save();x.globalAlpha=1-k;const[ax,ay,bx,by]=g;const dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy);
      x.translate(ax+dx*k*.5,ay+dy*k*.5);x.rotate(Math.atan2(dy,dx));
      x.fillStyle=T.wood;x.fillRect(0,-1.1,l*(1-k*.5),2.2);x.fillStyle=T.woodHi;x.fillRect(0,-1.1,l*(1-k*.5),.5);
      x.fillStyle=T.bellIn;for(let i=1.2;i<l*(1-k*.5);i+=4){x.beginPath();x.arc(i,0,.35,0,7);x.fill()}
      x.restore();
    }
    function rope(x,b,g){x.save();x.strokeStyle=T.bell;x.globalAlpha=.6;x.lineWidth=.35;x.setLineDash([.8,.9]);x.beginPath();x.moveTo(b.x,b.y-4);
      const mx=(g[0]+g[2])/2,my=(g[1]+g[3])/2;x.quadraticCurveTo((b.x+mx)/2,Math.min(b.y,my)-8,mx,my);x.stroke();x.restore()}
    function spinner(x,sp,t){
      x.save();x.lineCap='round';
      for(const a of PHYS.arms(sp,t)){x.strokeStyle=T.wood;x.lineWidth=PHYS.TH*2+.6;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(a[2],a[3]);x.stroke();
        x.strokeStyle=T.woodHi;x.lineWidth=.4;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(a[2],a[3]);x.stroke()}
      x.fillStyle=T.bellIn;x.beginPath();x.arc(sp.x,sp.y,1.4,0,7);x.fill();x.fillStyle=T.bell;x.beginPath();x.arc(sp.x,sp.y,.7,0,7);x.fill();
      x.restore();
    }

    /* ---------- particles ---------- */
    function burst(kind,px,py,col){
      const n=kind==='win'?2:kind==='nail'?5:kind==='bell'?10:kind==='cup'?12:kind==='bump'?6:7;
      for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=kind==='bell'?14+Math.random()*12:kind==='cup'?8+Math.random()*14:6+Math.random()*10;
        parts.push({x:px,y:py,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(kind==='cup'?14:0),life:1,dec:kind==='fade'?1.6:1.3,kind,col:col||(kind==='bell'?T.bellHi:kind==='fade'?T.rock[0]:T.glow+'1)')})}
    }
    function stepParts(x,dt){
      for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt*p.dec;if(p.life<=0){parts.splice(i,1);continue}
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.kind==='bell'?0:30)*dt;p.vx*=.97;
        x.globalAlpha=Math.max(0,p.life);x.fillStyle=p.col;x.beginPath();
        if(p.kind==='bell'){const r=.5+p.life*.4;x.moveTo(p.x,p.y-r*1.8);x.lineTo(p.x+r*.5,p.y);x.lineTo(p.x,p.y+r*1.8);x.lineTo(p.x-r*.5,p.y);x.closePath()}else x.arc(p.x,p.y,.4+p.life*.6,0,7);
        x.fill()}
      x.globalAlpha=1;
    }

    /* ---------- one picture of the canyon ----------
       st: {w (running world) | null, D (drawing), pen (stroke being drawn), ghost:[strokes], trail:[[x,y..]], dt, held (bumper being moved)} */
    let lastT=0;
    function frame(st,t){
      const x=cv.getContext('2d');if(!statOK)paintStatic();
      x.setTransform(1,0,0,1,0,0);x.drawImage(stat,0,0);
      x.setTransform(dpr*s,0,0,dpr*s,dpr*ox,dpr*oy);
      const dt=Math.min(.05,Math.max(0,t-lastT));lastT=t;
      if(!L)return;
      const w=st.w,wt=w?w.t:0;
      // last run's paths, faintly
      if(st.trail&&!w){x.save();x.strokeStyle=T.trail;x.lineWidth=.5;x.setLineDash([.6,1.4]);for(const tr of st.trail){if(tr.length<4)continue;polyPath(x,tr);x.stroke()}x.restore()}
      // gates and the bells that open them
      (L.bells||[]).forEach((b,i)=>{if(b.g!=null&&b.g>=0&&L.gates&&L.gates[b.g]){const open=w&&w.gates[b.g].open;if(!open)rope(x,b,L.gates[b.g])}});
      (L.gates||[]).forEach((g,i)=>gate(x,g,w&&w.gates[i].open?w.gates[i].at+(st.t0||0):0,w?wt+(st.t0||0):t));
      // drawn track
      if(st.ghost)for(const p of st.ghost)ghost(x,p,t);
      // lines: nailed ones stay put; loose ones look lighter, and while the marbles roll they fall and tumble
      const pins=st.D.pin,moving=new Set();if(w)for(const b of w.bodies)moving.add(b.src);
      st.D.s.forEach((p,i)=>{if(moving.has(i))return;track(x,p,!w&&pins&&!PHYS.pinnedBy(p,pins)?.5:null)});
      if(w)for(const b of w.bodies)if(!b.gone)track(x,b.wp);
      if(pins)for(const q of pins)nail(x,q[0],q[1]);
      if(w)for(const k of w.bands)band(x,[k.ax,k.ay,k.bx,k.by],k.touch&&wt-k.last<.02?[k.touch.x,k.touch.y]:null);
      else if(st.D.k)for(const k of st.D.k)band(x,k);
      if(st.bandPen)band(x,st.bandPen,null,.7);
      if(st.ghostP&&!w)for(const q of st.ghostP)ghostNail(x,q,t);
      if(st.pen&&st.pen.length>=4)track(x,st.pen,.75);
      (L.spin||[]).forEach(sp=>spinner(x,sp,w?wt:0));
      // chutes
      (L.chutes||[]).forEach((c,i)=>chute(x,c,w?(w.chutes[i].n-w.chutes[i].out):(c.n||3),t,i));
      // bumpers: fixed ones from the canyon and the ones you placed
      if(w){w.bumps.forEach(b=>bumper(x,b,wt))}
      else{(L.pads||[]).forEach(p=>bumper(x,{x:p.x,y:p.y,a:p.a,fixed:true},t));st.D.b.forEach((b,i)=>bumper(x,{x:b[0],y:b[1],a:b[2]},t,st.held===i?.7:null,st.handles))}
      if(st.ghostB&&!w)for(const b of st.ghostB){x.save();x.globalAlpha=.85;x.setLineDash([1.2,1]);x.strokeStyle=T.ghostEdge;x.lineWidth=.9;x.beginPath();x.arc(b[0],b[1],PHYS.BR,0,7);x.stroke();x.strokeStyle=T.ghost;x.lineWidth=.5;x.stroke();
        x.setLineDash([]);x.beginPath();x.moveTo(b[0],b[1]);x.lineTo(b[0]+Math.cos(b[2])*(PHYS.BR+5),b[1]+Math.sin(b[2])*(PHYS.BR+5));x.lineWidth=.6;x.stroke();x.restore()}
      // pots
      (L.cups||[]).forEach((c,i)=>{const wc=w&&w.cups[i];cup(x,{...c,c:c.c==null?-1:c.c,n:wc?wc.n:0},wc?wc.balls:[],c.need||1,t,wc&&wc.flash?Math.max(0,1-(wt-wc.flash)*2):0)});
      // bells
      (L.bells||[]).forEach((b,i)=>{const wb=w&&w.bells[i];bell(x,{x:b.x,y:b.y,at:wb?wb.at+(st.t0||0):-9},w?wt+(st.t0||0):t,wb&&wb.rung>0)});
      // marbles
      if(w)for(const m of w.m){
        if(m.st===1)continue;
        let a=1,mx=m.x,my=m.y;
        if(m.st===2)continue;
        if(m.st===3){a=1-(wt-m.end)/.5;if(a<=0)continue}
        marble(x,mx,my,R,colour(m.c,m.id),L.colors&&look==='steel'?'steelc':look,m.rot,L.colors&&shapes?m.c:null,a);
      }
      stepParts(x,dt);
      if(st.cursor){x.save();x.strokeStyle=T.ink;x.globalAlpha=.6;x.lineWidth=.4;x.beginPath();x.arc(st.cursor[0],st.cursor[1],st.cursor[2]||3,0,7);x.stroke();x.restore()}
    }

    return{
      layout,toWorld,toScreen,frame,burst,
      setLevel(l){L=l;statOK=false;parts.length=0},
      setStyle(n){style=THEMES[n]?n:'canyon';T=THEMES[style];statOK=false},
      setLook(n){look=LOOKS.includes(n)?n:'glass'},
      setShapes(v){shapes=!!v},
      setView(v){view=v;layout()},
      geom:()=>({s,ox,oy,cw,ch}),
      get T(){return T},
      marble:(x,mx,my,r,col,rot)=>marble(x,mx,my,r,col,look,rot,null),
      bellAt:(x,b,t)=>bell(x,b,t,false),bumperAt:(x,b,t)=>bumper(x,b,t),cupAt:(x,c,balls,need)=>cup(x,c,balls,need,0,0),trackAt:(x,p)=>track(x,p),nailAt:(x,a,b)=>nail(x,a,b),bandAt:(x,k,b)=>band(x,k,b),
      MC,JAR
    };
  }

  /* little pictures for the home cards and the how-to-play sheet, drawn in a size x size square */
  function mini(x,kind,S,DR){
    const T=DR.T;x.save();x.clearRect(0,0,S,S);
    const g=x.createLinearGradient(0,0,0,S);g.addColorStop(0,T.ground[0]);g.addColorStop(1,T.ground[1]);x.fillStyle=g;x.fillRect(0,0,S,S);
    const k=S/30;x.scale(k,k);x.lineCap='round';x.lineJoin='round';
    const tr=p=>{x.strokeStyle=T.track;x.lineWidth=1.9;x.beginPath();x.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)x.lineTo(p[i],p[i+1]);x.stroke()};
    if(kind==='canyon'||kind==='cont'){tr([4,9,18,15]);DR.cupAt(x,{x:21,y:20,w:8,c:-1,n:0},[],0);DR.marble(x,8,8.2,2.2,'#3aa0ff',0);
      if(kind==='cont'){x.fillStyle=T.ink;x.globalAlpha=.85;x.beginPath();x.moveTo(5,19);x.lineTo(11,22.5);x.lineTo(5,26);x.closePath();x.fill()}}
    else if(kind==='daily'){x.fillStyle=T.bell;x.beginPath();x.arc(22,8,4,0,7);x.fill();x.strokeStyle=T.bell;x.lineWidth=.8;for(let i=0;i<8;i++){const a=i*Math.PI/4;x.beginPath();x.moveTo(22+Math.cos(a)*5.4,8+Math.sin(a)*5.4);x.lineTo(22+Math.cos(a)*7,8+Math.sin(a)*7);x.stroke()}
      tr([3,13,15,18]);DR.marble(x,6,10.3,2.1,'#ff6f61',0);DR.cupAt(x,{x:16,y:22,w:7,c:-1,n:0},[],0)}
    else if(kind==='workshop'){DR.bellAt(x,{x:9,y:12,at:-9},0);DR.bellAt(x,{x:21,y:12,at:-9},0);tr([3,20,27,24]);DR.bumperAt(x,{x:15,y:9,hit:0},0);DR.marble(x,24,19.8,2.1,'#3fc68a',0)}
    else if(kind==='draw'){tr([4,8,24,20]);x.save();x.translate(24,20);x.rotate(-.8);x.fillStyle=T.bell;x.fillRect(-1.3,-10,2.6,8);x.fillStyle=T.ink;x.beginPath();x.moveTo(-1.3,-2);x.lineTo(1.3,-2);x.lineTo(0,1);x.closePath();x.fill();x.restore()}
    else if(kind==='play'){tr([3,10,22,17]);DR.marble(x,9,9.6,2.3,'#3aa0ff',.6);DR.marble(x,17,13.6,2.3,'#ff6f61',1.4);x.strokeStyle=T.ink;x.globalAlpha=.4;x.lineWidth=.6;x.beginPath();x.moveTo(3,6);x.lineTo(7,6);x.moveTo(11,10);x.lineTo(14,10);x.stroke()}
    else if(kind==='pot'){DR.cupAt(x,{x:15,y:12,w:12,c:-1,n:2},[0,1],3)}
    else if(kind==='bell'){DR.bellAt(x,{x:15,y:15,at:-9},0);x.fillStyle=T.bellHi;for(const[a,b]of[[7,9],[23,10],[21,22]]){x.beginPath();x.arc(a,b,.8,0,7);x.fill()}}
    else if(kind==='bumper'){DR.bumperAt(x,{x:15,y:17,hit:0},0);DR.marble(x,9,8,2.2,'#f5b83d',0);x.strokeStyle=T.ink;x.globalAlpha=.4;x.lineWidth=.6;x.setLineDash([1,1]);x.beginPath();x.moveTo(11,11);x.lineTo(13,14);x.moveTo(17,13);x.lineTo(23,5);x.stroke()}
    else if(kind==='colors'){DR.cupAt(x,{x:9,y:14,w:9,c:0,n:0},[],0);DR.cupAt(x,{x:22,y:14,w:9,c:1,n:0},[],0)}
    else if(kind==='gate'){x.strokeStyle=T.wood;x.lineWidth=2.2;x.beginPath();x.moveTo(6,22);x.lineTo(24,22);x.stroke();DR.bellAt(x,{x:15,y:10,at:-9},0);x.strokeStyle=T.bell;x.lineWidth=.4;x.setLineDash([.8,.9]);x.beginPath();x.moveTo(15,6);x.quadraticCurveTo(20,4,20,22);x.stroke()}
    else if(kind==='nd'){x.fillStyle=T.nd;x.fillRect(3,6,24,18);x.strokeStyle=T.ndEdge;x.setLineDash([1.6,1.2]);x.lineWidth=.5;x.strokeRect(3,6,24,18);x.setLineDash([]);
      for(const[a,b]of[[9,21],[17,17],[23,22]]){x.strokeStyle=T.cactus;x.lineWidth=1.4;x.beginPath();x.moveTo(a,b);x.lineTo(a,b-5);x.stroke();x.lineWidth=1;x.beginPath();x.moveTo(a,b-2);x.lineTo(a-1.7,b-2);x.lineTo(a-1.7,b-3.6);x.stroke()}}
    else if(kind==='band'){DR.bandAt(x,[4,22,26,22],[15,25.5]);DR.marble(x,15,22.5,2.6,'#3aa0ff',0);x.strokeStyle=T.ink;x.globalAlpha=.45;x.lineWidth=.6;x.setLineDash([1,1]);x.beginPath();x.moveTo(15,18);x.lineTo(15,5);x.stroke()}
    else if(kind==='nail'){tr([4,12,26,18]);DR.nailAt(x,15,15);x.strokeStyle=T.ink;x.globalAlpha=.45;x.lineWidth=.6;x.setLineDash([1,1]);x.beginPath();x.moveTo(6,21);x.lineTo(10,27);x.moveTo(20,22);x.lineTo(24,27);x.stroke()}
    else if(kind==='spin'){x.strokeStyle=T.wood;x.lineWidth=2;x.beginPath();x.moveTo(6,22);x.lineTo(24,8);x.moveTo(8,8);x.lineTo(22,22);x.stroke();x.fillStyle=T.bellIn;x.beginPath();x.arc(15,15,1.6,0,7);x.fill()}
    x.restore();
  }

  return{make,mini,THEMES,MC,JAR,LOOKS,shade};
})();
