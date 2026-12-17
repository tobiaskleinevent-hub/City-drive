// Inventory and balance live in one record. Import the original balance on first use.
function createShop(){
 const items=[
 ['Sterrenstaal',0,'Zwaai voor 22 schade. Dubbel voor een steek van 34.','#87e3ff'],
 ['Maanspeer',30,'Lang bereik. 32 schade, of 46 met een dubbele tik.','#61ffdc'],
 ['Pijl en boog',60,'Schiet op afstand voor 28 schade. Onbeperkt pijlen.','#ffc36a'],
 ['Drakenstaf',180,'Magisch vuur doet 55 schade en springt over voor 30 extra schade op een tweede vijand.','#d693ff'],
 ['Healing potion',10,'Herstelt tot 40 HP in Battle. Toets Z.','#ff527e'],
 ['Strength potion',15,'20 seconden dubbele schade in Battle. Toets X.','#fcb744']]
 const key='vespervale.inventory.v1',dialog=$('store')
 let state={coins:0,owned:[0],chosen:0,counts:[0,0]},persistent=true
 const count=n=>Number.isSafeInteger(n)&&n>=0?n:0
 try{
 state.coins=count(Number(localStorage.getItem('vespervale.dragonbreaths')))
 let data=JSON.parse(localStorage.getItem(key))
 if(data){
 state.coins=count(data.coins)
 state.owned=[0,1,2,3].filter(i=>!i||data.owned?.includes(i))
 if(state.owned.includes(data.chosen))state.chosen=data.chosen
 state.counts=[count(data.counts?.[0]),count(data.counts?.[1])]
 }
 }catch{persistent=false}
 function save(){
 try{localStorage.setItem(key,JSON.stringify(state))}catch{persistent=false}
 }
 function icon(i){
 const c=items[i][3]
 const drawings=[
 '<path d="M12 32L32 5 41 2 39 12 16 36Z"/><path d="M7 27L21 40M14 34L5 44" stroke-width="4"/>',
 '<path d="M5 45L33 13" stroke-width="4"/><path d="M24 19L32 5 42 2 38 14 29 22Z"/><path d="M17 25L24 31"/>',
 '<path d="M6 4Q48 6 40 44L6 4" fill="none"/><path d="M6 43L37 10M27 11L40 6 36 20Z"/>',
 '<path d="M5 45L27 20M16 12Q17 35 38 23" fill="none" stroke-width="4"/><path d="M24 13L38 2 38 16 28 20Z"/><path d="M9 10V20M4 15H14M33 33V43M28 38H38"/>',
 '<path d="M16 4H29V16Q44 23 37 37Q33 45 22 45Q6 45 6 31Q5 21 16 16Z" fill="#362442"/><path d="M9 26Q15 21 23 25T36 25Q40 42 22 42Q5 41 9 26Z"/><path d="M14 9H31M12 30L15 34" stroke="white" stroke-width="3"/>']
 return '<svg viewBox="0 0 46 49" stroke="#ffe0a2" stroke-linejoin="round" stroke-linecap="round" stroke-width="2" fill="'+c+'" style="--aura:'+c+'77">'+drawings[Math.min(i,4)]+'</svg>'
 }
 function equip(){
 const i=state.chosen
 animateKnight.equip(i)
 $('strike').innerHTML=icon(i)
 let hint=items[i][0]+' · '+items[i][2]
 $('strike').title=hint;$('strike').setAttribute('aria-label',hint)
 $('tip').textContent='WASD · 2× W sprint · E aanval'+(i<2?' · 2× E steek':'')+' · B shop · F freecam · H interface'
 }
 function render(message){
 $('balance').textContent=state.coins+' Dragonbreaths'+(persistent?'':' · alleen deze sessie')
 $('wares').innerHTML=items.map(([name,price,desc],i)=>{
 let active=i===state.chosen,owned=state.owned.includes(i),canBuy=state.coins>=price
 let text=active?'Actief':owned?'Kies':canBuy?'Koop · '+price:price+' DB'
 return '<div class="item">'+icon(i)+'<div><strong>'+name+(i>=4?' ×'+state.counts[i-4]:'')+'</strong><small>'+desc+'</small></div><button data-id="'+i+'" class="'+(active?'chosen':'')+'" '+(active||!owned&&!canBuy?'disabled':'')+'>'+text+'</button></div>'
 }).join('')
 $('shopNote').textContent=message||'Elke kill levert 5 Dragonbreaths (DB) op. Gekochte wapens kun je gratis wisselen. Het spel staat op pauze.'
 }
 $('wares').onclick=e=>{
 let b=e.target.closest('button[data-id]')
 if(!b||b.disabled||!dialog.open)return
 let i=Number(b.dataset.id),[name,price]=items[i]
 if(!state.owned.includes(i)){
 if(state.coins<price)return
 state.coins-=price
 if(i<4)state.owned.push(i)
 else state.counts[i-4]++
 }
 if(i<4){state.chosen=i;equip()}
 save();battle.refresh();render(name+(i<4?' gekozen.':' gekocht.'))
 }
 function toggle(){
 if(dialog.open){dialog.close();return}
 if(battle.dead||!atlas.hidden)return
 keys={};dx=dz=0;stick=look=null;knob.style.transform='';resetControl()
 render();dialog.showModal();dialog.scrollTop=0
 }
 $('shop').onclick=$('closeShop').onclick=toggle
 $('heal').onclick=()=>battle.drink(0)
 $('power').onclick=()=>battle.drink(1)
 for(let i=0;i<2;i++)$(i?'power':'heal').innerHTML=icon(i+4)+'<span></span>'
 equip()
 return {toggle,get open(){return dialog.open},get weapon(){return state.chosen},
 get balance(){return state.coins+' Dragonbreaths'+(persistent?'':' · sessie')},
 earn(){state.coins+=5;save()},
 consume(i){if(!state.counts[i])return false;state.counts[i]--;save();return true},
 display(hp,time){
 for(let i=0;i<2;i++){
 let el=$(i?'power':'heal'),active=i&&time>0
 el.disabled=!state.counts[i]||!hp||(i?time>0:hp>=100)
 el.lastChild.textContent=active?Math.ceil(time)+'s':state.counts[i]
 }}}
}
// Reuse a small pool of magical effects across battles and practice.
function createBolts(){
 const pool=[]
 const forward=new V(0,0,-1),aim=new V(),offset=new V()
 function make(){
 const root=new T.Group(),arrow=group(root),magic=group(root)
 cyl(0,0,.25,.021,.021,.62,0xffdb94,lit,7,0,P/2)
 cyl(0,0,-.09,.062,0,.18,0xc9f9ff,lit,5,0,P/2)
 flush(arrow)
 orb(0,0,0,.178,.178,.178,0xf5caff,lit)
 for(let i=1;i<=6;i++)orb(0,0,i*.135,.15/i,.15/i,.091,0xb365ff,lit)
 flush(magic);magic.add(glow(0,0,0,1.8,0xb550ff,.9))
 let shot={root,arrow,magic,direction:new V()}
 pool.push(shot);return shot
 }
 function launch(from,target,kind,damage,chain){
 let shot=pool.find(q=>!q.root.visible)||make()
 let {root,arrow,magic,direction}=shot
 root.visible=true;arrow.visible=kind===2;magic.visible=!arrow.visible
 root.position.copy(from);(battle.active?battle.world:scene).add(root)
 Object.assign(shot,{target,kind,damage,chain,life:1.55})
 direction.set(-sin(hero.rotation.y),0,-cos(hero.rotation.y))
 }
 function location(o){return o.p?aim.copy(o.p).addScaledVector(upAxis,1.18):aim.set(o.x,ground(o.x,o.z)+1.16,o.z)}
 const upAxis=new V(0,1,0)
 function fire(origin,hero,weapon){
 let target=null,best=Infinity,kind=weapon
 for(let o of battle.active?battle.living():targets){
 let v=offset.subVectors(location(o),hero.position),distance=Math.hypot(v.x,v.z)
 if(distance>21||distance>best||-v.x*sin(hero.rotation.y)-v.z*cos(hero.rotation.y)<distance*.56)continue
 target=o;best=distance}
 launch(origin,target,kind,(kind===2?28:55)*battle.multiplier,kind===3)
 }
 function tick(dt){
 for(let q of pool){
 let {root,target,kind,direction}=q
 if(!root.visible)continue
 if((q.life-=dt)<=0||target?.hp===0){root.visible=false;continue}
 let step=dt*(kind===2?21:17)
 if(target){
 offset.subVectors(location(target),root.position)
 if(offset.length()<=step+.26){
 root.visible=false
 if(battle.active){
 battle.damage(target,q.damage)
 if(q.chain){
 let next=battle.living().find(o=>o!==target)
 if(next)launch(root.position.clone(),next,3,30*q.damage/55,false)}
 }else{target.time=0;target.stab=true}
 continue}
 direction.copy(offset).normalize()}
 root.quaternion.setFromUnitVectors(forward,direction)
 root.position.addScaledVector(direction,step)
 }}
 return {fire,tick,clear(){for(let q of pool)q.root.visible=false}}
}
