const integer=(v,max=1e8)=>Math.max(0,Math.min(max,Math.floor(Number(v)||0)));
export function cleanSave(v={}){v=v&&typeof v==='object'?v:{};return{version:1,hero:v.hero===1?1:0,muted:!!v.muted,motion:v.motion!==false,tutorial:!!v.tutorial,stars:Array.from({length:24},(_,i)=>integer(v.stars?.[i],3)),times:Array.from({length:24},(_,i)=>{const t=Number(v.times?.[i]);return Number.isFinite(t)&&t>0?Math.min(1e5,t):null;})};}
export function unlocked(s,id){return id===0||s.stars[id-1]>0;}
export function nextLevel(s){const i=s.stars.findIndex(n=>!n);return i<0?23:i;}
export function settle(s,g){if(g.state!=='won'||g.settled)return null;g.settled=true;const id=g.level.id,previous=s.times[id],newBest=previous===null||g.time<previous;s.stars[id]=Math.max(s.stars[id],g.stars);if(newBest)s.times[id]=+g.time.toFixed(2);return{stars:g.stars,newBest,previous};}
