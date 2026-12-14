/* Small helpers and saved settings shared by every screen. */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=x=>Number(x).toLocaleString('en-US');
const plural=(n,w,ws)=>num(n)+' '+(n===1?w:(ws||w+'s'));
const gid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const today=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function shiftDay(d,k){const[y,m,dd]=d.split('-').map(Number);return today(new Date(y,m-1,dd+k))}
const dur=s=>{s=Math.max(0,Math.round(s));if(s<60)return s+'s';const m=Math.floor(s/60);if(m<60)return m+'m '+String(s%60).padStart(2,'0')+'s';return Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m'};

/* ---------- options ---------- */
// look: style of the canyon, how the marbles look, shapes on coloured marbles (so colour never matters alone)
let OPT=Object.assign({style:'canyon',look:'glass',shapes:true,bg:'',bgmove:true},store.get('mc-style-v1',{}));
// sound: effects, music, rolling sounds, volume
let SO=Object.assign({sfx:true,music:true,roll:true,vol:.6,mute:false},store.get('mc-sound-v1',{}));
// play: vibration, slow motion, last paths, lessons and tips seen
let PLAY=Object.assign({vib:true,slow:false,trail:true,seenTut:false,tips:{}},store.get('mc-play-v1',{}));
const saveOPT=()=>store.set('mc-style-v1',OPT),saveSO=()=>store.set('mc-sound-v1',SO),savePLAY=()=>store.set('mc-play-v1',PLAY);

/* How big the phone's text setting makes text (1 = normal). */
function textScale(){
  const s=document.createElement('span');s.textContent='0';s.style.cssText='position:absolute;visibility:hidden;font:100px/1 Outfit,system-ui,sans-serif;white-space:nowrap';
  document.body.appendChild(s);const h=s.getBoundingClientRect().height;s.remove();
  return Math.max(1,Math.min(2.5,h/100||1));
}
function buzz(ms){if(!PLAY.vib)return;try{if(window.MarbleApp&&window.MarbleApp.vibrate)window.MarbleApp.vibrate(ms);else if(navigator.vibrate)navigator.vibrate(ms)}catch(e){}}
