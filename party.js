function createParty(){
 const lobby=$('lobby'),status=$('netStatus'),button=$('party')
 let host=false,peer=null,channel=null,live=false,ticket=0,timeout,last=0,remote=null,rig=null,gear=-1
 let lastSent=0,pose=null,first=true,remoteShop=false,library,sequence=0,otherSeq=-1
 const aim=new V(),alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
 function code(){return Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%32]).join('')}
 function loadPeer(){
 if(window.Peer)return Promise.resolve()
 if(!library)library=new Promise((ok,fail)=>{
 let el=document.createElement('script')
 el.src='./peerjs.min.js'
 el.integrity='sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu'
 el.crossOrigin='anonymous';el.onload=ok;el.onerror=()=>{library=null;fail()}
 document.head.append(el)})
 return library}
 function ui(msg,busy){
 direct.hidden=true;manualUI("","")
 status.textContent=msg
 $('createRoom').hidden=busy;$('stopRoom').hidden=!busy
 $('copyCode').hidden=live||!busy||!$('roomCode').textContent
 $('meet').hidden=!live||battle.active
 button.classList.toggle('linked',live)
 button.textContent=live?(host?'Duo · Host':'Duo · Gast'):busy?'Verbinden…':'Multiplayer'
 document.body.classList.toggle('guest',live&&!host)
 $('battle').disabled=live&&!host||busy&&!live
 $('battle').textContent=live&&!host?'Host kiest':battle.active?'Verlaat':'⚔ Battle'
 }
 function stop(msg){
 ++ticket;clearTimeout(timeout)
 const wasLive=live
 live=false;remoteShop=false;pose=null;first=true;otherSeq=-1
 if(remote){remote.visible=false;remote.removeFromParent();rig.reset()}
 if(channel)channel.close()
 if(peer)peer.destroy()
 peer=channel=null
 if(wasLive&&battle.active)battle.exit()
 $('duoMessage').textContent='';$('roomCode').textContent=''
 ui(msg||'Verbinding gesloten.',false)
 if(msg&&!lobby.open&&!shop.open)lobby.showModal()
 }
 function send(packet){
 if(!live||!channel?.open)return
 try{channel.send(JSON.stringify(packet))}catch{stop('Verbinding verbroken. Maak een nieuwe kamer.')}
 }
 function enter(conn,token){
 if(channel||token!==ticket){conn.close();return}
 channel=conn
 conn.on('open',()=>{
 if(token!==ticket)return
 clearTimeout(timeout)
 if(!remote){remote=new T.Group();rig=createKnight(remote);rig.equip(0)}
 live=true;last=performance.now();lastSent=0;remote.visible=false;rig.reset()
 $('roomCode').textContent=''
 ui(host?'Verbonden. Jij start en stopt Battle.':'Verbonden. Je host bestuurt Battle.',true)
 lobby.close();sync(true)
 })
 conn.on('data',data=>{if(token===ticket&&live)receive(data)})
 conn.on('close',()=>{if(token===ticket)stop('Je medespeler heeft de kamer verlaten.')})
 conn.on('error',()=>{if(token===ticket)stop('Verbinding mislukt. Probeer een ander netwerk.')})
 }
 async function start(owner){
 let id=owner?code():$('code').value.trim().toUpperCase()
 if(!/^[A-HJ-NP-Z2-9]{8}$/.test(id)){status.textContent='Vul de 8 tekens van de code in.';return}
 host=owner
 let token=++ticket
 ui('Verbinden…',true)
 function fail(reason){if(token===ticket)stop(reason)}
 timeout=setTimeout(()=>fail('Geen verbinding. Controleer je netwerk en probeer opnieuw.'),24000)
 try{
 await loadPeer()
 if(token!==ticket)return
 let address='vespervale18-'+id
 peer=new Peer(owner?address:'vvguest-'+code()+code(),{secure:true,debug:0})
 peer.on('error',err=>{if(!live)fail(err.type==='peer-unavailable'?'Kamer niet gevonden. Controleer de code.':'Verbinden mislukt. Probeer opnieuw.')})
 peer.on('disconnected',()=>{if(!live)fail('De verbindingsdienst is niet bereikbaar.')})
 peer.on('connection',conn=>{
 if(!owner||channel||!/^vvguest-[A-Z2-9]{16}$/.test(conn.peer)){conn.close();return}
 enter(conn,token)
 clearTimeout(timeout);timeout=setTimeout(()=>fail('Je vriend kon niet verbinden.'),24000)
 })
 peer.on('open',()=>{
 if(token!==ticket)return
 if(owner){
 clearTimeout(timeout);$('roomCode').textContent=id
 ui('Deel de code met je vriend. Wachten op speler 2…',true)
 }else enter(peer.connect(address,{reliable:true,serialization:'raw'}),token)
 })
 }catch{fail('PeerJS kon niet laden. Controleer je internetverbinding.')}
 }
 // Optional exchange of two WebRTC descriptions, without a room service.
 const direct=$('direct'),textIn=$('directInput'),textOut=$('directOutput')
 function manualUI(output,prompt){
 textOut.value=output;textOut.hidden=$('copyDirect').hidden=!output
 textIn.value='';textIn.placeholder=prompt;textIn.hidden=$('useDirect').hidden=!prompt
 }
 function localDescription(pc){
 return new Promise(resolve=>{
 function ready(){clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',check);resolve()}
 function check(){if(pc.iceGatheringState==='complete')ready()}
 let timer=setTimeout(ready,5500)
 pc.addEventListener('icegatheringstatechange',check);check()
 })}
 function decode(input,owner){
 let code=input.replace(/\s/g,'')
 if(code.length>18000||!code.startsWith(owner?'VV18A-':'VV18H-'))throw Error()
 let sdp=atob(code.slice(6))
 if(!sdp.startsWith('v=0')||!sdp.includes('m=application')||/m=(audio|video)/.test(sdp))throw Error()
 return {type:owner?'answer':'offer',sdp}
 }
 async function manual(input){
 let token=ticket
 try{
 if(peer){
 if(!host||!peer.pc)return
 await peer.pc.setRemoteDescription(decode(input,true))
 status.textContent='Direct verbinden…'
 timeout=setTimeout(()=>{if(ticket===token&&!live)stop('Geen directe verbinding mogelijk.')},22000)
 return}
 host=!input
 let offer=host?null:decode(input,false)
 token=++ticket
 ui('Verbindingscode maken…',true);direct.hidden=false;manualUI('','')
 const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]})
 peer={pc,destroy:()=>pc.close()}
 const attach=dc=>{
 if(token!==ticket||channel){dc.close();return}
 enter({dataChannel:dc,get open(){return dc.readyState==='open'},
 send:s=>dc.send(s),close:()=>dc.close(),on:(event,fn)=>dc.addEventListener(event==='data'?'message':event,e=>fn(event==='data'?e.data:e))},token)
 }
 pc.onconnectionstatechange=()=>{if(token===ticket&&pc.connectionState==='failed')stop('Direct verbinden mislukt. Probeer de gewone kamer.')}
 if(host)attach(pc.createDataChannel('vespervale'))
 else{pc.ondatachannel=e=>attach(e.channel);await pc.setRemoteDescription(offer)}
 await pc.setLocalDescription(host?await pc.createOffer():await pc.createAnswer())
 await localDescription(pc)
 if(token!==ticket||live)return
 manualUI((host?'VV18H-':'VV18A-')+btoa(pc.localDescription.sdp),host?'Plak de antwoordcode':'')
 status.textContent=host?'Stuur de lange code naar je vriend en plak diens antwoord hieronder.':'Stuur je antwoordcode naar de host. Laat dit scherm open.'
 }catch{if(token===ticket)stop('Ongeldige code of verbinding mislukt. Begin opnieuw.')}
 }
 $('directHost').onclick=()=>manual('')
 $('directJoin').onclick=()=>{
 $('createRoom').hidden=true;direct.hidden=false;$('stopRoom').hidden=false
 manualUI('','Plak de uitnodiging');status.textContent='Plak de lange code van de host.'}
 $('useDirect').onclick=()=>{if(textIn.value.trim())manual(textIn.value.trim())}
 $('copyDirect').onclick=async()=>{textOut.select();try{await navigator.clipboard.writeText(textOut.value)}catch{status.textContent='Kopieer de geselecteerde tekst handmatig.'}}
 function meet(){
 if(!pose||battle.active)return
 if(free)toggle()
 for(let r of [1.35,2.1,0])for(let i=0;i<12;i++){
 let x=aim.x+r*cos(i*P/6),z=aim.z+r*sin(i*P/6)
 if(valid(x,z)){hero.position.set(x,ground(x,z),z);hero.rotation.y=yaw=pose[3];pitch=.09;resetControl();return}}
 }
 function receive(data){
 if(typeof data!=='string'||data.length>12000)return
 let m
 try{m=JSON.parse(data)}catch{return}
 if(!m||typeof m!=='object')return
 if(m.drink===0||m.drink===1){if(host&&battle.active)battle.partnerDrink(m.drink);return}
 let p=m.p
 if(!Array.isArray(p)||p.length!==9||!p.every(Number.isFinite)||Math.abs(p[0])>200||Math.abs(p[1])>120||Math.abs(p[2])>450||Math.abs(p[3])>1e6||!Number.isInteger(p[7])||p[7]<0||p[7]>3)return
 last=performance.now();remoteShop=m.shop===true
 if(!host){
 if(m.arena&&!battle.active&&shop.open)shop.toggle()
 battle.receive(m.arena)
 }
 if(!!m.arena!==battle.active)return
 if(battle.active&&Math.hypot(p[0],p[2])>13)return
 pose=p;aim.set(p[0],p[1],p[2])
 if(first||remote.position.distanceTo(aim)>6)remote.position.copy(aim)
 if(first&&!host&&!battle.active)meet()
 if(first)remote.rotation.y=p[3]
 first=false
 if(gear!==p[7]){gear=p[7];rig.equip(gear)}
 if(otherSeq!==-1&&p[8]!==otherSeq)rig.attack(performance.now())
 otherSeq=p[8]
 }
 function sync(force=false){
 if(!live)return
 let now=performance.now()
 if(now-last>25000){stop('Verbinding verloren. Maak een nieuwe kamer.');return}
 if(!force&&(now-lastSent<50||channel.dataChannel?.bufferedAmount>32000))return
 lastSent=now
 send({p:[...hero.position.toArray(),hero.rotation.y,phase,stride,+running,shop.weapon,sequence],shop:shop.open,arena:battle.active?(host?battle.snapshot():true):null})
 }
 function update(dt){
 if(!live)return
 sync()
 if(!live)return
 $('duoMessage').textContent=remoteShop?'Je medespeler winkelt · pauze':''
 if(!pose||shop.open||remoteShop)return
 let parent=battle.active?battle.world:scene
 if(remote.parent!==parent){parent.add(remote);rig.reset();remote.position.copy(aim)}
 remote.visible=true
 let f=1-Math.exp(-dt*17)
 remote.position.lerp(aim,f)
 remote.rotation.y+=shortestAngle(pose[3]-remote.rotation.y)*f
 rig(dt,t,pose[4]%tau,T.MathUtils.clamp(pose[5],0,1),pose[6]===1)
 }
 button.onclick=()=>{if(!atlas.hidden)return;keys={};dx=dz=0;stick=look=null;knob.style.transform='';$('meet').hidden=!live||battle.active;lobby.showModal()}
 $('hostRoom').onclick=()=>start(true);$('joinRoom').onclick=()=>start(false)
 $('closeLobby').onclick=()=>lobby.close();$('stopRoom').onclick=()=>stop()
 $('meet').onclick=()=>{meet();lobby.close()}
 $('copyCode').onclick=async()=>{try{await navigator.clipboard.writeText($('roomCode').textContent);status.textContent='Code gekopieerd. Wachten op speler 2…'}catch{status.textContent='Selecteer de code en kopieer hem handmatig.'}}
 window.addEventListener('pagehide',()=>{if(peer)stop()})
 return {update,send,attack(){if(live){sequence++;sync(true)}},get guest(){return live&&!host},get active(){return live},get open(){return lobby.open},get paused(){return live&&remoteShop},get partner(){return live&&remote?.visible&&remote.parent===battle.world?remote:null}}
}
