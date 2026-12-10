/* Checks every canyon: its kept drawing fills every pot (also with small wobbles, like a real finger),
   an empty canyon doesn't, and the Daily Canyon maker gives a working canyon for a whole year of days.
   node test/engine.test.js */
const P=require('../js/phys.js'),G=require('../js/gen.js'),{LEVELS,AREAS}=require('../js/levels.js');
let fails=0,checks=0;const ok=(c,m)=>{checks++;if(!c){fails++;console.log('FAIL',m)}};
const rng=G.rng(12345);
ok(LEVELS.length===40&&AREAS.length===5,'40 canyons in 5 areas');
LEVELS.forEach((L,i)=>{
  const n=i+1,r=P.sim(L,L.sol);
  ok(r.won,`canyon ${n}: kept drawing fills the pots`);
  ok(!P.sim(L,{s:[],b:[]}).won,`canyon ${n}: nothing drawn doesn't`);
  ok(P.ink(L.sol)<=L.par,`canyon ${n}: kept drawing is under the ink mark`);
  ok(L.par<L.ink,`canyon ${n}: mark is below the ink limit`);
  ok(L.sol.pin&&L.sol.s.every(s=>L.sol.pin.filter(p=>P.pinnedBy(s,[p])).length>=2),`canyon ${n}: every line in the kept drawing has two nails`);
  ok(L.pins>=L.sol.pin.length,`canyon ${n}: enough nails`);
  ok(L.sol.b.length<=(L.bump||0),`canyon ${n}: bumpers allowed`);
  ok(L.sol.s.every(s=>{for(let j=0;j<s.length;j+=2)if(!P.canDraw(L,s[j],s[j+1]))return false;return true}),`canyon ${n}: kept drawing avoids cactus`);
  let good=0;for(let k=0;k<12;k++){const J={pin:L.sol.pin,s:L.sol.s.map(s=>s.map(v=>v+(rng()-.5)*.8)),b:L.sol.b.map(b=>[b[0]+(rng()-.5)*.6,b[1]+(rng()-.5)*.6,b[2]+(rng()-.5)*.03])};if(P.sim(L,J).won)good++}
  ok(good>=10,`canyon ${n}: works with a wobbly finger (${good}/12)`);
  // the same drawing always plays out the same
  const a=P.sim(L,L.sol),b=P.sim(L,L.sol);ok(a.t===b.t&&a.rung===b.rung,`canyon ${n}: runs are repeatable`);
  if((L.bells||[]).length)ok(r.allRung||(L.gates||[]).length,`canyon ${n}: kept drawing rings every bell`);
});
ok(LEVELS[0].les&&P.sim(LEVELS[0],LEVELS[0].les).won,'the lesson ramp in canyon 1 works');
// daily canyons for a year
const d0=new Date(2026,0,1);let slow=0;
for(let k=0;k<366;k++){const d=new Date(d0.getFullYear(),0,1+k),key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),t=Date.now();
  const L=G.daily(key);
  slow=Math.max(slow,Date.now()-t);
  ok(L&&P.sim(L,L.sol).won,'daily '+key+' works');}
ok(slow<2500,'daily canyons are quick to make (slowest '+slow+'ms)');
// lines without a nail fall, land, and the same drawing always falls the same way
{const L=LEVELS[0],D={s:[[30,40,60,46]],b:[],pin:[]};const w=P.build(L,D);ok(w.bodies.length===1,'a line without a nail is a loose piece');
 for(let i=0;i<240*3;i++)P.step(w);const b=w.bodies[0];ok(b.gone||b.y>60,'a loose line falls');
 const w2=P.build(L,D);for(let i=0;i<240*3;i++)P.step(w2);ok(w2.bodies[0].x===b.x&&w2.bodies[0].y===b.y&&w2.bodies[0].a===b.a,'loose lines fall the same way every time');
 const w3=P.build(L,{...D,pin:[[33,40.6]]});ok(w3.bodies.length===1&&w3.bodies[0].j,'one nail lets a line swing');
 for(let i=0;i<240*2;i++)P.step(w3);const j=w3.bodies[0];ok(j.a!==0&&Math.hypot(j.wp[0]-30,j.wp[1]-40)>1,'it swings');
 {const c=Math.cos(j.a),s=Math.sin(j.a);ok(Math.hypot(j.x+j.j.lx*c-j.j.ly*s-33,j.y+j.j.lx*s+j.j.ly*c-40.6)<.01,'and stays on its nail')}
 const w5=P.build(L,{...D,pin:[[35,41.2],[55,44.8]]});ok(!w5.bodies.length,'two nails hold it still');
 const w6=P.build(L,{...D,pin:[[80,20]]});ok(w6.pegs.length===2&&w6.bodies.length===1&&!w6.bodies[0].j,'a nail on no line is a peg of its own');
 {const w7=P.build({...L,chutes:[{x:50,y:10,vx:0,n:1}]},{s:[],b:[],pin:[[50.5,40]]});for(let i=0;i<240;i++)P.step(w7);ok(w7.m[0]&&Math.abs(w7.m[0].x-50)>2,'marbles bounce off a peg')}
 {const w8=P.build(L,{s:[[30,40,30.5,70]],b:[],pin:[[30.25,55]]});ok(w8.bodies[0].j,'a hanging line on one nail');}
 const t=Date.now();const w4=P.build(L,{s:[[10,30,40,40],[50,30,80,35],[20,60,60,70],[40,20,45,50]],b:[],pin:[]});for(let i=0;i<240*10;i++)P.step(w4);ok(Date.now()-t<1500,'four loose lines for 10s are quick ('+(Date.now()-t)+'ms)')}
// rubber bands throw marbles back up, and count as ink
{const L={...LEVELS[0],cups:[],chutes:[{x:50,y:10,vx:0,n:1}]},w=P.build(L,{s:[],b:[],k:[[35,80,65,80]]});let up=false,low=0;
 for(let i=0;i<240*2;i++){P.step(w);const m=w.m[0];if(m){low=Math.max(low,m.y);if(m.vy<-60&&m.y<80)up=true}}
 ok(up&&low<80+4.4,'a marble bounces off a rubber band');ok(Math.abs(P.ink({s:[],k:[[0,0,3,4]]})-5)<1e-9,'bands count as ink');
 ok(P.clean({s:[],b:[],k:[[1,1,2,2],[10,10,30,10]]}).k.length===1,'bands too short are dropped')}
// drawings saved before nails existed get a nail in every line
{const c=P.clean({s:[[10,10,20,20,30,25]],b:[]});ok(c.pin.length===2&&c.pin.every(p=>P.pinnedBy(c.s[0],[p])),'old drawings get two nails in each line');
 ok(P.clean({s:[[10,10,20,20]],b:[],pin:[]}).pin.length===0,'new drawings keep their nails as they are')}
// a stored drawing is cleaned up safely
const c=P.clean({s:[[1,2,'x',4,5,6,7,8],[NaN,1],'bad'],b:[[1,2],['a',3]]});ok(c.s.length===1&&c.b.length===1,'drawings from storage are cleaned');
console.log(`${checks-fails}/${checks} checks passed`);process.exit(fails?1:0);
