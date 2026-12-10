/* Makes js/levels.js: the 40 canyons. Hand-made canyons teach each new thing; the rest come from the canyon maker
   (js/gen.js) with fixed seeds. Every canyon is checked: its kept drawing must fill the pots, also with small wobbles,
   and an empty canyon must not. Re-running this CHANGES canyons that come from seeds if gen.js or phys.js changed.
   node tools/freeze.js */
const fs=require('fs'),path=require('path');
const P=require('../js/phys.js'),G=require('../js/gen.js');
const AREAS=[
  {name:'Sandstone Wash',sub:'Ramps and bells'},
  {name:'Cactus Flats',sub:'Mind the cactus'},
  {name:'Turquoise Springs',sub:'Bumpers'},
  {name:'Two Rivers',sub:'Coloured marbles'},
  {name:'Windmill Ridge',sub:'Gates and windmills'}];
// put an "auto" pot where the marbles of a chute fall with the kept drawing
function auto(L){
  for(const cup of L.cups){if(!cup.auto)continue;const ci=cup.auto-1;
    const L1={...L,cups:[],gates:[],chutes:L.chutes.map((c,i)=>({...c,n:i===ci?1:0}))};const r=P.sim(L1,L.sol,{trace:1});const tr=Object.values(r.trace)[0]||[];
    for(let i=2;i<tr.length;i+=2)if(tr[i+1]>=cup.y&&tr[i-1]<cup.y){cup.x=P.r2(tr[i-2]+(tr[i]-tr[i-2])*(cup.y-tr[i-1])/(tr[i+1]-tr[i-1]));break}
    delete cup.auto}
  return L}
const HAND=require('./canyons.js');
const CFG=require('./canyons.js').CFG;
const out=[];const R=G.rng(99);
function robust(L){const D=L.sol;if(!P.sim(L,D).won)return false;for(let i=0;i<10;i++){const J={s:D.s.map(s=>s.map(v=>P.r2(v+(R()-.5)*.8))),b:D.b.map(b=>[P.r2(b[0]+(R()-.5)*.6),P.r2(b[1]+(R()-.5)*.6),b[2]+(R()-.5)*.03])};if(!P.sim(L,J).won)return false}return true}
const made=new Map();
for(let n=1;n<=40;n++){
  let L;
  if(HAND[n]){L=auto(JSON.parse(JSON.stringify(HAND[n])));if(n===1)L.les=P.pinAll(L.sol);const full=P.ink(L.sol);L.sol=G.trim(L,L.sol,600);const ink=P.ink(L.sol);L.par=L.par||G.parFor(ink);L.ink=L.ink||Math.max(L.par+40,Math.ceil((full+8)*1.8/5)*5);L.bump=L.bump!=null?L.bump:L.sol.b.length;L.sol=P.pinAll(L.sol);L.pins=L.pins||2*L.sol.s.length+2}
  else{const c=CFG(n);for(let k=0;;k++){L=G.make('canyon-'+n+'-'+k,{...c,trim:600});if(L&&(!c.ok||c.ok(L))&&robust(L))break;if(k>200)throw new Error('no canyon '+n)}made.set(n,true)}
  L.area=Math.floor((n-1)/8);
  out.push(L);
}
// within each area, made canyons go easiest first (hand-made ones keep their place)
for(let a=0;a<5;a++){const ns=[];for(let n=a*8+1;n<=a*8+8;n++)if(made.has(n))ns.push(n);
  const Ls=ns.map(n=>out[n-1]).sort((x,y)=>HAND.score(x,P)-HAND.score(y,P));ns.forEach((n,i)=>out[n-1]=Ls[i])}
out.forEach((L,i)=>{const n=i+1;
  const ok=robust(L),empty=P.sim(L,{s:[],b:[]}).won;
  if(!ok||empty)console.log('CHECK canyon',n,'robust',ok,'empty wins',empty);
  const sim=P.sim(L,L.sol);
  console.log(n,HAND[n]?'hand':'made','score',Math.round(HAND.score(L,P)),'ink',Math.round(P.ink(L.sol)),'par',L.par,'max',L.ink,'bells',sim.rung+'/'+sim.bells,'chutes',L.chutes.length,'nd',(L.nd||[]).length,'bump',L.bump,'gate',(L.gates||[]).length,'spin',(L.spin||[]).length);
});
const keep=L=>{const o={};for(const k of['colors','open','chutes','cups','bells','rocks','walls','gates','spin','pads','nd','par','ink','bump','pins','sol','les','area'])if(L[k]!=null&&!(Array.isArray(L[k])&&!L[k].length))o[k]=L[k];return o};
const js='/* The 40 canyons, made by tools/freeze.js (do not edit by hand). Each keeps one drawing that works (sol), used for hints. */\n'+
  'const AREAS='+JSON.stringify(AREAS)+';\n'+
  'const LEVELS=[\n'+out.map(L=>JSON.stringify(keep(L))).join(',\n')+'\n];\n'+
  "if(typeof module!=='undefined')module.exports={AREAS,LEVELS};\n";
fs.writeFileSync(path.join(__dirname,'../js/levels.js'),js);console.log('wrote js/levels.js');
