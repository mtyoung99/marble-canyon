/* Re-tunes the 40 canyons in js/levels.js without changing them: shortens each kept drawing as far as it still
   works with a real finger, sets the green ink mark from it, and gives every line of it a nail.
   Use this instead of freeze.js when only the marks should change (freeze.js re-makes the canyons).
   node tools/retune.js */
const fs=require('fs'),path=require('path');
const P=require('../js/phys.js'),G=require('../js/gen.js'),{AREAS,LEVELS}=require('../js/levels.js');
const R=G.rng(4242);
// the wobble check of the tests, done 40 times: at least 38 must work
function wobbly(L,D){let good=0;for(let k=0;k<40;k++){const J={pin:D.pin,s:D.s.map(s=>s.map(v=>v+(R()-.5)*.8)),b:D.b.map(b=>[b[0]+(R()-.5)*.6,b[1]+(R()-.5)*.6,b[2]+(R()-.5)*.03])};if(P.sim(L,J).won)good++}return good}
// node tools/retune.js pins: only re-place the nails (two in each line) and the nail counts
const PINS_ONLY=process.argv[2]==='pins';
LEVELS.forEach((L,i)=>{
  if(PINS_ONLY){L.sol=P.pinAll(L.sol);if(L.les)L.les=P.pinAll(L.les);L.pins=2*L.sol.s.length+2;return}
  const n=i+1,full={s:L.sol.s,b:L.sol.b},fullInk=P.ink(full);
  if(n===1&&!L.les)L.les=P.pinAll(full);
  let best=null;
  // first with a big wobble (moved and turned like a real finger); if nothing shorter holds up to that, a smaller one
  for(const[seed,amp]of[[7,1],[11,1],[13,1],[17,1],[19,.4],[23,.4],[29,.15],[31,.15]]){if(best&&amp<1)break;const T=P.pinAll(G.trim(L,full,600,seed,amp));const r=P.sim(L,T);if(!r.won||r.rung<P.sim(L,full).rung||wobbly(L,T)<38)continue;if(!best||P.ink(T)<P.ink(best))best=T}
  if(!best)best=P.pinAll(full);
  L.sol=best;const ink=P.ink(best);
  if(n!==17)L.par=Math.min(L.par,G.parFor(ink));
  L.ink=Math.max(L.ink,L.par+30);L.pins=2*best.s.length+2;
  console.log(n,'ink',Math.round(fullInk),'->',Math.round(ink),'par',L.par,'max',L.ink,'nails',L.pins);
});
const keep=L=>{const o={};for(const k of['colors','open','chutes','cups','bells','rocks','walls','gates','spin','pads','nd','par','ink','bump','pins','sol','les','area'])if(L[k]!=null&&!(Array.isArray(L[k])&&!L[k].length))o[k]=L[k];return o};
const js='/* The 40 canyons, made by tools/freeze.js and re-tuned by tools/retune.js (do not edit by hand). Each keeps one drawing that works (sol), used for hints. */\n'+
  'const AREAS='+JSON.stringify(AREAS)+';\n'+
  'const LEVELS=[\n'+LEVELS.map(L=>JSON.stringify(keep(L))).join(',\n')+'\n];\n'+
  "if(typeof module!=='undefined')module.exports={AREAS,LEVELS};\n";
fs.writeFileSync(path.join(__dirname,'../js/levels.js'),js);console.log('wrote js/levels.js');
