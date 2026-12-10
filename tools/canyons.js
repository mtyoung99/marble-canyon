/* The hand-made canyons (by number) and the settings for the made ones. Used by tools/freeze.js.
   A pot with auto:k is placed where chute k's marbles fall with the kept drawing (sol). */
const C={
  // the lesson canyon: one ramp
  1:{chutes:[{x:14,y:12,vx:20,n:3}],cups:[{auto:1,y:128,w:14,need:3}],sol:{s:[[8,90,56,112]],b:[]}},
  // the first bumper: the pot sits higher than the chute, only a bounce gets there
  17:{chutes:[{x:36,y:74,vx:-8,n:3}],cups:[{x:80,y:60,w:14,need:3}],rocks:[[102,70,68,70,70,76,102,77],[-2,118,22,118,26,124,-2,126]],
    bells:[{x:64.9,y:39.9}],sol:{s:[],b:[[31.75,110,-1.31]]},bump:1,par:20,ink:60},
};
// settings for the canyons the maker builds, by number
C.CFG=n=>{
  if(n<=8)return{strokes:[1,n<5?1:2],bells:[1,2],rocks:[n<3?0:1,2]};
  if(n<=16)return{strokes:[1,2],bells:[1,2],rocks:[1,3],nd:1};
  if(n<=24)return{strokes:[1,2],bells:[1,2],rocks:[1,2],bump:1,nd:n>20?1:0,ok:L=>L.bump>0};
  if(n<=32)return{chutes:2,colors:true,strokes:[1,n<27?1:2],bells:[1,2],rocks:[1,2],nd:n>29?1:0};
  if(n<=36)return{strokes:[1,2],bells:[1,2],rocks:[1,2],gate:n%2,spin:1-n%2,nd:n>34?1:0};
  return{strokes:[1,2],bells:[1,2],rocks:[1,3],gate:n%2,spin:1,nd:1,chutes:n>38?2:1,colors:n>38};
};
// how hard a made canyon looks, to put each area's canyons in order
C.score=(L,P)=>P.ink(L.sol)+18*L.sol.s.length+20*L.sol.b.length+25*(L.chutes.length-1)+6*(L.rocks||[]).length+12*(L.nd||[]).length+15*(L.spin||[]).length+15*(L.gates||[]).length;
module.exports=C;
