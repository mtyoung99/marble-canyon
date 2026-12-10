/* Draws the app icons (web app and Android launcher, plus long-press shortcuts) with the game's own drawing code.
   Run: node tools/icons.js   (needs Playwright) */
const {chromium}=require(process.env.PW||'playwright');
const path=require('path'),fs=require('fs');
const root=path.join(__dirname,'..'),res=path.join(root,'android/app/src/main/res');
const js=f=>fs.readFileSync(path.join(root,'js',f),'utf8');
(async()=>{
  const b=await chromium.launch();const pg=await b.newPage({deviceScaleFactor:1});
  await pg.setContent('<html><body style="margin:0;background:transparent"><canvas id="board" style="width:10px;height:10px"></canvas></body></html>');
  for(const f of['phys.js','draw.js'])await pg.addScriptTag({content:js(f)});
  await pg.evaluate(()=>{
    const DR=DRAW.make(document.getElementById('board'));DR.setStyle('canyon');const T=DR.T;
    window.draw=(name,S,{bg=true,pad=0,round=false}={})=>{
      const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');
      if(round){x.beginPath();x.arc(S/2,S/2,S/2,0,7);x.clip()}
      if(bg){const g=x.createLinearGradient(0,0,0,S);g.addColorStop(0,'#ffd59a');g.addColorStop(.55,'#f2a86c');g.addColorStop(1,'#e48a55');x.fillStyle=g;x.fillRect(0,0,S,S);
        // far mesas
        x.fillStyle='rgba(190,90,55,.45)';x.beginPath();x.moveTo(0,S*.62);x.lineTo(S*.08,S*.62);x.lineTo(S*.12,S*.48);x.lineTo(S*.34,S*.48);x.lineTo(S*.38,S*.62);x.lineTo(S*.6,S*.62);x.lineTo(S*.64,S*.42);x.lineTo(S*.86,S*.42);x.lineTo(S*.9,S*.62);x.lineTo(S,S*.62);x.lineTo(S,S);x.lineTo(0,S);x.closePath();x.fill()}
      const u=S*(1-2*pad),o=S*pad;x.save();x.translate(o,o);
      if(name==='app'){
        const k=u/30;x.scale(k,k);
        if(bg){x.fillStyle='#f6d8ae';x.fillRect(-5,21.5,40,20)}
        x.lineCap='round';x.strokeStyle=T.track;x.lineWidth=2;x.beginPath();x.moveTo(4,9);x.quadraticCurveTo(12,15,19.5,14.8);x.stroke();
        x.strokeStyle=T.trackHi;x.lineWidth=.5;x.beginPath();x.moveTo(4,8.5);x.quadraticCurveTo(12,14.5,19.5,14.3);x.stroke();
        DR.cupAt(x,{x:22,y:18.5,w:8,c:-1,n:0},[0,1],0);
        DR.marble(x,9.5,10.4,2.6,'#3aa0ff',.4);DR.marble(x,24.5,9.5,2.6,'#ff6f61',1.2);
      }else{const g=x.createLinearGradient(0,0,0,u);x.save();x.scale(u/30,u/30);DRAW.mini(x,name,30,DR);x.restore()}
      x.restore();return c.toDataURL('image/png');
    };
  });
  const save=async(file,name,S,opt)=>{const d=await pg.evaluate(([n,s,o])=>draw(n,s,o),[name,S,opt||{}]);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,Buffer.from(d.split(',')[1],'base64'))};
  await save(path.join(root,'icon-192.png'),'app',192);
  await save(path.join(root,'icon-512.png'),'app',512);
  await save(path.join(root,'icon-maskable-512.png'),'app',512,{pad:.1});
  await save(path.join(root,'apple-touch-icon.png'),'app',180);
  if(fs.existsSync(path.join(root,'android'))){
    await save(path.join(res,'drawable-nodpi/ic_fg.png'),'app',432,{bg:false,pad:.2});
    for(const[d,s]of[['mdpi',48],['hdpi',72],['xhdpi',96],['xxhdpi',144],['xxxhdpi',192]])await save(path.join(res,`mipmap-${d}/ic_launcher.png`),'app',s,{round:true});
    for(const[m,ic]of[['daily','daily'],['canyons','canyon'],['workshop','workshop']])await save(path.join(res,`drawable-nodpi/sc_${m}.png`),ic,192,{round:true});
  }
  await b.close();console.log('icons drawn');
})();
