// Three independent pairing modes share the same gameplay messages.
function createParty(){
 const lobby=$('lobby'),status=$('netStatus'),button=$('party')
 const direct=$('direct'),textIn=$('directInput'),textOut=$('directOutput')
 const aim=new V()
 let host=false,pc=null,channel=null,live=false,last=0,remote=null,rig=null,gear=-1
 let lastSent=0,pose=null,first=true,remoteShop=false,sequence=0,otherSeq=-1
 let timer,session='',recovering=false,pending=false,attempt=0,awaiting=false
 const disconnected='Geen LAN-verbinding. Controleer of de laptops op hetzelfde netwerk zitten en elkaar mogen bereiken. Wifi-isolatie kan dit blokkeren.'
 // A short code is an opt-in PeerJS room. LAN never loads the library.
 let broker=null,link=null,serial=0,library=null
 const codeBox=$('code'),room=$('roomCode'),alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
 const randomId=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>alphabet[x%32]).join('')
 function peerLibrary(){
 if(window.Peer)return Promise.resolve()
 if(!library)library=new Promise((ok,fail)=>{
 let script=document.createElement('script')
 script.src='./peerjs.min.js?v=1.5.5'
 script.onload=()=>window.Peer?ok():fail()
 script.onerror=()=>{library=null;fail()}
 document.head.append(script)})
 return library
 }
 function roomCode(value=''){
 room.textContent=value
 $('roomInfo').hidden=!value
 }
 function failRoom(reason){
 stop(reason)
 $('lanChoice').open=false
 }
 // The deployed Worker opens this page with its own hostname.
 const server=new URLSearchParams(location.search).get('duo')
 const online=server!==null
 if(online){
 $('modeInfo').textContent='Gameserver · '+server+' · Deel de code alleen met je vriend.'
 status.textContent='Online duo · één kamercode'
 }
 function serverRoom(owner,id,retry){
 if(!/^[a-z0-9-]{1,63}\.[a-z0-9-]{1,63}\.workers\.dev$/.test(server)){
 failRoom('Ongeldige serverlink. Open het spel via je gameserver.');return}
 let socket
 try{socket=new WebSocket('wss://'+server+'/v21/'+(owner?'host/':'join/')+id)}
 catch{failRoom('De gameserver kon niet worden geopend.');return}
 pc=socket
 const current=()=>pc===socket
 const fail=msg=>{if(current())failRoom(msg)}
 show(owner?'Online kamer maken…':'Kamer zoeken…')
 timer=setTimeout(()=>fail('Geen antwoord binnen 12 seconden. Controleer de serverlink en je verbinding.'),12000)
 socket.onerror=()=>fail('Gameserver niet bereikbaar. Controleer of de server online is en spelen hier is toegestaan.')
 socket.onclose=()=>fail(live?'Je medespeler is vertrokken of de verbinding is verbroken.':'Kamer gesloten of verlopen. Maak een nieuwe kamer.')
 socket.onmessage=({data})=>{
 if(!current())return
 if(live){receive(data);return}
 if(data==='collision'&&owner&&retry<2){drop();quick(true,retry+1);return}
 if(data==='missing'){fail('Kamer niet gevonden. Controleer de code en of jullie dezelfde serverlink gebruiken.');return}
 if(data==='full'){fail('Deze kamer heeft al twee spelers.');return}
 if(data==='waiting'&&owner){
 clearTimeout(timer);roomCode(id)
 status.textContent='Deel de code met je vriend. Houd dit tabblad open.'
 timer=setTimeout(()=>fail('Code verlopen. Maak een nieuwe kamer.'),600000)
 return}
 if(data!=='ready'){fail('Kamer niet beschikbaar. Probeer opnieuw.');return}
 roomCode()
 channel={
 get readyState(){return socket.readyState===WebSocket.OPEN?'open':'closed'},
 get bufferedAmount(){return socket.bufferedAmount},
 send(packet){socket.send(packet)}
 }
 connected(socket,channel)
 }
 }
 async function quick(owner,retry=0){
 if(live||pc||broker)return
 const id=owner?randomId(6):codeBox.value.replace(/[\s-]/g,'').toUpperCase()
 if(!/^[A-HJ-NP-Z2-9]{6}$/.test(id)){
 status.textContent='Vul de zes tekens in. De code bevat geen I, O, 0 of 1.'
 codeBox.focus();return}
 if(online){host=owner;serverRoom(owner,id,retry);return}
 if(!window.RTCPeerConnection){failRoom('Deze browser ondersteunt geen WebRTC.');return}
 host=owner
 let turn=++serial
 const current=()=>turn===serial
 function fail(msg){if(current())failRoom(msg)}
 function wait(ms,msg){clearTimeout(timer);timer=setTimeout(()=>fail(msg),ms)}
 function pair(c){
 if(!current()||link){c.close();return}
 link=c
 status.textContent='Kamer gevonden. Verbinding tussen de laptops maken…'
 wait(30000,'Kamer gevonden, maar de spelverbinding is mislukt. Controleer of dit netwerk WebRTC toestaat.')
 c.on('open',()=>{
 if(!current()||link!==c)return
 pc=c.peerConnection
 channel=c.dataChannel
 if(!pc||!channel){fail('Geen spelkanaal beschikbaar. Probeer opnieuw.');return}
 pc.addEventListener('connectionstatechange',()=>{
 if(!current())return
 if(pc.connectionState==='failed')fail('Spelverbinding verloren. Maak een nieuwe kamer.')
 if(pc.connectionState==='disconnected')recover(pc)
 if(pc.connectionState==='connected'&&recovering)connected(pc,channel)
 })
 roomCode();connected(pc,channel)
 })
 c.on('data',data=>{if(current()&&live&&link===c)receive(data)})
 c.on('close',()=>fail(live?'Je medespeler is vertrokken.':'De verbinding is gesloten. Maak een nieuwe kamer.'))
 c.on('error',()=>fail('Geen verbinding met de andere laptop. Probeer opnieuw.'))
 }
 show('Gratis kamerdienst verbinden…')
 wait(16000,'PeerJS is niet bereikbaar. Op hetzelfde netwerk kun je LAN proberen.')
 try{
 await peerLibrary()
 if(!current())return
 let address='vespervale20-'+id
 const client=broker=new Peer(owner?address:'vvg20-'+randomId(16),{secure:true,debug:0})
 client.on('error',e=>{
 if(!current()||live)return
 if(e.type==='unavailable-id'&&retry<2){
 drop();quick(owner,retry+1);return}
 if(e.type==='peer-unavailable')fail('Kamer niet gevonden. Controleer de code en laat de host het spel openhouden.')
 else if(e.type==='webrtc')fail('De kamer is bereikbaar, maar WebRTC kon geen verbinding maken.')
 else fail('De kamerdienst is niet bereikbaar. Probeer opnieuw of kies LAN.')
 })
 client.on('disconnected',()=>{if(current()&&!live)fail('Contact met de kamerdienst verloren. Probeer opnieuw.')})
 client.on('connection',c=>{
 if(!owner||!/^vvg20-[A-Z2-9]{16}$/.test(c.peer)){c.close();return}
 pair(c)
 })
 client.on('open',()=>{
 if(!current())return
 if(owner){
 roomCode(id);status.textContent='Deel deze code met je vriend. Houd dit tabblad open.'
 wait(600000,'De code is na tien minuten verlopen. Maak een nieuwe kamer.')
 }else{
 status.textContent='Kamer zoeken…'
 pair(client.connect(address,{serialization:'raw',reliable:true}))
 }
 })
 }catch{fail('De kamermodule kon niet laden. Herlaad het spel.')}
 }
 $('hostRoom').onclick=()=>quick(true)
 $('joinRoom').onclick=()=>quick(false)
 codeBox.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();quick(false)}}
 $('copyCode').onclick=async()=>{
 let value=room.textContent
 try{await navigator.clipboard.writeText(value);if(value===room.textContent)status.textContent='Gekopieerd. Wachten op je vriend…'}
 catch{if(value===room.textContent)status.textContent='Selecteer de zes tekens en kopieer ze handmatig.'}}
 function show(message,busy=true){
 status.textContent=message
 $('createRoom').hidden=busy;$('stopRoom').hidden=!busy
 $('meet').hidden=!live||battle.active
 button.classList.toggle('linked',live)
 button.textContent=live?(host?'Duo · Host':'Duo · Gast'):busy?'Verbinden…':'Multiplayer'
 document.body.classList.toggle('guest',live&&!host)
 $('battle').disabled=live?!host:busy
 $('battle').textContent=live&&!host?'Host kiest':battle.active?'Verlaat':'⚔ Battle'
 }
 function fields(out='',prompt=''){
 direct.hidden=!out&&!prompt
 textOut.value=out;textOut.hidden=$('copyDirect').hidden=$('exportLAN').hidden=!out
 textIn.value='';textIn.placeholder=prompt
 $('importLabel').hidden=textIn.hidden=$('useDirect').hidden=!prompt
 $('useDirect').textContent=host?'Antwoord gebruiken':'Antwoord maken'
 }
 function drop(){
 clearTimeout(timer)
 ++serial;roomCode()
 let old=pc,client=broker
 pc=null;channel=null;broker=null;link=null
 if(client)client.destroy()
 else if(old)old.close()
 }
 function stop(msg){
 let wasLive=live
 live=remoteShop=recovering=pending=awaiting=false;pose=null;first=true;otherSeq=-1
 drop()
 if(remote){remote.visible=false;remote.removeFromParent();rig.reset()}
 if(wasLive&&battle.active)battle.exit()
 $('duoMessage').textContent='';fields();show(msg||'Verbinding gesloten.',false)
 if(msg&&!lobby.open&&!shop.open)lobby.showModal()
 }
 function send(packet){
 if(!live||channel?.readyState!=='open'||recovering)return
 try{(link||channel).send(JSON.stringify(packet))}catch{recover(pc)}
 }
 function recover(conn){
 if(conn!==pc||!live||recovering)return
 recovering=true;clearTimeout(timer)
 $('duoMessage').textContent='Verbinding herstellen…'
 timer=setTimeout(()=>{if(pc===conn&&recovering)stop(link?'Spelverbinding verloren. Maak een nieuwe kamer.':disconnected)},12000)
 }
 function connected(conn,dc){
 if(pc!==conn||channel!==dc||dc.readyState!=='open')return
 clearTimeout(timer);recovering=false;last=performance.now();lastSent=0
 if(!live){
 if(!remote){remote=new T.Group();rig=createKnight(remote);rig.equip(0)}
 live=true;remote.visible=false;rig.reset();fields()
 show((online&&conn instanceof WebSocket?'Verbonden via gameserver. ':link?'Kamer verbonden. ':'Verbonden via LAN. ')+(host?'Jij start en stopt Battle.':'De host bestuurt Battle.'))
 lobby.close()}
 sync(true)
 }
 function attach(conn,dc){
 if(pc!==conn||dc.label!=='vespervale19'){dc.close();return}
 if(channel&&channel.readyState==='open'){dc.close();return}
 channel=dc
 dc.onmessage=e=>{if(pc===conn&&channel===dc&&live)receive(e.data)}
 dc.onopen=()=>connected(conn,dc)
 dc.onclose=()=>{
 if(pc!==conn||channel!==dc)return
 if(!live){stop(disconnected);return}
 recover(conn)
 // A closed channel can be recreated while the peer connection survives.
 if(host&&conn.connectionState==='connected'){
 try{attach(conn,conn.createDataChannel('vespervale19'))}catch{}}
 }
 if(dc.readyState==='open')connected(conn,dc)
 }
 function gather(conn){
 return new Promise(resolve=>{
 function ready(){clearTimeout(limit);conn.removeEventListener('icegatheringstatechange',check);resolve()}
 function check(){if(conn.iceGatheringState==='complete'||conn.signalingState==='closed')ready()}
 const limit=setTimeout(ready,7500)
 conn.addEventListener('icegatheringstatechange',check);check()
 })}
 function decode(raw,answer){
 const m=/^VV19([HA])-([a-f0-9]{16})-([A-Za-z0-9+/]+=*)$/.exec(raw.replace(/\s/g,''))
 if(!m||m[1]!== (answer?'A':'H')||m[3].length>30000)throw Error('Gebruik de volledige '+(answer?'antwoordcode':'uitnodiging')+' van versie 19.')
 if(answer&&m[2]!==session)throw Error('Dit antwoord hoort bij een andere uitnodiging.')
 const sdp=atob(m[3])
 if(!sdp.startsWith('v=0')||!/^m=application /m.test(sdp)||/^m=(?!application )/m.test(sdp)||!/^a=candidate:.* typ host\b/m.test(sdp))throw Error('Geen bruikbaar LAN-adres in deze code.')
 if(!answer)session=m[2]
 return {type:answer?'answer':'offer',sdp}
 }
 function deadline(conn,ms){
 clearTimeout(timer)
 timer=setTimeout(()=>{if(pc===conn&&!live)stop(disconnected)},ms)
 }
 async function start(offer){
 host=!offer;attempt=0
 if(host)session=Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('')
 if(!window.RTCPeerConnection){stop('WebRTC is niet beschikbaar in deze browser.');return}
 while(attempt++<2){
 fields();show(attempt===1?'LAN-adressen zoeken…':'Nog geen LAN-adres. Tweede poging…')
 let conn
 try{
 conn=pc=new RTCPeerConnection({iceServers:[]})
 conn.onconnectionstatechange=()=>{
 if(pc!==conn)return
 if(conn.connectionState==='failed')stop(disconnected)
 else if(conn.connectionState==='disconnected')recover(conn)
 else if(conn.connectionState==='connected'&&recovering)connected(conn,channel)
 }
 if(host)attach(conn,conn.createDataChannel('vespervale19'))
 else{conn.ondatachannel=e=>attach(conn,e.channel);await conn.setRemoteDescription(offer)}
 await conn.setLocalDescription(host?await conn.createOffer():await conn.createAnswer())
 await gather(conn)
 if(pc!==conn||live)return
 let sdp=conn.localDescription.sdp
 if(!/^a=candidate:.* typ host\b/m.test(sdp)){
 drop()
 if(attempt<2)continue
 stop('Geen lokaal WebRTC-adres gevonden na twee pogingen. Controleer je wifi en of de browser lokaal verkeer toestaat.');return}
 let out='VV19'+(host?'H':'A')+'-'+session+'-'+btoa(sdp)
 fields(out,host?'Plak hier de antwoordcode':'')
 show(host?'1 · Deel je uitnodiging. Plak daarna het antwoord van je vriend.':'2 · Stuur je antwoord terug. Laat dit venster open tot de host het gebruikt.')
 awaiting=host;deadline(conn,240000);return
 }catch{
 if(conn&&conn!==pc)return
 stop('LAN kon niet starten. Controleer of WebRTC beschikbaar is en maak een nieuwe uitnodiging.');return}
 }}
 async function use(){
 if(pending||live)return
 let data
 try{data=decode(textIn.value,host)}catch(e){status.textContent=e.name==='Error'?e.message:'De code is onvolledig.';return}
 if(!host){await start(data);return}
 if(!pc||!awaiting)return
 let conn=pc
 pending=true
 try{
 await conn.setRemoteDescription(data)
 if(pc!==conn||live)return
 awaiting=false;fields();show('3 · Laptops verbinden…');deadline(conn,25000)
 }catch{if(pc===conn)status.textContent='Dit antwoord kon niet worden verwerkt. Controleer de code.'}
 finally{pending=false}
 }
 $('directHost').onclick=()=>start(null)
 $('directJoin').onclick=()=>{host=false;fields('','Plak de uitnodiging van de host');show('Plak de code of open het bestand van de host.')}
 $('useDirect').onclick=use
 $('copyDirect').onclick=async()=>{textOut.select();try{await navigator.clipboard.writeText(textOut.value);status.textContent=host?'Uitnodiging gekopieerd. Wacht op de antwoordcode.':'Antwoord gekopieerd. Stuur dit naar de host.'}catch{status.textContent='Kopieer de geselecteerde tekst handmatig.'}}
 $('exportLAN').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([textOut.value],{type:'text/plain'}))
 link.download=host?'Vespervale-uitnodiging.txt':'Vespervale-antwoord.txt'
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
 }
 $('importLAN').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 if(file.size>32000){status.textContent='Kies een klein Vespervale-codebestand.';return}
 try{textIn.value=await file.text();await use()}catch{status.textContent='Bestand niet leesbaar.'}
 }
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
 if(m.bye===true){stop('Je medespeler is vertrokken.');return}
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
 if(now-last>45000){stop('Verbinding verloren. Maak een nieuwe kamer.');return}
 if(!force&&(now-lastSent<50||channel?.bufferedAmount>32000))return
 lastSent=now
 send({p:[...hero.position.toArray(),hero.rotation.y,phase,stride,+running,shop.weapon,sequence],shop:shop.open,arena:battle.active?(host?battle.snapshot():true):null})
 }
 function update(dt){
 if(!live||recovering)return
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
 $('closeLobby').onclick=()=>lobby.close();$('stopRoom').onclick=()=>{send({bye:true});stop()}
 $('meet').onclick=()=>{meet();lobby.close()}
 window.addEventListener('pagehide',()=>{if(pc||broker){send({bye:true});stop()}})
 return {update,send,attack(){if(live){sequence++;sync(true)}},get guest(){return live&&!host},get active(){return live},get open(){return lobby.open},get paused(){return live&&(remoteShop||recovering)},get partner(){return live&&remote?.visible&&remote.parent===battle.world?remote:null}}
}

