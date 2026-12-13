import M from './vendor/matter.js';
import {levelData} from './levels.js';
const {Engine,Bodies,Body,Composite,Constraint,Vector,Query}=M;
export const STEP=1/120;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export class WobbleGame{
 constructor(){this.state='idle';this.events=[];this.heroIndex=0;}
 emit(type,more={}){this.events.push({type,...more});}
 drain(){return this.events.splice(0);}
 add(body,meta){body.game=meta;Composite.add(this.engine.world,body);return body;}
 rect(d,meta={},extra={}){return this.add(Bodies.rectangle(d.x,d.y,d.w,d.h,{friction:.65,restitution:.02,chamfer:{radius:Math.min(5,d.h/4)},...extra,angle:d.angle||0}),{...d,...meta});}
 load(id=0,hero=0){if(this.engine)Engine.clear(this.engine);this.level=levelData(id);this.heroIndex=hero;this.engine=Engine.create({positionIterations:8,velocityIterations:6,constraintIterations:6,enableSleeping:false});this.engine.gravity.y=1;this.engine.gravity.scale=.001;
  this.events=[];this.settled=false;this.inv=.4;this.state='playing';this.clock=0;this.time=0;this.deaths=0;this.collected=new Set();this.checkpoint=-1;this.checkpointPulse=0;this.oops=0;this.jumpBuffer=0;this.jumpCD=0;this.grabCD=0;this.groundAge=0;this.grounded=false;this.facing=1;this.input={x:0,y:0};this.jumpCount=0;this.grab=null;this.links={};this.terrain=[];this.items=[];this.ropes=[];this.bridges=[];this.plates=[];this.levers=[];this.movers=[];this.hazards=[];this.springs=[];this.fans=[];this.pulleys=[];this.worldBodies=[];
  for(const d of this.level.terrain)this.terrain.push(this.rect(d,{type:'terrain'},{isStatic:true}));
  for(const d of this.level.props)this.makeProp(d);
  for(const d of this.level.mechanisms)this.makeMechanism(d);
  for(const d of this.level.hazards){const b=d.type==='saw'?this.add(Bodies.circle(d.x,d.y,d.r,{isStatic:true,isSensor:true}),d):this.rect(d,{}, {isStatic:true,isSensor:true});this.hazards.push({data:d,body:b});}
  this.makeHero(this.level.spawn.x,this.level.spawn.y);this.snapshot=this.capture(this.level.spawn);this.emit('start');return this;
 }
 makeProp(d){if(d.type==='cart'){const chassis=this.rect(d,{type:'cart'}, {mass:d.mass||3,friction:.12});const wheels=[];for(const side of [-1,1]){const wheel=this.add(Bodies.circle(d.x+side*d.w*.32,d.y+15,13,{mass:.4,friction:.92,restitution:.02}),{type:'wheel',cart:d.id});const joint=Constraint.create({bodyA:chassis,pointA:{x:side*d.w*.32,y:15},bodyB:wheel,length:0,stiffness:.9});Composite.add(this.engine.world,joint);wheels.push(wheel);}
   // The cart has a low tray so its cargo can genuinely ride on the chassis.
   const group=Body.nextGroup(true);chassis.collisionFilter.group=group;wheels.forEach(w=>w.collisionFilter.group=group);
   for(const side of [-1,1]){const rail=this.rect({x:d.x+side*(d.w/2-2),y:d.y-18,w:8,h:37},{type:'cartSide',cart:d.id},{mass:.12,collisionFilter:{group}});for(const q of [-7,7])Composite.add(this.engine.world,Constraint.create({bodyA:chassis,pointA:{x:side*(d.w/2-2),y:-18+q},bodyB:rail,pointB:{x:0,y:q},length:0,stiffness:.95,damping:.1}));this.items.push(rail);}this.items.push(chassis,...wheels);return;
  }
  if(d.type==='seesaw'){const b=this.rect(d,{}, {mass:d.mass||8,friction:.8});Composite.add(this.engine.world,Constraint.create({bodyA:b,pointA:{x:0,y:0},pointB:{x:d.x,y:d.y},length:0,stiffness:1}));this.items.push(b);return;}
  const b=d.type==='ball'?this.add(Bodies.circle(d.x,d.y,d.w/2,{mass:d.mass||2,friction:.5}),d):this.rect(d,{}, {mass:d.mass||2.6});this.items.push(b);
 }
 makeMechanism(d){if(d.type==='rope'){const bob=this.add(Bodies.circle(d.x+Math.sin(d.angle||0)*d.length,d.y+Math.cos(d.angle||0)*d.length,10,{mass:.3,frictionAir:.001,collisionFilter:{mask:0}}),{type:'rope',id:d.id});const joint=Constraint.create({pointA:{x:d.x,y:d.y},bodyB:bob,length:d.length,stiffness:.95,damping:.015});Composite.add(this.engine.world,joint);Body.setStatic(bob,true);this.ropes.push({data:d,bob,joint,awake:false});return;}
  if(d.type==='bridge'){const n=Math.ceil((d.b-d.a)/62),length=(d.b-d.a)/n,planks=[];let previous=null;for(let i=0;i<n;i++){const b=this.rect({x:d.a+(i+.5)*length,y:d.y,w:length-3,h:17},{type:'bridge',id:d.id},{mass:.85,friction:.9});const c=Constraint.create({bodyA:previous||undefined,pointA:previous?{x:length/2,y:0}:{x:d.a,y:d.y},bodyB:b,pointB:{x:-length/2,y:0},length:3,stiffness:.95,damping:.12});Composite.add(this.engine.world,c);planks.push(b);previous=b;}Composite.add(this.engine.world,Constraint.create({bodyA:previous,pointA:{x:length/2,y:0},pointB:{x:d.b,y:d.y},length:3,stiffness:.95,damping:.12}));this.items.push(...planks);this.bridges.push({data:d,planks});return;}
  if(d.type==='pulley'){const a=this.rect({x:d.x,y:d.y,w:d.w,h:20},{type:'pulley',id:d.id},{mass:d.massA||3,inertia:Infinity,friction:.9});const b=this.rect({x:d.x2,y:d.y2,w:d.w,h:24},{type:'weight',id:d.id},{mass:d.massB||15,inertia:Infinity,friction:.9});this.pulleys.push({data:d,a,b,q:0});this.items.push(a,b);return;}
  if(d.type==='plate'){this.plates.push({data:d,active:false,hold:0});return;}
  if(d.type==='lever'){this.levers.push({data:d,active:false});return;}
  if(d.type==='spring'){this.springs.push({data:d,cool:0});return;}
  if(d.type==='fan'){this.fans.push({data:d});return;}
  if(['lift','gate'].includes(d.type)){const body=this.rect(d,{}, {isStatic:true,friction:.95});this.movers.push({data:d,body,open:0,phase:0});}
 }
 makeHero(x,floor){if(this.hero){this.release();for(const c of this.hero.joints)Composite.remove(this.engine.world,c);for(const b of this.hero.parts)Composite.remove(this.engine.world,b);Engine.clear(this.engine);}
  const group=Body.nextGroup(true),parts=[],joints=[];const part=(name,shape,x,y,w,h,mass,collide=true)=>{const opts={mass,friction:.5,frictionAir:.012,restitution:.04,collisionFilter:{group,category:2,mask:collide?0xFFFFFFFF:0}};const b=this.add(shape==='circle'?Bodies.circle(x,y,w,opts):Bodies.rectangle(x,y,w,h,{...opts,chamfer:{radius:Math.min(4,w/2)}}),{type:'hero',part:name});parts.push(b);return b;};
  const torso=part('torso','rect',x,floor-48,26,40,2),head=part('head','circle',x,floor-83,17,0,.7);
  const join=(a,pa,b,pb,len=0)=>{const j=Constraint.create({bodyA:a,pointA:pa,bodyB:b,pointB:pb,length:len,stiffness:.9,damping:.14});joints.push(j);Composite.add(this.engine.world,j);return j;};
  join(torso,{x:0,y:-20},head,{x:0,y:17},1);const limbs=[];
  for(const side of [-1,1]){const thigh=part('thigh','rect',x+side*7,floor-20,8,22,.35),shin=part('shin','rect',x+side*7,floor-1,9,21,.4);join(torso,{x:side*7,y:18},thigh,{x:0,y:-10});join(thigh,{x:0,y:10},shin,{x:0,y:-10});
   const arm=part('arm','rect',x+side*20,floor-46,8,21,.18,false),forearm=part('forearm','rect',x+side*24,floor-28,8,20,.18,false);join(torso,{x:side*13,y:-12},arm,{x:0,y:-10});join(arm,{x:0,y:10},forearm,{x:0,y:-10});limbs.push({side,thigh,shin,arm,forearm});}
  this.hero={torso,head,parts,joints,limbs};this.grounded=false;this.groundAge=.2;this.jumpCD=.2;this.jumpBuffer=0;
 }
 setInput(x,y=0){this.input={x:clamp(x,-1,1),y:clamp(y,-1,1)};if(x)this.facing=Math.sign(x);}
 jump(){if(this.state!=='playing')return;if(this.grab){this.release();for(const b of this.hero.parts)Body.setVelocity(b,{x:b.velocity.x,y:Math.max(-14,Math.min(-8.8,b.velocity.y-1.5))});this.jumpCD=.28;this.emit('jump');return;}this.jumpBuffer=.16;}
 nearest(){if(!this.hero)return null;const p=this.hero.torso.position;let nearest=null,best=Infinity;for(const l of this.levers){const n=dist(p,l.data);if(n<85&&n<best){best=n;nearest={type:'lever',ref:l};}}
  if(nearest)return nearest;
  for(const r of this.ropes){const n=dist(p,r.bob.position);if(n<105&&n<best){best=n;nearest={type:'rope',ref:r,body:r.bob};}}
  for(const b of this.items){if(!['crate','cart','ball','seesaw'].includes(b.game.type))continue;const n=Math.max(0,dist(p,b.position)-(b.game.w||50)*.35);if(n<82&&n<best){best=n;nearest={type:b.game.type,body:b};}}
  return nearest;
 }
 grabToggle(){if(this.state!=='playing'||this.grabCD>0)return;if(this.grab){this.release();return;}const n=this.nearest();if(!n){this.emit('nothing');return;}if(n.type==='lever'){n.ref.active=!n.ref.active;this.emit('lever',{active:n.ref.active});return;}
  if(n.type==='rope'){Body.setStatic(n.body,false);n.ref.awake=true;}const p=this.hero.torso.position,body=n.body,length=clamp(dist(p,body.position)-12,18,65),joint=Constraint.create({bodyA:this.hero.torso,pointA:{x:0,y:-10},bodyB:body,length,stiffness:.12,damping:.18});Composite.add(this.engine.world,joint);this.grab={...n,joint};this.emit('grab',{kind:n.type});
 }
 release(){if(!this.grab)return;Composite.remove(this.engine.world,this.grab.joint);this.grab=null;this.grabCD=.25;this.emit('release');}
 pause(){if(['playing','oops'].includes(this.state)){this.resumeState=this.state;this.state='paused';this.setInput(0);}}
 resume(){if(this.state==='paused')this.state=this.resumeState;}
 capture(spawn){return{spawn:{...spawn},clock:this.clock,bodies:this.items.concat(this.ropes.map(r=>r.bob)).map(b=>({body:b,x:b.position.x,y:b.position.y,angle:b.angle})),levers:this.levers.map(l=>l.active),ropes:this.ropes.map(r=>({length:r.joint.length,awake:r.awake})),pulleys:this.pulleys.map(p=>p.q),movers:this.movers.map(m=>({phase:m.phase,open:m.open,x:m.body.position.x,y:m.body.position.y}))};}
 respawn(){const s=this.snapshot;this.release();this.clock=s.clock;for(const p of s.bodies){Body.setPosition(p.body,{x:p.x,y:p.y});Body.setAngle(p.body,p.angle);Body.setVelocity(p.body,{x:0,y:0});Body.setAngularVelocity(p.body,0);}this.levers.forEach((l,i)=>l.active=s.levers[i]);this.ropes.forEach((r,i)=>{r.joint.length=s.ropes[i].length;r.awake=s.ropes[i].awake;Body.setStatic(r.bob,!r.awake);});this.pulleys.forEach((p,i)=>p.q=s.pulleys[i]);this.plates.forEach(p=>{p.active=false;p.hold=0;});this.movers.forEach((m,i)=>{const v=s.movers[i];m.phase=v.phase;m.open=v.open;Body.setPosition(m.body,{x:v.x,y:v.y});Body.setVelocity(m.body,{x:0,y:0});});this.springs.forEach(s=>s.cool=0);this.makeHero(s.spawn.x,s.spawn.y);this.state='playing';this.inv=1;this.emit('respawn');}
 die(reason='bonk'){if(this.state!=='playing'||this.inv>0)return;this.state='oops';this.release();this.deaths++;this.oops=.85;this.setInput(0);for(const b of this.hero.parts)Body.setAngularVelocity(b,(b.id%2?.12:-.12));this.emit('hit',{reason});}
 resetCheckpoint(){if(this.state==='playing'){this.deaths++;this.respawn();}}
 updateLinks(dt){this.links={};const bodies=this.hero.parts.concat(this.items);for(const p of this.plates){const d=p.data;const weight=bodies.some(b=>!b.isSensor&&(!d.accept||b.game.type===d.accept)&&b.game.type!=='wheel'&&Math.abs(b.position.x-d.x)<d.w/2+12&&b.bounds.max.y>=d.y-(d.zone||18)&&b.bounds.min.y<d.y+12&&b.position.y<d.y+20);p.hold=weight?.5:Math.max(0,p.hold-dt);const active=p.hold>0;if(active&&!p.active)this.emit('lever');p.active=active;this.links[d.link]=(this.links[d.link]||false)||active;}for(const l of this.levers)this.links[l.data.link]=(this.links[l.data.link]||false)||l.active;
 }
 animateMechanisms(dt){this.updateLinks(dt);const feet=this.hero.torso.position.y+49;for(const b of this.movers.filter(m=>m.data.type==='lift').map(m=>m.body).concat(this.pulleys.map(p=>p.a)))b.collisionFilter.mask=feet<=b.bounds.min.y+14?0xFFFFFFFF:0xFFFFFFFD;
  for(const m of this.movers){const d=m.data;if(d.type==='gate'){const want=d.links.every(k=>this.links[k])?1:0;m.open+=(want-m.open)*Math.min(1,dt*4);Body.setPosition(m.body,{x:d.x,y:d.y-m.open*(d.h+55)},true);}else{if(!d.link||this.links[d.link])m.phase+=dt;const q=d.axis==='x'?Math.sin(m.phase*d.speed+(d.phase||0))*d.range:-(.5-.5*Math.cos(m.phase*d.speed+(d.phase||0)))*d.range;Body.setPosition(m.body,{x:d.x+(d.axis==='x'?q:0),y:d.y+(d.axis==='y'?q:0)},true);}}
  for(const h of this.hazards){const d=h.data;let x=d.x,y=d.y;if(d.type==='saw'){const q=Math.sin(this.clock*d.speed+(d.phase||0))*d.range;if(d.axis==='x')x+=q;else y+=q;}else{const cycle=(Math.sin(this.clock*d.speed+(d.phase||0))+1)/2;y+=Math.pow(cycle,3)*d.range;}Body.setPosition(h.body,{x,y},true);}
  for(const b of this.items)if(b.game.type==='seesaw'&&Math.abs(b.angle)>.34){Body.setAngle(b,clamp(b.angle,-.34,.34));Body.setAngularVelocity(b,0);}
  for(const p of this.pulleys)if(p.data.link&&!this.links[p.data.link]){Body.setPosition(p.a,{x:p.data.x,y:p.data.y});Body.setPosition(p.b,{x:p.data.x2,y:p.data.y2});Body.setVelocity(p.a,{x:0,y:0});Body.setVelocity(p.b,{x:0,y:0});p.q=0;}
 }
 solvePulleys(){for(const p of this.pulleys){const d=p.data;if(d.link&&!this.links[d.link])continue;const va=p.a.velocity.y,vb=p.b.velocity.y,v=clamp((p.a.mass*va-p.b.mass*vb)/(p.a.mass+p.b.mass),-1.35,1.35),q=clamp(((p.a.position.y-d.y)-(p.b.position.y-d.y2))/2,-d.travel,d.travel);p.q=q;Body.setPosition(p.a,{x:d.x,y:d.y+q});Body.setPosition(p.b,{x:d.x2,y:d.y2-q});Body.setVelocity(p.a,{x:0,y:Math.abs(q)>=d.travel?0:v});Body.setVelocity(p.b,{x:0,y:Math.abs(q)>=d.travel?0:-v});}}
 driveHero(dt){const h=this.hero,t=h.torso,input=this.input.x;this.groundAge=this.grounded?0:this.groundAge+dt;this.jumpCD=Math.max(0,this.jumpCD-dt);this.jumpBuffer=Math.max(0,this.jumpBuffer-dt);
  if(this.jumpBuffer>0&&this.groundAge<.12&&this.jumpCD<=0){for(const b of h.parts)Body.setVelocity(b,{x:b.velocity.x,y:-10.8});this.jumpBuffer=0;this.jumpCD=.3;this.groundAge=.2;this.grounded=false;this.jumpCount++;this.emit('jump');}
  if(this.grab?.type==='rope'){const r=this.grab.ref;r.joint.length=clamp(r.joint.length+this.input.y*85*dt,55,r.data.length+30);Body.applyForce(t,t.position,{x:input*.0015*t.mass,y:0});}else{
   const ride=this.grounded?(this.supportVelocity||0):0,target=input*4.5+ride;for(const b of h.parts){const diff=clamp(target-b.velocity.x,-7,7);Body.applyForce(b,b.position,{x:diff*.0007*b.mass,y:0});b.friction=input?.07:.65;}if(!input&&this.grounded)for(const b of h.parts)Body.setVelocity(b,{x:ride+(b.velocity.x-ride)*Math.pow(.88,dt*60),y:b.velocity.y});
  }
  if(this.grounded&&Number.isFinite(this.floorY)){const support=clamp((this.floorY-54-t.position.y)*.00055-t.velocity.y*.003,-.008,.004);Body.applyForce(t,t.position,{x:0,y:support*t.mass});}
  const rate=dt*60,lean=input*.11;Body.setAngularVelocity(t,clamp(t.angularVelocity*(1-.17*rate)-(angle(t.angle)-lean)*.045*rate,-.13,.13));Body.setAngularVelocity(h.head,clamp(h.head.angularVelocity*.83-angle(h.head.angle-t.angle*.5)*.05,-.2,.2));
  for(const l of h.limbs){const phase=this.clock*10+l.side*Math.PI,walk=this.grounded&&input?Math.sin(phase)*.5*input:0,thigh=walk+(this.grounded?0:-.22*l.side),shin=-walk*.45;for(const [b,target]of [[l.thigh,thigh],[l.shin,shin],[l.arm,-walk*.7+input*.12],[l.forearm,walk*.2]])Body.setAngularVelocity(b,clamp(b.angularVelocity*.75-angle(b.angle-target-t.angle*.3)*.12,-.28,.28));}
  for(const fan of this.fans){const d=fan.data,p=t.position;if(Math.abs(p.x-d.x)<d.w/2&&p.y<d.y&&p.y>d.y-d.h)for(const b of h.parts)Body.applyForce(b,b.position,{x:d.dir==='right'?d.power*b.mass:0,y:d.dir==='up'?-d.power*b.mass:0});}
  for(const s of this.springs){s.cool=Math.max(0,s.cool-dt);if(!s.cool&&Math.abs(t.position.x-s.data.x)<s.data.w/2+12&&Math.abs(t.position.y+50-s.data.y)<36){for(const b of h.parts)Body.setVelocity(b,{x:b.velocity.x,y:-s.data.power});s.cool=.5;this.jumpCD=.3;this.emit('spring');}}
  for(const cart of this.items.filter(b=>b.game.type==='cart'))if(input&&Math.abs(t.position.x-cart.position.x)<cart.game.w*.6&&Math.abs(t.position.y+50-cart.position.y)<40){Body.applyForce(cart,cart.position,{x:input*.0015*cart.mass,y:0});}
 }
 detectGround(){const ids=new Set(this.hero.parts.map(b=>b.id));this.grounded=false;this.supportVelocity=0;for(const p of this.engine.pairs.list){if(!p.isActive||p.isSensor)continue;const a=p.bodyA,b=p.bodyB;if(ids.has(a.id)===ids.has(b.id))continue;const own=ids.has(a.id)?a:b,other=own===a?b:a;if(Math.abs(p.collision.normal.y)>.5&&other.position.y>own.position.y&&['torso','shin','thigh'].includes(own.game.part)){this.grounded=true;this.floorY=Math.min(...p.collision.supports.filter(Boolean).map(v=>v.y));this.supportVelocity=other.velocity.x;break;}}}
 tick(dt=STEP){if(!['playing','oops'].includes(this.state))return;dt=Math.min(.025,dt);this.clock+=dt;this.time+=dt;this.inv=Math.max(0,(this.inv||0)-dt);this.grabCD=Math.max(0,(this.grabCD||0)-dt);this.checkpointPulse=Math.max(0,this.checkpointPulse-dt);this.animateMechanisms(dt);if(this.state==='playing')this.driveHero(dt);const wasGrounded=this.grounded,fallVelocity=this.hero.torso.velocity.y;Engine.update(this.engine,dt*1000);this.solvePulleys();this.detectGround();if(!wasGrounded&&this.grounded&&fallVelocity>2)this.emit('land');
  if(this.state==='oops'){this.oops-=dt;if(this.oops<=0)this.respawn();return;}
  const pos=this.hero.torso.position;if(pos.y>1150||pos.x< -180||pos.x>this.level.width+180){this.die('splash');return;}
  if(this.inv<=0)for(const h of this.hazards)if(Query.collides(h.body,[this.hero.torso,this.hero.head]).length){this.die(h.data.type);return;}
  this.level.stars.forEach((s,i)=>{if(!this.collected.has(i)&&dist(this.hero.head.position,s)<65){this.collected.add(i);this.emit('star',{x:s.x,y:s.y});}});
  this.level.checkpoints.forEach((c,i)=>{if(i>this.checkpoint&&Math.abs(c.x-pos.x)<55&&Math.abs(c.y-pos.y)<110){this.checkpoint=i;this.snapshot=this.capture(c);this.checkpointPulse=1.5;this.emit('checkpoint');}});
  if(Math.abs(pos.x-this.level.exit.x)<70&&Math.abs(pos.y-this.level.exit.y)<115){this.state='won';this.release();this.setInput(0);this.emit('win');}
 }
 get progress(){return clamp(this.hero?.torso.position.x/this.level.width||0,0,1);}
 get stars(){return this.state==='won'?1+(this.collected.size===3?1:0)+(this.deaths===0?1:0):0;}
}
