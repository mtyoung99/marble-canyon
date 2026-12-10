/* Lesson and tip text: short, and each tip shows only once. */
const COACH={
  draw:'Draw a ramp with your finger',
  trace:'Trace the dotted ramp with your finger',
  play:'Tap Play to let the marbles roll',
  nail:'Tap your line to nail it, or it will fall',
  nail2:'One nail lets it swing. Add a second to hold it still',
  band:'Drag to stretch a rubber band. Marbles bounce off it',
  nails0:'No nails left. Tap a nail to take it out',
  again:'Change your track and try again',
  stuck:'Stuck? Hint shows a ramp that works',
  shop:'Draw track, add bells, pots and bumpers, then tap Play',
  // the first time something new shows up
  tips:[
    {key:'bell',has:L=>(L.bells||[]).length&&!(L.gates||[]).length,text:'Ring every bell on the way for a bonus'},
    {key:'ink',has:(L,n)=>n>=4,text:'Use less ink than the green mark for a bonus'},
    {key:'nd',has:L=>(L.nd||[]).length,text:'No drawing on cactus'},
    {key:'bump',has:L=>L.bump>0,text:'Tap the bumper button, then tap the canyon'},
    {key:'two',has:L=>(L.chutes||[]).length>1&&!L.colors,text:'Two chutes this time'},
    {key:'colors',has:L=>L.colors,text:'Each marble goes to the pot with its colour'},
    {key:'gate',has:L=>(L.gates||[]).length,text:'Ring the bell to open its gate'},
    {key:'spin',has:L=>(L.spin||[]).length,text:'Windmills never stop turning'}]
};
