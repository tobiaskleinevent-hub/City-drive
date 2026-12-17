// The rig faces local -Z. Limb length, stride and terrain are in world units.
function createKnight(root){
 const companion=root!==hero
 const blue=0x17203d,leather=0x502c2a,red=0x9e1534,trim=0xefbc68,plate=0x98a9c7,bright=0xd6e0ed,dark=0x38435e
 const pelvis=group(root,0,1.016),chest=group(pelvis,0,.115),neck=group(chest,0,.55,-.024)
 const legs=[],arms=[],eyes=[]
 // Elliptical sections for tapered plates and fitted clothing.
 function form(rows,color,material=solid,n=24){
 let p=[],uv=[],ix=[]
 rows.forEach(([y,w,d,z=0,ridge=0],j)=>{
 for(let i=0;i<=n;i++){
 let a=i*tau/n
 p.push(w*sin(a),y,z-d*cos(a)-ridge*Math.pow(Math.max(0,cos(a)),12))
 uv.push(i/n,j/(rows.length-1))
 let k=p.length/3-1
 if(i&&j)ix.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
 }})
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix);g.computeVertexNormals()
 part(g,0,0,0,1,1,1,color,material)
 }
 function band(y,w,d,h,c=trim,z=0){
 form([[y-h/2,w*.97,d*.97,z],[y-h*.31,w,d,z],[y+h*.31,w,d,z],[y+h/2,w*.97,d*.97,z]],c)}
 function curve(pts,radius,c,m=solid){
 part(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new V(...p))),12,radius,6),0,0,0,1,1,1,c,m)}
 function stud(x,y,z,r,c=trim){orb(x,y,z,r,r,r,c)}
 function boss(x,y,z,r){
 orb(x,y,z,r,r,.018,trim)
 orb(x,y,z-.015,.73*r,.73*r,.012,blue)
 orb(x,y,z-.027,.45*r,.5*r,.011,0x78edff,lit)}
 // Tunic, leather belt, buckle and articulated waist.
 form([[-.245,.264,.198],[-.061,.234,.176],[.095,.197,.14]],blue,rough)
 band(-.223,.266,.202,.019,trim)
 band(.064,.221,.162,.09,leather)
 for(let s of [-1,1]){
 for(let j=1;j<=6;j++)stud(s*.218*sin(j*.44),.065,-.161*cos(j*.44),.012)
 box(s*.071,.066,-.171,.015,.1,.015,trim)
 box(0,.067+.043*s,-.171,.156,.013,.015,trim)
 orb(s*.19,-.045,.084,.085,.089,.092,leather)
 box(s*.213,-.027,.149,.055,.048,.018,trim)}
 flush(pelvis)
 form([[-.047,.185,.13],[.045,.195,.143],[.194,.239,.167,0,.018],[.319,.277,.189,-.004,.026],[.414,.284,.154,0,.015],[.475,.211,.12],[.5,.098,.091]],plate)
 for(let i=0;i<3;i++)band(.013+i*.054,.216+.012*i,.155+.012*i,.046,i===0?dark:plate)
 for(let s of [-1,1]){
 curve([[s*.255,.429,-.084],[s*.167,.344,-.166],[0,.247,-.212]],.012,trim)
 curve([[s*.228,.357,-.132],[s*.114,.26,-.179],[0,.208,-.201]],.006,dark)
 for(let j=0;j<4;j++)stud(s*(.055+j*.04),.281+.031*j,-.204+.013*j,.009)
 boss(s*.195,.422,-.134,.043)}
 form([[.415,.192,.153],[.471,.145,.132],[.563,.108,.11]],dark)
 band(.465,.164,.148,.038,trim)
 band(.52,.144,.146,.069,red)
 band(.544,.135,.141,.02,0xd03143)
 boss(0,.316,-.218,.044)
 flush(chest)
 // An open sallet frames the face. The back skirt leaves the jaw visible.
 const skin=0xd38c68,hair=0x412328
 // Carve the features into one surface. Attach brows and lips to that same profile.
 const profile=[[.008,.028,.102,.016],[.024,.071,.133,.036],[.046,.099,.141,.064],[.083,.116,.144,.085],[.112,.129,.145,.098],[.148,.132,.148,.111],[.182,.135,.155,.115],[.226,.135,.15,.13],[.28,.103,.08,.105],[.315,.03,.04,.05]]
 function section(y){
 let j=1
 while(j<profile.length-1&&profile[j][0]<y)j++
 let a=profile[j-1],b=profile[j],f=(y-a[0])/(b[0]-a[0])
 return a.map((v,i)=>v+(b[i]-v)*f)}
 const bump=(x,y)=>Math.exp(-x*x-y*y)
 function depth(x,y,[,w,d]=section(y)){
 x=Math.abs(x)
 return d*Math.max(0,1-(x/w)**2)**.39
 +.036*bump(x/.016,(y-.114)/.043)+.016*bump(x/.024,(y-.104)/.012)
 +.011*bump((x-.019)/.01,(y-.099)/.009)
 +.009*bump((x-.078)/.034,(y-.115)/.022)
 -.008*bump((x-.052)/.032,(y-.146)/.016)
 +.006*bump(x/.038,(y-.04)/.015)+.004*bump(x/.035,(y-.069)/.01)}
 const pts=[],colors=[],indices=[],n=80
 for(let j=0;j<=60;j++){
 let y=.008+j*.307/60,row=section(y)
 for(let i=0;i<=n;i++){
 let a=(i/n-.5)*tau,x=row[1]*sin(a),u=Math.abs(x)
 pts.push(x,y,cos(a)>0?-depth(x,y,row):-row[3]*cos(a))
 let shade=new T.Color(skin).lerp(new T.Color(0xbf594b),.52*bump((u-.078)/.042,(y-.11)/.022))
 let beard=.05+.074*(u/.125)**2+.035*bump((u-.024)/.021,(y-.077)/.011)
 shade.lerp(new T.Color(hair),.79*T.MathUtils.smoothstep(beard-y,-.012,.013))
 shade.multiplyScalar(1-.38*bump((u-.053)/.037,(y-.151)/.022))
 colors.push(shade.r,shade.g,shade.b)
 let k=pts.length/3-1
 if(i&&j)indices.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
 }}
 const face=new T.BufferGeometry()
 face.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 face.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 face.setIndex(indices);face.computeVertexNormals()
 neck.add(new T.Mesh(face,new T.MeshPhongMaterial({vertexColors:true,shininess:9,specular:0x241512})))
 const feature=(x,y,d=0)=>[x,y,-depth(x,y)-d]
 curve([feature(-.034,.069),feature(-.015,.066),feature(0,.067),feature(.018,.067),feature(.035,.071)],.0024,0x55262c)
 curve([feature(-.022,.063,-.003),feature(0,.062),feature(.022,.064,-.003)],.004,0xb05d50)
 for(let s of [-1,1]){
 orb(...feature(s*.014,.096),.005,.002,.003,0x67332b)
 orb(s*.129,.123,.002,.023,.044,.024,skin)
 curve([feature(s*.022,.173),feature(s*.047,.178),feature(s*.07,.18),feature(s*.092,.174,-.005)],.005,hair)
 }
 orb(0,.17,.047,.155,.184,.128,dark)
 form([[.192,.165,.19],[.235,.165,.186],[.304,.141,.168],[.352,.097,.106],[.379,.005,.009]],plate,solid,36)
 band(.205,.172,.198,.018,trim)
 band(.225,.17,.194,.013,dark)
 for(let s of [-1,1]){
 orb(s*.139,.148,.014,.042,.101,.142,plate)
 curve([[s*.147,.19,-.104],[s*.141,.126,-.093],[s*.114,.042,-.067]],.012,trim)
 orb(s*.173,.184,-.013,.018,.036,.036,trim)
 stud(s*.189,.184,-.013,.013,dark)
 for(let j=1;j<=6;j++)stud(s*.162*sin(j*.437),.245,-.183*cos(j*.437),.008)
 curve([[0,.368,0],[s*.079,.325,.081],[s*.11,.235,.133]],.006,bright)
 }
 for(let j=0;j<3;j++){
 orb(0,.108-j*.039,.071,.162+j*.005,.073,.117+j*.009,j===2?dark:plate)}
 curve([[0,.209,-.199],[0,.321,-.139],[0,.381,0],[0,.325,.13],[0,.202,.194]],.013,trim)
 boss(0,.241,-.19,.025)
 flush(neck)
 const cornea=new T.SphereGeometry(1,28,18)
 for(let s of [-1,1]){
 let eye=group(neck,...feature(.052*s,.146,-.001))
 eye.rotation.y=-s*.36
 part(cornea,0,0,0,.026,.011,.009,0xffe6ca)
 part(cornea,-s*.004,0,-.008,.01,.01,.004,0x246574)
 part(cornea,-s*.005,0,-.012,.0055,.006,.002,0x141124)
 curve([[-.025,0,-.002],[-.013,.009,-.005],[0,.011,-.005],[.013,.009,-.005],[.025,0,-.002]],.002,hair)
 stud(.003-s*.005,.004,-.014,.0021,0xffffff)
 flush(eye);eyes.push(eye)}
 const plume=group(neck,0,.364,.02)
 for(let j=0;j<5;j++){
 let q=j-2
 curve([[0,0,0],[q*.009,.091,.052],[q*.017,.114-.009*j,.173],[q*.029,.065-.014*j,.28],[q*.026,-.036-.028*j,.351-j*.015]],.024,j%2?0xa81035:0xd32947)}
 cyl(0,.022,0,.038,.03,.075,trim)
 flush(plume)
 // Separate articulated upper and lower limbs, hands and feet.
 const L=.47
 for(let s of [-1,1]){
 let hip=group(pelvis,s*.128,0),knee=group(hip,0,-L),foot=group(knee,0,-L)
 legs.push({hip,knee,foot,s})
 form([[-.46,.081,.079],[-.34,.097,.106],[-.19,.108,.124],[-.03,.115,.126]],dark)
 for(let j=0;j<3;j++){
 let y=-.12-j*.057
 orb(0,y,-.101,.114,.074,.044,j===2?plate:steel)
 stud(s*.069,y,-.14,.009)}
 band(-.341,.102,.107,.041,leather)
 flush(hip)
 orb(0,0,0,.098,.096,.095,dark)
 orb(0,-.012,-.066,.099,.098,.075,bright)
 stud(s*.098,0,-.013,.025)
 form([[-.47,.062,.07],[-.382,.072,.077],[-.215,.096,.092,0,.012],[-.125,.099,.103],[-.077,.091,.089]],plate)
 band(-.102,.106,.114,.027)
 band(-.39,.077,.081,.042,dark)
 box(0,-.257,-.095,.014,.266,.016,trim,solid,0,0,.123)
 flush(knee)
 orb(0,-.028,-.049,.09,.069,.158,leather)
 orb(0,-.082,-.066,.094,.028,.176,0x241925)
 for(let j=0;j<4;j++)orb(0,-.018-.009*j,-.049-.04*j,.092,.057-.005*j,.076,steel)
 flush(foot)
 let arm=group(chest,s*.318,.402),elbow=group(arm,0,-.328),wrist=group(elbow,0,-.295)
 arms.push({s,arm,elbow,wrist})
 form([[-.335,.07,.075],[-.22,.086,.093],[0,.097,.104]],blue,rough)
 for(let j=2;j>=0;j--){
 let y=.005-j*.058,w=.142-j*.012
 orb(0,y,0,w,.109,.161-j*.011,j===0?bright:plate)
 band(y-.022,w+.002,.163-j*.011,.016,j===0?trim:dark)}
 for(let j=-2;j<=2;j++)stud(.14*sin(j*.63),-.014,.164*cos(j*.63),.01)
 band(-.24,.088,.092,.054,leather)
 flush(arm)
 orb(0,.002,0,.083,.086,.093,dark)
 stud(s*.08,0,.009,.031)
 form([[-.28,.059,.058],[-.15,.084,.088],[-.062,.085,.085]],bright)
 band(-.074,.089,.091,.022,dark)
 band(-.24,.073,.074,.031,trim)
 flush(elbow)
 orb(0,-.045,0,.064,.082,.074,leather)
 for(let j=0;j<4;j++){
 let z=-.054+j*.035
 orb(0,-.095,z,.058,.035,.019,dark)
 orb(s*.047,-.077,z,.023,.027,.019,plate)}
 orb(-s*.048,-.059,-.047,.028,.049,.029,leather,.4*s)
 flush(wrist)}
 // The lantern stays in the other hand. Keep blade angles relative to the body.
 const sword=group(arms[0].wrist,0,-.074,0)
 sword.name='Sterrenstaal'
 cyl(0,0,0,.026,.026,.34,leather,solid,10,0,P/2)
 for(let j=0;j<7;j++)cyl(0,0,.123-j*.04,.028,.028,.009,trim,solid,10,0,P/2)
 stud(0,0,.181,.052)
 orb(0,0,.211,.029,.029,.027,0x71edff,lit)
 for(let s of [-1,1]){
 curve([[0,0,-.139],[s*.105,0,-.134],[s*.211,0,-.188]],.022,trim)
 stud(s*.211,0,-.188,.029)
 }
 orb(0,0,-.151,.079,.049,.078,trim)
 orb(0,0,-.155,.044,.055,.044,0x6eedff,lit)
 const steelEdge=new T.BufferGeometry()
 steelEdge.setAttribute('position',new T.Float32BufferAttribute([
 -.064,0,-.175, 0,.027,-.175, .064,0,-.175, 0,-.027,-.175,
 -.038,0,-1.12, 0,.015,-1.12, .038,0,-1.12, 0,-.015,-1.12, 0,0,-1.36],3))
 let facets=[]
 for(let i=0;i<4;i++){let j=(i+1)%4;facets.push(i,j,i+4,j,j+4,i+4,i+4,j+4,8)}
 steelEdge.setIndex(facets)
 const blade=steelEdge.toNonIndexed();blade.computeVertexNormals()
 blade.setAttribute('uv',new T.BufferAttribute(new Float32Array(72),2))
 // part() batches indexed geometry.
 blade.setIndex(Array.from({length:36},(_,i)=>i))
 part(blade,0,0,0,1,1,1,bright)
 for(let s of [-1,1]){
 curve([[0,.027*s,-.22],[0,.022*s,-.62],[0,.014*s,-1.11]],.005,0x80eaff,lit)
 curve([[s*.064,0,-.18],[s*.038,0,-1.12],[0,0,-1.36]],.006,0xe1faff,lit)}
 flush(sword)
 let gear=0
 const steelModel=group(sword)
 for(let m of [...sword.children])if(m!==steelModel)steelModel.add(m)
 const lance=group(sword),bow=group(sword),staff=group(sword)
 const models=[steelModel,lance,bow,staff]
 function shaft(z,length,width,c){cyl(0,0,z,width,width,length,c,solid,10,0,P/2)}
 shaft(-.29,1.96,.032,0x453153)
 for(let z of [.63,.19,-.17,-1.15,-1.23])shaft(z,.055,.049,trim)
 for(let s of [-1,1])curve([[0,0,-1.19],[s*.12,0,-1.31],[s*.035,0,-1.48]],.021,trim)
 cyl(0,0,-1.48,.095,0,.53,0x72ffdb,lit,6,0,P/2)
 orb(0,0,.72,.061,.061,.104,trim);flush(lance)
 for(let s of [-1,1]){
 curve([[0,0,0],[0,.29*s,-.138],[0,.57*s,-.066],[0,.79*s,.18]],.044,0xb36a37)
 curve([[0,0,-.04],[0,.29*s,-.178],[0,.57*s,-.106],[0,.79*s,.14]],.012,trim)
 curve([[0,.79*s,.18],[0,.43*s,.24],[0,0,.31]],.006,bright)
 stud(0,.79*s,.18,.049)}
 shaft(-.17,.95,.014,trim);cyl(0,0,-.7,.044,0,.18,bright,solid,5,0,P/2)
 flush(bow)
 shaft(-.23,1.78,.044,0x532671)
 for(let s of [-1,1]){
 curve([[0,0,-.86],[s*.174,0,-1.16],[s*.2,0,-1.34],[s*.073,0,-1.52]],.034,trim)
 for(let j=0;j<8;j++)stud(s*.067*sin(j),.067*cos(j),-.45-j*.066,.026,trim)}
 for(let z of [.61,.15,-.14,-.91])shaft(z,.068,.071,trim)
 orb(0,0,.69,.076,.076,.091,0xd990ff,lit)
 for(let s of [-1,1])cyl(0,0,-1.29+s*.114,0,.158,.23,0xd39aff,lit,5,0,s*P/2)
 flush(staff);staff.add(glow(0,0,-1.29,1.19,0xc353ff,.82))
 function equip(i){
 gear=i;models.forEach((m,j)=>m.visible=i===j);reset()}

 const trailGeo=new T.BufferGeometry(),trace=new T.BufferAttribute(new Float32Array(60),3)
 trailGeo.setAttribute('position',trace)
 let faces=[]
 for(let i=0;i<18;i+=2)faces.push(i,i+1,i+2,i+1,i+3,i+2)
 trailGeo.setIndex(faces)
 const trail=new T.Mesh(trailGeo,new T.MeshBasicMaterial({color:0x79dfff,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 trail.frustumCulled=false;trail.visible=false;root.add(trail)
 let age=1,thrust=false,pressed=-Infinity,samples=0,contact=false
 function attack(now){
 if(gear<2&&!thrust&&now-pressed<=280){thrust=true;pressed=-Infinity;age=Math.min(age,.15);samples=0;contact=false}
 else if(age>=(gear===3?.92:.57)){thrust=false;age=0;pressed=now;samples=0;contact=false}
 }
 function reset(){age=1;pressed=-Infinity;trail.visible=false}
 const point=new V(),base=new V(),grip=new T.Quaternion(),aim=new T.Euler()
 function swordPose(dt,wave,amount){
 age+=dt
 const ease=T.MathUtils.smoothstep,blend=(a,b)=>a+(b-a)*power
 let power=ease(age,0,.16)*(1-ease(age,.46,.74))
 let action=ease(age,.23,thrust?.39:.44)
 let {arm,elbow,wrist}=arms[0]
 if(gear>=2){
 let cast=gear===3
 arm.rotation.x=blend(-.08,1.31);arm.rotation.z=blend(-.32,-.12)
 elbow.rotation.x=blend(.54,.18+.18*sin(P*action))
 chest.rotation.y-=power*.21
 grip.copy(wrist.quaternion).premultiply(elbow.quaternion).premultiply(arm.quaternion).premultiply(chest.quaternion).premultiply(pelvis.quaternion).invert()
 aim.set(blend(cast?1.09:.02,cast?.35:.02),blend(.53,0),cast?.14:-.1,'YXZ')
 sword.quaternion.copy(grip).multiply(flat.setFromEuler(aim))
 trail.visible=false
 if(!contact&&age>.29&&age<.46){
 sword.updateWorldMatrix(true,false)
 bolts.fire(point.set(0,0,cast?-1.29:-.7).applyMatrix4(sword.matrixWorld),root,gear);contact=true}
 return
 }
 chest.rotation.y+=power*(thrust?.45*action-.09:1.04*action-.45)
 chest.rotation.x-=power*(thrust?.25:.12)*action
 arm.rotation.x=blend(arm.rotation.x,thrust?.18+1.32*action:.43+.76*action)
 arm.rotation.z=blend(-.29,thrust?-.35+.4*action:-.95+1.48*action)
 elbow.rotation.x=blend(.46,thrust?1.12-action:1.04-.62*action)
 const pitch=blend((gear===1?-.22:-.49)+.078*amount*wave,thrust?.16-.18*action:.8-1.11*action)
 const bearing=blend(.53,thrust?.27-.38*action:1.66-2.95*action)
 grip.copy(wrist.quaternion).premultiply(elbow.quaternion).premultiply(arm.quaternion).premultiply(chest.quaternion).premultiply(pelvis.quaternion).invert()
 sword.quaternion.copy(grip).multiply(flat.setFromEuler(aim.set(pitch,bearing,blend(.72,thrust?.8:.26),'YXZ')))
 trail.visible=age>.20&&age<.57
 if(!trail.visible)return
 sword.updateWorldMatrix(true,false)
 point.set(0,0,gear===1?-1.74:-1.36).applyMatrix4(sword.matrixWorld)
 base.set(0,0,-.35).applyMatrix4(sword.matrixWorld)
 if(!contact&&age>.29&&age<.46)contact=companion?(battle.active&&battle.strike(thrust,root,gear)):strikeTarget(base,point,thrust)
 root.worldToLocal(point);root.worldToLocal(base)
 trace.array.copyWithin(6,0,54)
 trace.setXYZ(0,point.x,point.y,point.z);trace.setXYZ(1,base.x,base.y,base.z)
 samples=Math.min(10,samples+1);trailGeo.setDrawRange(0,6*(samples-1))
 trace.needsUpdate=true;trail.material.opacity=.28*(1-ease(age,.42,.57))
 }
 const lamp=group(arms[1].wrist,0,-.094,0)
 curve([[-.067,-.138,0],[-.076,-.049,0],[0,0,0],[.076,-.049,0],[.067,-.138,0]],.009,trim)
 cyl(0,-.291,0,.083,.097,.211,0xffda67,lit,8)
 for(let j=0;j<8;j++)cyl(.096*sin(j*P/4),-.29,.096*cos(j*P/4),.007,.009,.223,iron)
 cyl(0,-.153,0,.041,.134,.085,trim,solid,8)
 cyl(0,-.41,0,.13,.083,.062,trim,solid,8)
 flush(lamp)
 let aura=glow(0,-.29,.108,1.1,0xff9215,.74),torch=light(0,-.29,0,0xffa034,2.1,3.7)
 lamp.add(aura,torch)
 shadow(0,0,1.42,1.07,.031);root.add(scene.children.at(-1))
 // Embroidered cloth. The UVs stay attached to the folds as the hem trails.
 const weave=canvas(512,(g,n)=>{
 let grad=g.createLinearGradient(0,0,n,n)
 if(companion){grad.addColorStop(0,'#112651');grad.addColorStop(.5,'#1382a1');grad.addColorStop(1,'#132961')}else{grad.addColorStop(0,'#651335');grad.addColorStop(.5,'#bc1738');grad.addColorStop(1,'#720c2e')}
 g.fillStyle=grad;g.fillRect(0,0,n,n)
 g.strokeStyle='#ffcb70';g.fillStyle='#ffda82'
 for(let i of [12,22]){g.lineWidth=i===12?6:2;g.strokeRect(i,i,n-2*i,n-2*i)}
 function star(x,y,w,h){
 g.beginPath()
 for(let j=0;j<16;j++){let a=j*P/8,r=j%2?.2:j%4?.48:1;g.lineTo(x+w*r*sin(a),y+h*r*cos(a))}
 g.closePath();g.fill()}
 g.lineWidth=5
 for(let s of [-1,1]){
 g.beginPath();g.moveTo(256,364)
 g.bezierCurveTo(256+s*48,263,256+s*179,301,256+s*147,136)
 g.bezierCurveTo(256+s*97,197,256+s*79,112,256,89)
 g.stroke()
 for(let j=0;j<5;j++)star(256+s*197,83+j*85,13,11)
 for(let j=0;j<5;j++){let x=256+s*(36+j*25),y=319-j*12
 g.beginPath();g.ellipse(x,y,15,4,-s*.62,0,tau);g.fill()}}
 g.beginPath();g.ellipse(256,218,87,57,0,0,tau);g.stroke()
 star(256,218,129,106);star(256,404,24,23)
 for(let y=1;y<n;y+=3){g.fillStyle='#0c001428';g.fillRect(0,y,n,1)}
 })
 const cols=24,rows=20,cloth=new T.PlaneGeometry(1,1,cols,rows)
 const cape=new T.Mesh(cloth,new T.MeshPhongMaterial({map:weave,side:T.DoubleSide,shininess:8,specular:0x321021}))
 cape.frustumCulled=false;chest.add(cape)
 const clothPos=cloth.attributes.position
 const inverse=new T.Quaternion(),flat=new T.Quaternion()
 let swing=0,swingSpeed=0,lastYaw=0,turn=0,pace=0
 function animate(dt,t,phase,amount,run){
 const damp=(a,b,k)=>a+(b-a)*(1-Math.exp(-dt*k)),clamp=T.MathUtils.clamp
 pace=damp(pace,run?1:0,7)
 let delta=root.rotation.y-lastYaw
 turn=damp(turn,clamp(Math.atan2(sin(delta),cos(delta))/Math.max(.01,dt),-3,3),7)
 lastYaw=root.rotation.y
 let breath=sin(t*2.35),idle=1-amount,weight=sin(t*.86)*idle,wave=cos(phase)
 pelvis.position.y=1.018+amount*(-.041-.05*pace-(.026+.036*pace)*cos(phase*2-.56))
 pelvis.position.x=.024*weight+.031*amount*sin(phase)
 pelvis.rotation.y=.097*amount*wave
 chest.position.y=.115+.006*breath
 chest.rotation.set(-.032-.16*amount*pace+.01*breath,-.218*amount*wave+.045*weight+.052*turn,-.05*weight+.04*amount*sin(phase)+turn*.031,'YXZ')
 neck.rotation.set(.012+.021*sin(t*1.41)+amount*.113*pace,.087*amount*wave+.17*idle*sin(t*.71)+turn*.087,.028*weight-.018*turn)
 plume.rotation.x=.069*breath+amount*.126*sin(phase*2-.71)
 plume.rotation.z=.067*sin(t*2.1)-turn*.115
 let blink=Math.max(0,1-9*Math.abs((t+.6)%4.4-2.2))
 for(let eye of eyes)eye.scale.y=1-.96*blink
 for(let {hip,knee,foot,s} of legs){
 let u=(phase/tau+(s<0?.5:0))%1,stance=.5-.122*pace
 let step=.432+.089*pace,lift=0,roll=0,z
 if(u<stance){
 let f=u/stance
 z=(2*f-1)*step
 roll=-.134*Math.max(0,1-f*6)+.37*Math.max(0,f*5-4)
 }else{
 let f=(u-stance)/(1-stance)
 z=step*cos(P*f)
 lift=(.164+.216*pace)*sin(P*f)**1.37*(1+.62*cos(P*f))
 roll=.46*sin(P*f*1.45)*(1-f)+.34*(1-f)}
 z=amount*z+.043*s*idle
 let ankle=.105+amount*(lift+.21*Math.max(0,sin(roll)))
 z+=s*.128*sin(pelvis.rotation.y)
 let h=pelvis.position.y-ankle
 let bend=Math.acos(clamp(Math.hypot(h,z)/(2*L),0,1))
 hip.rotation.x=Math.atan2(-z,h)+bend
 hip.rotation.z=(s*.016-pelvis.position.x)*.97
 knee.rotation.x=-2*bend
 foot.rotation.x=-amount*roll-hip.rotation.x-knee.rotation.x
 foot.rotation.y=-s*.093-pelvis.rotation.y
 }
 for(let {arm,elbow,wrist,s} of arms){
 let hold=s===1
 arm.rotation.set(-.19-(hold?.28:.49)*amount*wave-.1*pace,.035*s,s*(hold?.245:.14)+.033*breath)
 elbow.rotation.x=(hold?.71:.36)+amount*(.17+.28*pace+.114*wave*s)
 wrist.rotation.x=-.14;wrist.rotation.z=-s*.115}
 swordPose(dt,wave,amount)
 swingSpeed+=dt*(23*amount*sin(phase+.58)-37*swing-5.8*swingSpeed)
 swing+=dt*swingSpeed
 inverse.copy(arms[1].wrist.quaternion).premultiply(arms[1].elbow.quaternion).premultiply(arms[1].arm.quaternion).premultiply(chest.quaternion).premultiply(pelvis.quaternion).invert()
 flat.setFromAxisAngle(axis,clamp(swing,-.46,.46))
 lamp.quaternion.copy(inverse).multiply(flat)
 torch.intensity=2.15+.16*sin(11*t)+.12*sin(16.1*t)
 aura.material.opacity=.76+.052*sin(11*t)
 for(let j=0;j<=rows;j++){
 let f=j/rows,wind=.035*sin(t*2.3-4*f)+amount*(.24+.245*pace+.067*sin(2*phase-5*f))
 for(let i=0;i<=cols;i++){
 let u=i/cols*2-1,k=j*(cols+1)+i
 let fold=.026*cos(u*P*3+.4*f+wind)+.013*sin(u*P*5+2*f)
 let x=u*(.255+.143*f)+f*f*(.041*sin(t*2.11-2*f)-.058*turn)
 let y=.495-.997*f+.071*f*u*u+f*f*(.45*wind*wind+.016*sin(7*u+t*4))
 let z=.133+.131*(1-Math.exp(-7*f))+.104*f+fold+wind*f+.044*sin(t*2+u*5-4*f)*f*f
 clothPos.setXYZ(k,x,y,z)}}
 clothPos.needsUpdate=true;cloth.computeVertexNormals()
 }
 const axis=new V(1,0,0)
 animate.equip=equip;animate.attack=attack;animate.reset=reset
 return animate
}
