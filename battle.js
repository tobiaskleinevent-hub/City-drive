// A separate scene shares the player rig and camera with the valley.
function createBattle(){
 const world=new T.Scene(),player=hero.position,clamp=T.MathUtils.clamp
 const types=[
 // name, life, pace, range, warning, damage, cooldown, essence
 ['Sintelhond',40,2.4,2.9,.68,10,1.65,0xff6531],
 ['Dwaaloog',48,1.3,9,.96,8,2.3,0x68faff],
 ['Grafkolos',96,1.15,3.3,1.28,21,2.45,0xffba39],
 ['Nachtraaf',56,2,5,.88,12,2,0xec6fff],
 ['Gifzwam',64,1.52,6,1.07,7,3.2,0x92ff57],
 ['Vorstkoning',80,1.75,7,1.14,11,2.7,0x808fff]]
 let saved=null,hp=100,wave=0,kills=0,strength=0,wait=0,immune=0,toast=0,bag=[],foes=[],built=false
 const stat=$('purse'),panel=$('defeat')
 const pool=[],shots=[],fires=[]
 function ring(parent,r,width,c,y=.03,alpha=1){
 let mesh=new T.Mesh(new T.RingGeometry(r-width,r,96),new T.MeshBasicMaterial({color:c,transparent:true,opacity:alpha,depthWrite:false,side:T.DoubleSide}))
 mesh.rotation.x=-P/2;mesh.position.y=y;parent.add(mesh);return mesh}
 function decorate(){
 built=true
 world.fog=new T.FogExp2(0x51358d,.029)
 const moon=new T.DirectionalLight(0xffdfde,2.35)
 moon.position.set(-8,17,5)
 world.add(moon,new T.HemisphereLight(0xcfcaff,0x764d91,1.7))
 const dome=sky.clone();dome.material=sky.material.clone();world.add(dome)
 dome.onBeforeRender=()=>{dome.material.uniforms.time.value=t}
 cyl(0,-.55,0,14.4,14.4,1.1,0x81769e,road,96)
 for(let r of [2.7,3,6.85,7,11.8,12,12.95])ring(world,r,r===12.95?.17:.045,r>12?0x54faff:0xffcc79,.018,.82)
 for(let j=0;j<32;j++){
 let a=j*tau/32,s=sin(a),c=cos(a)
 box(2*s,.023,2*c,.085,.014,j%4?1.18:3.85,gold,lit,0,a)
 box(11.45*s,.023,11.45*c,.35,.015,.35,0x7be6ff,lit,0,a+.785)
 box(13.9*s,.38,13.9*c,2.76,.82,1.12,slate,wall,0,a)
 box(13.9*s,.83,13.9*c,2.78,.11,1.18,edge,wall,0,a)
 if(j%2){
 let x=s*13.53,z=c*13.53
 cyl(x,1.32,z,.16,.36,1.18,roof,wall)
 cyl(x,1.93,z,.52,.24,.42,brass)
 for(let q=-1;q<=1;q++)orb(x+.17*q,2.32,z,.165,.49-.13*Math.abs(q),.155,0xff9926,lit,-q*.4)
 let flame=glow(x,2.36,z,4.7,0xff5d0c);world.add(flame);fires.push(flame)
 }else{
 let x=s*17.8,z=c*17.8,h=j%4?7:10
 cyl(x,h*.5-1,z,.84,1.08,h+2,slate,wall,10)
 for(let y of [1,1.36,h-1.6,h-1.25,h])cyl(x,y,z,1.08,1.08,.22,edge,wall)
 cyl(x,h+1.79,z,0,1.26,3.5,roof,tile,10)
 orb(x,h+3.6,z,.16,.29,.16,gold,lit)
 box(16.7*s,4.1,16.7*c,1.36,3.9,.09,j%4?0x4c1a8b:0x9e123d,solid,0,a)
 for(let q of [-1,1])box(16.6*s+.61*c*q,4.1,16.6*c-.61*s*q,.045,3.85,.06,gold,lit,0,a)
 box(16.59*s,4.28,16.59*c,.72,.72,.06,gold,lit,.785,a)
 let b=a+P/16
 for(let k=0;k<=12;k++){
 let angle=k*P/12,u=3.52*cos(angle)
 box(17.46*sin(b)+u*cos(b),4.3+3.52*sin(angle),17.46*cos(b)-u*sin(b),.96,.79,1.08,k%2?edge:slate,wall,angle-P/2,b)}
 }}
 for(let j=0;j<54;j++){
 let a=j*tau/54,h=10+12*sin(j*3.47)**2
 cyl(41*sin(a),h*.5-6,41*cos(a),0,5,h+6,0x312553,rough,6)}
 flush(world)
 for(let i=0;i<6;i++)pool.push(creature(i))
 for(let i=0;i<12;i++){
 let ball=new T.Mesh(new T.IcosahedronGeometry(.2,1),new T.MeshBasicMaterial())
 world.add(ball);ball.visible=false;shots.push({ball,dir:new V()})}
 }
 function creature(id){
 let [name,max,speed,range,wind,damage,cool,color]=types[id]
 const root=group(world),body=group(root),dark=0x251a40,bone=0xf5ddb7,limbs=[]
 const head=(y,z,w,c)=>{
 orb(0,y,z,w,.83*w,.87*w,c,rough)
 for(let s of [-1,1]){
 orb(s*w*.38,y,z+w*.73,w*.252,w*.146,.079,color,lit,s*.28)
 orb(s*w*.38,y,z+w*.8,w*.044,w*.134,.063,dark)
 orb(s*w*.42,y+w*.25,z+w*.62,w*.42,w*.14,w*.21,c,solid,s*.32)}
 for(let j=-2;j<=2;j++)cyl(j*w*.2,y-w*.47,z+w*.7,.056,.005,.14,bone,solid,6)}
 if(id===0){
 orb(0,.84,0,.49,.5,.88,0x462339,rough)
 head(1.14,.65,.48,0x602538)
 for(let s of [-1,1]){
 cyl(s*.32,1.62,.45,.006,.15,.61,brass,solid,7,-s*.34)
 for(let j=0;j<5;j++)cyl(s*.23,1.29-j*.06,.24-j*.21,.001,.12,.43,color,lit,5,-s*.4,-.54)}
 for(let s of [-1,1])for(let q of [-1,1])orb(s*.33,.42,q*.44,.17,.46,.23,dark)
 }else if(id===1){
 orb(0,1.45,0,.69,.65,.65,0x393273,rough)
 orb(0,1.45,.42,.55,.44,.32,bone)
 orb(0,1.45,.73,.279,.31,.06,color,lit)
 orb(0,1.45,.79,.092,.271,.034,dark)
 for(let j=0;j<12;j++){let a=j*tau/12
 cyl(-sin(a)*.78,1.45+cos(a)*.78,0,.005,.13,.51,j%3?brass:color,j%3?solid:lit,6,a)}
 }else if(id===2){
 for(let s of [-1,1]){
 orb(s*.36,.51,0,.32,.54,.42,slate,wall)
 orb(s*.87,1.64,0,.45,.52,.47,edge,wall)
 orb(s*1.04,1.01,.19,.38,.43,.45,slate,wall)
 cyl(s*1.04,1.24,.19,.38,.38,.087,color,lit)}
 orb(0,1.39,0,.84,.83,.62,slate,wall)
 head(2.14,.14,.53,roof)
 box(0,1.34,.62,.34,.34,.085,color,lit,P/4)
 }else if(id===3){
 orb(0,1.26,0,.41,.69,.38,dark,rough)
 head(1.84,.15,.39,0x493060)
 cyl(0,1.72,.69,.011,.158,.52,brass,solid,6,0,P/2)
 for(let s of [-1,1]){
 cyl(s*.21,2.23,.09,0,.12,.55,color,lit,6,-s*.39)
 for(let k=0;k<4;k++)orb(s*.18,.88-k*.11,-.13*k,.12,.34,.13,0x693177)}
 }else if(id===4){
 orb(0,.65,0,.58,.69,.52,0x548449,rough)
 head(1.02,.16,.52,0x436935)
 orb(0,1.51,0,1.01,.46,.95,0x96225f,rough)
 cyl(0,1.42,0,.99,.96,.081,color,lit,24)
 for(let j=0;j<13;j++){let a=j*2.4,r=.23+.05*j
 orb(r*sin(a),1.51+.45*Math.sqrt(1-r*r),r*cos(a),.116,.074,.115,j%2?bone:color,lit)}
 }else{
 cyl(0,.95,0,.38,.69,1.7,0x302777,rough)
 head(1.98,0,.46,0x52629b)
 for(let j=0;j<9;j++){let a=j*tau/9
 cyl(.37*sin(a),2.42,.37*cos(a),0,.136,j%2?.54:.87,brass)}
 for(let j=0;j<4;j++)cyl(0,.23+j*.35,0,.685-.065*j,.69-.065*j,.052,j%2?color:brass,lit)
 for(let s of [-1,1])orb(s*.65,1.53,.1,.326,.22,.364,brass)}
 flush(body)
 for(let s of [-1,1]){
 let limb=group(body,s*.3,id===1?.99:1.43,0)
 if(id===3)for(let k=0;k<7;k++)orb(s*(.29+k*.153),.09+k*.094,0,.14,.49-k*.024,.147,k%2?0x86419a:0x40225b,solid,-s*.44)
 if(id===1)for(let k=0;k<6;k++)orb(s*.12*sin(k),-k*.131,0,.11-k*.011,.158,.094,0x65549f)
 if(id===4||id===5){
 orb(s*.27,-.32,0,.151,.42,.16,id===4?0x628645:roof,solid,s*.65)
 orb(s*.54,-.54,.12,.165,.18,.16,color,lit)}
 flush(limb);limbs.push(limb)}
 const shade=ring(root,.66,.658,0x0b051c,.037,.5)
 const warn=ring(world,1,.083,color,.054),zone=ring(world,1,.994,color,.046,.2)
 const flash=glow(0,1.36,.51,2.7,color);body.add(flash)
 let label=document.createElement('div');label.className='foe'
 label.innerHTML='<span></span><div></div>';$('plates').append(label)
 return {id,name,max,speed,range,wind,damage,cool,color,root,body,limbs,warn,zone,flash,label,aim:new V(),dir:new V(),p:root.position}
 }
 function hud(){
 $('life').style.width=hp+'%';$('hp').textContent=hp+' / 100 HP'
 $('wave').textContent='Golf '+wave+'  ·  '+kills+' kills'
 stat.textContent=shop.balance;shop.display(hp,strength)
 }
 function notice(msg){$('reward').textContent=msg;toast=1.35}
 function clear(){
 bolts.clear()
 for(let o of pool){o.root.visible=o.warn.visible=o.zone.visible=false;o.label.hidden=true}
 for(let s of shots)s.ball.visible=false
 foes=[];wait=0
 }
 function spawn(){
 clear();wave++
 if(!bag.length){
 bag=[0,1,2,3,4,5]
 if(wave>1)for(let i=5;i>0;i--){let j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}}
 for(let side of [-1,1]){
 let o=pool[bag.shift()]
 Object.assign(o,{hp:o.max,timer:side<0?.85:1.55,mode:'seek',flashTime:0,death:0,landed:false})
 o.root.visible=true;o.root.scale.setScalar(1)
 let forward=yaw
 if(player.length()>4&&player.x*sin(yaw)+player.z*cos(yaw)<1)forward=Math.atan2(player.x,player.z)
 let a=forward+side*.31
 o.p.set(player.x-9*sin(a),0,player.z-9*cos(a))

 o.p.clampLength(0,11)
 foes.push(o)}
 if(foes[0].p.distanceTo(foes[1].p)<3)foes[1].p.copy(foes[0].p).multiplyScalar(-1)
 hud()
 }
 function restart(){
 round++
 strength=0;resetControl();hp=100;kills=wave=0;bag=[];immune=0;toast=0
 panel.hidden=true;player.set(0,0,6);yaw=hero.rotation.y=0;pitch=-.12
 $('reward').textContent='';spawn()
 }
 function toggleBattle(){
 if(!saved){
 if(!built)decorate()
 if(!atlas.hidden)toggleMap()
 saved={p:player.clone(),angle:hero.rotation.y,yaw,pitch,free,camera:cam.position.clone()}
 free=false;world.add(hero);restart()
 }else{
 strength=0;clear();resetControl();scene.add(hero);player.copy(saved.p);hero.rotation.y=saved.angle
 yaw=saved.yaw;pitch=saved.pitch;free=saved.free;cam.position.copy(saved.camera)
 saved=null;panel.hidden=true}
 keys={};dx=dz=0;stick=look=null;knob.style.transform='';stride=0;running=false
 document.body.classList.toggle('duel',!!saved)
 document.body.classList.toggle('free',free)
 $('battle').textContent=saved?'Verlaat':'⚔ Battle'
 }
 $('battle').onclick=toggleBattle;$('again').onclick=restart;$('leave').onclick=toggleBattle
 function hurt(n){
 if(immune>0||hp<=0)return
 hp=Math.max(0,hp-n);immune=.56;hud()
 if(!hp){
 panel.hidden=false;$('score').textContent='Golf '+wave+' · '+kills+' kills · +'+(kills*5)+' Dragonbreaths'
 resetControl()}
 }
 function drink(i){
 if(!saved||!hp||shop.open||(!i&&hp>=100)||(i&&strength>0)||!shop.consume(i))return
 if(party.guest)party.send({drink:i})
 if(i){strength=20;notice('Dubbele schade · 20 s')}
 else{notice('+'+Math.min(40,100-hp)+' HP');hp=Math.min(100,hp+40)}
 hud()
 }
 function damage(o,n){
 if(party.guest)return false
 if(!hp||!o.hp||!foes.includes(o))return false
 o.hp=Math.max(0,o.hp-n);o.flashTime=.23
 if(o.hp)return false
 o.mode='dead';o.death=.48;o.warn.visible=o.zone.visible=false;o.label.hidden=true
 kills++;shop.earn();hud();notice('+5 Dragonbreaths')
 return true
 }
 function strike(stab,actor=hero,weapon=shop.weapon){
 if(party.guest)return true
 const player=actor.position
 if(!hp)return false
 let hit=false,reward=0,spear=weapon===1
 for(let o of foes){
 if(o.hp<=0)continue
 let x=o.p.x-player.x,z=o.p.z-player.z,d=Math.hypot(x,z)
 let front=-(sin(actor.rotation.y)*x+cos(actor.rotation.y)*z)
 if(d>(spear?(stab?3.9:3.18):(stab?2.77:2.24))||front<d*(stab?.81:.27))continue
 if(damage(o,(spear?(stab?46:32):(stab?34:22))*(strength>0?2:1)))reward+=5
 hit=true
 if(stab)break}
 if(reward)notice('+'+reward+' Dragonbreaths')
 return hit
 }
 function missile(o,angle){
 let s=shots.find(q=>!q.ball.visible)
 if(!s)return
 s.dir.copy(o.dir).applyAxisAngle(up,angle).multiplyScalar(o.id===1?6.2:5.2)
 s.ball.position.copy(o.p);s.ball.position.y=1.18
 s.ball.material.color.set(o.color);s.ball.visible=true;s.damage=o.damage
 }
 const up=new V(0,1,0),temp=new V(),screenPos=new V()
 function begin(o,player){
 o.mode='warn';o.timer=o.wind
 o.aim.copy(player);o.dir.subVectors(player,o.p).normalize()
 if(o.id===2)o.aim.copy(o.p)
 if(o.id===0||o.id===3)o.aim.copy(o.p).addScaledVector(o.dir,o.id===0?2.35:4.5).clampLength(0,12)
 let radius=[1.32,.82,3.3,1.56,2.4,1.18][o.id]
 for(let m of [o.zone,o.warn]){
 m.visible=true;m.position.x=o.aim.x;m.position.z=o.aim.z;m.scale.setScalar(radius)}
 }
 function recover(o){
 o.mode='seek';o.timer=o.cool;o.zone.visible=o.warn.visible=false}
 function act(o,dt){
 let other=party.partner?.position
 let player=other&&other.distanceTo(o.p)<hero.position.distanceTo(o.p)?other:hero.position
 let d=o.p.distanceTo(player),id=o.id
 o.timer-=dt
 if(o.mode==='seek'){
 o.root.rotation.y=Math.atan2(player.x-o.p.x,player.z-o.p.z)
 if(d<o.range&&o.timer<=0)begin(o,player)
 else if(d>(id===1||id===5?4.7:1.32))o.p.addScaledVector(temp.subVectors(player,o.p).normalize(),dt*o.speed)
 }else if(o.mode==='warn'){
 o.zone.material.opacity=.13+.22*(1-o.timer/o.wind)
 if(o.timer<=0){
 if(id===0||id===3){o.mode='leap';o.timer=.32;o.origin=o.p.clone()}
 else if(id===4){o.mode='pool';o.timer=2.7;o.pulse=0}
 else{
 if(id===2&&d<3.3)hurt(o.damage)
 if(id===1)missile(o,0)
 if(id===5)for(let a of [-.32,0,.32])missile(o,a)
 recover(o)}
 }}else if(o.mode==='leap'){
 o.p.lerpVectors(o.origin,o.aim,clamp(1-o.timer/.32,0,1))
 if(o.p.distanceTo(player)<1.17&&!o.landed){hurt(o.damage);o.landed=true}
 if(o.timer<=0){recover(o);o.landed=false}
 }else if(o.mode==='pool'){
 o.pulse-=dt
 if(o.pulse<=0&&player.distanceTo(o.aim)<2.4){hurt(o.damage);o.pulse=.8}
 if(o.timer<=0)recover(o)}
 if(o.mode!=='leap'){
 for(let other of [player,...foes.filter(f=>f!==o&&f.hp).map(f=>f.p)]){
 let min=other===player?1.06:1.48
 temp.subVectors(o.p,other)
 if(temp.length()<min){if(!temp.lengthSq())temp.x=1;o.p.copy(other).add(temp.setLength(min))}}
 o.p.clampLength(0,12.25)}
 drawEnemy(o,dt,id)
 }
 function drawEnemy(o,dt,id){
 let wind=o.mode==='warn'
 o.flashTime=Math.max(0,o.flashTime-dt)
 o.flash.material.opacity=o.flashTime*4+(wind?.39+.21*sin(t*21):0)
 o.body.position.y=party.guest?o.networkY:.065*sin(5*t+id)+(o.mode==='leap'?.68*sin(P*o.timer/.32):0)
 o.body.rotation.x=wind?-.28:o.flashTime*1.6
 o.body.rotation.z=.052*sin(t*4+id)
 o.limbs.forEach((m,j)=>m.rotation.z=(j?1:-1)*sin(t*(id===3?9:4))*.46)
 screenPos.copy(o.p);screenPos.y=[2.19,2.7,2.87,2.85,2.2,3.1][id]+o.body.position.y
 screenPos.project(cam)
 let offscreen=screenPos.z>1||screenPos.z< -1||Math.abs(screenPos.x)>1
 o.label.hidden=false
 if(offscreen){
 let right=(o.p.x-player.x)*cos(yaw)-(o.p.z-player.z)*sin(yaw)>0
 o.label.style.transform='translate('+(right?innerWidth-108:4)+'px,'+Math.round(innerHeight*.42+foes.indexOf(o)*33)+'px)'
 o.label.firstChild.textContent=right?o.name+'  ▸':'◂  '+o.name
 o.label.lastChild.style.width=o.hp/o.max*100+'%'
 return}
 {
 let x=clamp((screenPos.x+1)*innerWidth/2,52,innerWidth-52),y=Math.max(100,(1-screenPos.y)*innerHeight/2)
 o.label.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)'
 o.label.firstChild.textContent=o.name+' · '+o.hp
 o.label.lastChild.style.width=o.hp/o.max*100+'%'}
 }
 function tick(dt){
 cam.updateMatrixWorld()
 for(let [i,m] of fires.entries())m.material.opacity=.67+.17*sin(t*9+i*3)
 if(!hp)return
 if(strength>0){strength=Math.max(0,strength-dt);shop.display(hp,strength)}
 immune=Math.max(0,immune-dt)
 $('hurt').style.opacity=Math.max(0,immune*2-.25)
 if((toast-=dt)<=0)$('reward').textContent=''
 if(party.guest){for(let o of foes)if(o.hp)drawEnemy(o,dt,o.id);return}
 for(let o of foes){
 if(o.hp)act(o,dt)
 else if(o.death>0){o.death-=dt;o.root.scale.setScalar(Math.max(.001,o.death/.48));o.root.visible=o.death>0}}
 for(let s of shots)if(s.ball.visible){
 let p=s.ball.position;p.addScaledVector(s.dir,dt)
 if(Math.hypot(p.x-player.x,p.z-player.z)<.62||party.partner&&Math.hypot(p.x-party.partner.position.x,p.z-party.partner.position.z)<.62){hurt(s.damage);s.ball.visible=false}
 if(Math.hypot(p.x,p.z)>13.2)s.ball.visible=false}
 if(hp&&foes.every(o=>!o.hp)){
 if(!wait){wait=2;for(let s of shots)s.ball.visible=false}
 wait-=dt
 if(wait<=0){hp=Math.min(100,hp+15);spawn();notice('Golf '+wave)}
 }}
 // Only the host advances enemies. Both players share life and kills.
 let round=0,receivedRound=-1
 function snapshot(){
 return {round,hp,kills,wave,strength,immune,foes:foes.map(o=>[o.id,o.hp,o.p.x,o.p.z,o.root.rotation.y,o.mode,o.body.position.y,o.aim.x,o.aim.z,o.warn.scale.x,o.zone.material.opacity,o.flashTime]),
 shots:shots.filter(s=>s.ball.visible).map(s=>[s.ball.position.x,s.ball.position.z,s.ball.material.color.getHex()])}
 }
 function receive(s){
 if(!s){if(saved)toggleBattle();receivedRound=-1;return}
 if(!Array.isArray(s.foes)||s.foes.length!==2||!Array.isArray(s.shots)||s.shots.length>12||
 ![s.hp,s.wave,s.kills,s.round,s.strength,s.immune].every(Number.isFinite)||s.hp<0||s.hp>100||
 !Number.isSafeInteger(s.kills)||s.kills<0||s.kills>2*s.wave||
 s.shots.some(a=>!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))||
 s.foes.some(a=>!Array.isArray(a)||a.length!==12||!Number.isInteger(a[0])||a[0]<0||a[0]>5||!a.every((v,i)=>i===5?typeof v==='string':Number.isFinite(v))))return
 if(!saved)toggleBattle()
 if(receivedRound!==s.round){
 receivedRound=s.round;restart();player.x=1.6
 }
 if(s.wave!==wave||foes.some((o,i)=>o.id!==s.foes[i][0])){
 clear();foes=s.foes.map(a=>pool[a[0]])
 for(let o of foes){o.root.scale.setScalar(1);o.root.visible=true}
 }
 let earned=s.kills-kills
 if(earned>0&&earned<=2){
 for(let j=0;j<earned;j++)shop.earn()
 notice('+'+5*earned+' Dragonbreaths')}
 hp=s.hp;wave=s.wave;kills=s.kills;strength=s.strength;immune=s.immune
 for(let [i,o] of foes.entries()){
 let [,life,x,z,rotation,mode,y,u,v,r,opacity,flash]=s.foes[i]
 o.hp=life;o.mode=mode;o.root.visible=life>0;o.p.set(x,0,z);o.root.rotation.y=rotation
 o.networkY=y;o.flashTime=flash
 if(!life)o.label.hidden=true
 for(let m of [o.zone,o.warn]){
 m.visible=life>0&&['warn','pool','leap'].includes(mode);m.position.set(u,m.position.y,v);m.scale.setScalar(r)}
 o.zone.material.opacity=opacity
 }
 shots.forEach(({ball},i)=>{
 let a=s.shots[i];ball.visible=!!a
 if(a){ball.position.set(a[0],1.18,a[1]);ball.material.color.setHex(a[2])}})
 if(!hp){panel.hidden=false;$('score').textContent='Golf '+wave+' · '+kills+' kills · Wacht op je host'}
 hud()
 }
 function partnerDrink(i){
 if(!hp)return
 if(i===1)strength=20
 else hp=Math.min(100,hp+40)
 hud()
 }
 return {world,tick,strike,snapshot,receive,partnerDrink,exit(){if(saved)toggleBattle();receivedRound=-1},damage,drink,refresh:hud,living:()=>foes.filter(o=>o.hp),get multiplier(){return strength>0?2:1},get active(){return !!saved},get dead(){return !!saved&&!hp}}
}

