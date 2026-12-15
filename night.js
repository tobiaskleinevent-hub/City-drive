// Eight pocket worlds, built on first visit. All meshes are authored in local coordinates.
function nightWorld(id){
 const start=scene.children.length,blockStart=blocks.length,events=[],root=group(scene,-350,0,0)
 const ink=0x100b23,blue=0x221582,pearl=0xb9c8ff,amber=0xff9f22,bone=0xead7bf
 const fx=(x,y,z,size,c,o=.67)=>glow(x,y,z,size,c,o)
 function float(obj,h,s=.3){events.push(t=>{obj.position.y=h+s*sin(t*1.12);obj.rotation.z=.034*sin(t*.9)})}
 function pipe(points,radius,c,m=solid){
 let path=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
 part(new T.TubeGeometry(path,Math.max(14,points.length*2),radius,7,false),0,0,0,1,1,1,c,m)}
 function taper(points,width,c,m=solid){
 const path=new T.CatmullRomCurve3(points.map(p=>new V(...p))),g=new T.TubeGeometry(path,48,1,14,false),p=g.attributes.position
 for(let j=0;j<=48;j++){
 let pos=path.getPointAt(j/48),w=width(j/48)
 for(let i=0;i<15;i++){let k=j*15+i,v=new V().fromBufferAttribute(p,k).sub(pos).multiplyScalar(w).add(pos);p.setXYZ(k,v.x,v.y,v.z)}}
 g.computeVertexNormals();part(g,0,0,0,1,1,1,c,m)}
 function flame(x,y,z,f){
 cyl(x,y,z,.082*f,.096*f,.65*f,0xffd5aa)
 orb(x,y+.48*f,z,.066*f,.157*f,.066*f,0xffbd3d,lit)
 return fx(x,y+.48*f,z,1.34*f,0xff6a14)}
 function iris(parent,x,y,z,size,type){
 let eye=group(parent,x,y,z)
 eye.scale.setScalar(size)
 orb(0,0,0,1,.84,.59,type===2?amber:pearl,lit)
 flush(eye)
 let pupil=group(eye,0,0,.543)
 if(type===1){
 orb(0,0,0,.541,.541,.092,0xe10724,lit)
 for(let j=0;j<3;j++){let pts=[]
 for(let i=0;i<19;i++){let a=j*tau/3+i*.135,d=.028*i;pts.push([d*cos(a),d*sin(a),.103])}pipe(pts,.058,0x13041a)}
 }else{
 orb(0,0,0,type===2?.146:.321,.488,.118,ink)
 orb(-.091,.219,.119,.076,.094,.035,0xffffff,lit)}
 flush(pupil)
 events.push(t=>{
 let p=free?cam.position:hero.position
 if(type===1)pupil.rotation.z=t*1.83
 else{pupil.position.x=T.MathUtils.clamp((p.x+350)*.072,-.38,.38)+.042*sin(2*t);pupil.position.y=-.095+.059*sin(t)}
 let blink=Math.max(.034,1-7*Math.abs((t+id*.53)%5-2.5))
 eye.scale.y=size*(1-.937*blink)})
 return eye}
 function grin(w,y,z,depth,rows=1){
 let pts=[]
 for(let j=-10;j<=10;j++){let f=j/10;pts.push([f*w,y+f*f*depth,z-.64*f*f])}
 taper(pts,u=>.02+(.57+rows*.23)*sin(P*u)**.7,ink)
 for(let row=0;row<rows;row++)for(let j=-6;j<=6;j++){
 let f=j/6.86
 box(w*f,y+depth*f*f+(rows===2?.44-.89*row:0),z+.771-.95*f*f,w*.134,(rows===1?1.06:.71)*(1-.64*f*f),.22,pearl,lit,Math.atan(f*2*depth/w),f*.27)}}
 function crescent(k){
 let face=group(root,0,k?15.6:8,k?-19:-4),c=k?blue:0x817da8
 face.scale.setScalar(k?1.48:.81)
 taper([[-4.7,.1,0],[-2.9,-2.62,0],[.52,-3.3,0],[3.56,-1.34,0],[3.81,2.38,0],[1.84,4.52,0],[-1.42,5.08,0]],u=>.035+1.94*sin(P*u)**.71,c,k?solid:rough)
 orb(.38,-1.44,.52,3.98,2.62,1.81,c,k?solid:rough)
 for(let s of [-1,1]){
 orb(1.63*s+.33,.27,1.18,1.66,1.75,1.15,c,k?solid:rough)
 if(!k){orb(.29+s*1.65,.21,2.24,1.39,.33,.31,ink)
 orb(.29+s*1.65,.47,2.35,1.43,.37,.31,0x36324b)
 orb(.29+s*1.65,.134,2.557,.477,.057,.036,gold,lit)}}
 orb(.18,-.34,2.26,.78,.85,.82,c,rough)
 grin(3.55,-2.34,2.18,1.51)
 flush(face)
 if(k)for(let s of [-1,1])iris(face,.32+s*1.66,.35,1.96,s>0?1.44:1.23,0)
 float(face,face.position.y)
 if(!k){
 const wings=new T.Shape()
 wings.moveTo(0,0);wings.bezierCurveTo(.36,1.13,1.48,1.25,1.07,.42);wings.lineTo(.64,.03);wings.bezierCurveTo(1.1,-.72,.23,-.81,0,0)
 let geo=new T.ShapeGeometry(wings),mat=new T.MeshBasicMaterial({color:0xc2ecff,side:T.DoubleSide})
 for(let j=0;j<32;j++){
 let fly=group(root),l=new T.Mesh(geo,mat),rWing=new T.Mesh(geo,mat)
 l.scale.x=-1;fly.add(l,rWing);fly.scale.setScalar(.125+.09*(j%4)/3)
 let aura=fx(0,0,0,3.8,0x675eff,.96);fly.add(aura)
 events.push(t=>{let a=j*2.4+t*.34
 fly.position.set(4.2*cos(a)+.72*sin(t+j),7.93+4*sin(j*1.72+t*.36)+.41*sin(j+t*2),-2+2.55*sin(a))
 l.rotation.y=1.23*sin(12*t+j);rWing.rotation.y=-l.rotation.y;fly.rotation.z=.45*sin(a*3)})}
 }}
 function castle(){
 for(let s of [-1,1]){
 tower(s*5,0,-18,2,10)
 tower(s*8,0,-25,2.6,13)
 box(s*8,3,-20,5,6,9,slate,wall)}
 box(0,5,-21,10,10,6,slate,wall)
 for(let j=-3;j<=3;j++)box(j*1.43,10.48,-18,.93,1.19,.88,edge,wall)
 for(let j=-2;j<=2;j++)box(j*1.63,7.89,-17.94,.39,1.83,.21,amber,lit)
 for(let s of [-1,1])for(let i=0;i<9;i++){
 let z=12-i*3
 box(s*3.47,.45,z,.69,.97,3,slate,wall)
 box(s*3.47,1.21,z,.75,.66,.91,edge,wall)
 if(i%3===0)lantern(s*3.47,1.96,z)}
 if(id===2)for(let j=-4;j<=4;j++)for(let i=0;i<41;i++)box(j*.698,.036,14-i*.698,.691,.082,.691,(i+j)%2?0x29233f:0x9a9fc5)
 }
 function roundMoon(k){
 let f=group(root,0,29,-35);f.scale.setScalar(2.07)
 orb(0,0,0,5,5,4.61,k?0x682f76:0x38316c,rough)
 orb(0,.01,4.59,.78,1.33,.81,k?0xaf5b7f:0x46327a)
 if(k){
 for(let s of [-1,1]){
 pipe([[.45*s,.6,4.49],[1.89*s,1.39,4.51],[3.21*s,.73,3.71]],.19,ink)
 pipe([[.47*s,.54,4.55],[1.76*s,.24,4.61],[3.21*s,.71,3.76]],.097,0xef88ea,lit)}
 pipe([[-2.59,-1.46,3.77],[0,-2.43,4.27],[2.59,-1.46,3.77]],.34,ink)
 for(let i=-3;i<=3;i++){let y=5.17-i*i*.108
 cyl(i*1.05,y,0,.162,.178,1.4,0xff87a8)
 orb(i*1.05,y+.96,0,.121,.303,.121,0xffc143,lit)
 f.add(fx(i*1.05,y+.96,0,1.95,0xff6714))}
 }else{
 grin(3.38,-2.13,4.19,1.06,2)
 for(let s of [-1,1])orb(s*1.94,1.99,4.16,1.83,.279,.35,ink,solid,.41*s)}
 flush(f)
 if(!k)for(let s of [-1,1])iris(f,1.94*s,1,4.16,1.38,1)
 float(f,29,.61)
 let stars=group(root,0,29,-37)
 for(let i=0;i<43;i++){
 let a=i*2.41,d=12.4+(i%11)*1.58,x=d*sin(a),y=d*cos(a)
 for(let j=0;j<4;j++){let b=j*P/2+a
 cyl(x+.58*sin(b),y+.58*cos(b),0,0,.34,1.55,j%2?0xff8524:0xffe6a8,lit,5,-b)}}
 flush(stars);events.push(t=>stars.rotation.z=t*.061)
 }
 function giant(){
 let f=group(root,0,0,-38),c=0x354290
 cyl(0,12,0,7.4,11,25,c,rough)
 orb(0,23,0,10.45,12,8.17,c,rough)
 orb(0,22,8,2.4,3.8,1.93,c,rough)
 for(let s of [-1,1]){
 orb(s*8,25,0,4.4,13,5,c,rough,-s*.34)
 orb(s*4.43,28,7.32,5.63,1.14,1.47,c,rough,s*.41)
 pipe([[s*3.4,18,8],[s*1.6,18.86,8.84],[0,18.55,9]],.52,ink)}
 flush(f)
 for(let s of [-1,1]){let eye=iris(f,4.44*s,25,7.7,3.51,2);eye.rotation.z=.25*s}
 let hand=group(root,-17,18,-32)
 orb(0,0,0,6.45,7.5,3.2,c,rough)
 for(let j=-2;j<=2;j++){
 let l=11-1.42*Math.abs(j)
 orb(j*3.25,l*.69,0,1.51,l*.67,1.81,c,rough,-.128*j)}
 cyl(0,-11,0,4.8,6,16,c,rough)
 flush(hand)
 events.push(t=>{hand.rotation.z=.17*sin(1.63*t);hand.position.y=18+1.23*sin(t*.89)})
 }
 function skull(x,y,z,f){
 orb(x,y,z,.41*f,.45*f,.371*f,bone,rough)
 orb(x,y-.296*f,z,.312*f,.246*f,.311*f,bone)
 for(let s of [-1,1]){
 orb(x+s*.173*f,y,z+.312*f,.143*f,.155*f,.096*f,ink)
 orb(x+s*.173*f,y,z+.41*f,.051*f,.052*f,.017*f,0xd78aff,lit)}
 for(let i=-2;i<=2;i++)box(x+i*.09*f,y-.346*f,z+.291*f,.029*f,.12*f,.08*f,ink)}
 function wizard(){
 let g=group(root,-1.26,0,1.42)
 cyl(0,1.3,0,.49,.82,2.49,0x231159,rough,16)
 skull(0,2.71,0,1.54)
 orb(0,3.16,0,1.22,.13,1.14,0x22124f)
 taper([[0,3.16,0],[.016,4.06,0],[.44,4.89,0],[.22,5.41,0]],u=>.78*(1-u)+.01,0x2a147a,rough)
 for(let s of [-1,1]){
 orb(.64*s,1.87,.22,.316,.73,.331,0x2b176b,rough,s*.42)
 for(let j=0;j<4;j++)orb(.683*s,1.55+j*.081,.69,.195,.04,.063,bone)}
 cyl(-.76,1.86,.774,.27,.198,.566,edge)
 cyl(-.76,2.15,.774,.225,.225,.012,0xab38ff,lit)
 g.add(fx(0,2.81,.66,1.58,0xb625ff,1))
 flush(g);float(g,.08,.066)
 let sk=group(root,1.43,0,-1.23)
 skull(0,2.29,0,1.16)
 cyl(0,1.47,0,.076,.056,1.19,bone)
 for(let j=0;j<5;j++)for(let s of [-1,1])pipe([[0,1.99-.159*j,-.08],[s*.38,1.89-.159*j,0],[s*.046,1.84-.159*j,.169]],.044,bone)
 flush(sk)
 for(let s of [-1,1]){
 let leg=group(sk,s*.18,1,0),arm=group(sk,s*.39,1.94,0)
 cyl(0,-.46,0,.059,.073,.906,bone);orb(0,-.46,0,.097,.097,.091,bone);orb(0,-.91,.083,.101,.082,.226,bone);flush(leg)
 pipe([[0,0,0],[s*.17,-.492,0],[s*.138,-.81,.277]],.061,bone);flush(arm)
 events.push(t=>{leg.rotation.x=.71*s*sin(t*5);arm.rotation.x=-leg.rotation.x})}
 events.push(t=>{sk.position.z=-2+3.46*sin(t*.79);sk.position.y=.12*Math.abs(sin(t*5));sk.rotation.y=P/2*(1-Math.tanh(6*cos(t*.79)))})
 for(let j=0;j<24;j++){
 let a=j*2.4,y=9+j*.63
 let watcher=iris(root,(6+j%8)*sin(a),y,-9+9*cos(a),1.25+j%3*.46,2)
 watcher.rotation.x=.56;watcher.rotation.y=-.32*sin(a)}
 }
 function hall(brew){
 box(0,6,-9,21,13,.78,slate,wall)
 box(0,12,1,21,.58,23,roof,wall)
 for(let s of [-1,1]){
 box(10*s,6,1,.61,12,23,slate,wall)
 for(let z of [-7,-2,4,10]){
 cyl(s*7.9,6,z,.62,.75,12,edge,wall)
 for(let y of [1,6,11])cyl(s*7.9,y,z,.88,.86,.27,brass)
 }
 for(let z of [-4,5]){
 let x=4.2*s
 cyl(x,9.58,z,.042,.042,4.8,brass)
 part(new T.TorusGeometry(1.49,.097,6,24),x,7.16,z,1,1,1,brass,solid,1,1,P/2)
 for(let j=0;j<8;j++)flame(x+1.48*sin(j*P/4),7.52,z+1.48*cos(j*P/4),1)}
 for(let i=0;i<4;i++){
 let x=s*(2.45+i*1.39)
 box(x,5.6,-8.55,.65,9,.25,0x402a86,lit)
 box(x,5.6,-8.34,.073,9,.23,brass)}
 }
 box(0,.034,1,4.9,.065,19,brew?0x195349:0x781037,rough)
 for(let s of [-1,1])box(s*2.29,.081,1,.067,.021,19,brass)
 if(brew)for(let y of [1.52,3.72,5.81]){
 box(0,y,-5.75,16,.21,1.48,wood,rough)
 for(let i=-9;i<=9;i++){
 let x=i*.82
 if(i%4===0)skull(x,y+.58,-5.64,.994)
 else if(i%3===0)flame(x,y+.58,-5.51,1.4)
 else{let c=[0x4bdd84,0xeb4c42,0x6564ff][(i+12)%3]
 orb(x,y+.42,-5.65,.304,.339,.317,c)
 cyl(x,y+.81,-5.65,.118,.145,.49,c)
 cyl(x,y+1.1,-5.65,.134,.141,.15,wood)}
 }}
 else{
 for(let j=0;j<4;j++)box(0,.151+j*.268,-3,8.5-j*.66,.32,6.5-j*.75,slate,wall)
 box(0,4.6,-4.41,4.42,8.23,.93,0x7d1740,rough)
 for(let s of [-1,1]){
 cyl(2.44*s,4.45,-4.42,.236,.32,8.88,brass)
 for(let j=0;j<32;j++)cyl(s*(3.74+r()*2),.16+r()*.754,-1+r()*2,.28,.29,.269,gold,solid,8)}}
 flush(root)
 let g=group(root,0,brew?2.73:4.54,brew?-.55:-2.4),c=brew?0x48743a:0x275895
 g.scale.setScalar(brew?1:1.55)
 orb(0,-1.6,0,1.39,1.42,1.01,brew?0x613920:0x45124a,rough)
 orb(0,0,0,1.59,1.6,1.11,c,rough)
 orb(0,-.81,.522,1.43,.93,.95,c,rough)
 for(let s of [-1,1]){
 taper([[s*1.07,.27,0],[s*1.95,.49,0],[s*2.81,1.31,0]],u=>.69*(1-u)+.018,c,rough)
 orb(s*.69,.75,.995,1.021,.285,.37,c,rough,.36*s)
 orb(s*1.28,-1.48,.41,.42,.911,.458,c,rough,s*.43)}
 orb(0,-.78,1.392,1.09,.472,.163,ink)
 for(let i=-4;i<=4;i++)cyl(i*.218,-.668,1.59,.111,.011,i%3?.243:.41,pearl,solid,6)
 taper([[0,.395,1.06],[0,-.184,1.67],[0,-.713,2.112]],u=>.388-.31*u,c,rough)
 if(!brew){
 cyl(0,1.52,0,1.12,1,.647,brass)
 for(let j=0;j<8;j++){
 let x=sin(j*P/4),z=cos(j*P/4)
 cyl(x*1.19,2.28,z*1.19,.018,.429,1.51,brass)
 orb(x*1.19,3,z*1.19,.125,.166,.126,0xffac23,lit)}}
 flush(g)
 for(let s of [-1,1])iris(g,s*.691,.299,.974,.647,2).rotation.z=s*.31
 float(g,g.position.y,.069)
 if(brew){
 orb(0,.65,1.87,1.38,.836,1.38,iron)
 cyl(0,1.12,1.87,1.31,1.27,.418,iron)
 cyl(0,1.341,1.87,1.238,1.238,.023,0x6fff19,lit,36)
 for(let j=0;j<32;j++)orb(.98*sin(j*2.4)*r(),1.372,1.87+.85*cos(j*2.4),.088,.065,.09,0x267d21)
 fx(0,1.57,1.89,5,0x4cff08,.83);flush(root)
 let spoon=group(root,-1.41,1.83,.939)
 beam([0,0,0],[1.43,-.57,1.25],.104,wood)
 orb(1.43,-.57,1.25,.236,.144,.33,wood)
 orb(0,0,0,.276,.297,.264,c,rough);flush(spoon)
 events.push(t=>{spoon.rotation.y=.328*sin(t*2.5);spoon.rotation.x=.117*cos(t*2.5)})
 for(let j=0;j<14;j++){let bubble=fx(0,0,0,.4,0x84ff45)
 events.push(t=>{let u=(j*.618+t*.44)%1;bubble.position.set(.82*cos(j*3+u),1.41+1.58*u,1.85+.692*sin(j*2));bubble.material.opacity=1-u})}
 }}
 let inside=id>=6
 box(0,-.415,0,inside?21:76,.8,inside?24:78,inside?0x82718d:0x264633,inside?road:rough)
 if(!inside){
 box(0,.001,0,6.6,.062,37,id===1?0x776a94:0x605a81,road)
 for(let s of [-1,1])for(let i=0;i<17;i++){
 let z=19-i*2.35,x=s*(id===0||id===3?5.4+r()*5:12+r()*8)
 pine(x,z,7+r()*11)}
 for(let i=0;i<289;i++){
 let x=(r()<.5?-1:1)*(3.51+r()*5),z=14-r()*28
 cyl(x,.192,z,.019,.082,.415,0x337048,solid,4)
 if(i%3===0)orb(x,.431,z,.141,.129,.143,i%2?0xef3356:gold)}
 if([1,4,5].includes(id)){
 for(let i=0;i<4;i++)for(let s of [-1,1]){
 let z=7-i*8.46;house(7.7*s+.73*sin(i*2),z,-s*1.57,i%3)
 lantern(s*3.23,1.26,z)
 cyl(s*3.23,.548,z,.073,.102,1.1,wood)}
 }
 if(id===2||id===5)castle()
 }
 flush(root)
 if(id<2)crescent(id)
 if(id===2||id===5)roundMoon(id===5)
 if(id===3)wizard()
 if(id===4)giant()
 if(inside)hall(id===7)
 flush(root)
 let gateZ=inside?4.6:-10
 const gate=group(root,0,.112,gateZ)
 let mark=new T.Mesh(new T.PlaneGeometry(3.9,3.9),new T.MeshBasicMaterial({map:rune,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}))
 mark.rotation.x=-P/2;gate.add(mark)
 events.push(t=>gate.rotation.y=t*.4)
 const motes=[]
 for(let j=0;j<390;j++)motes.push(r()*28-14,r()*16,r()*36-18)
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(motes,3))
 let points=new T.Points(g,new T.PointsMaterial({size:.115,color:0xbfc6ff,map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));root.add(points)
 events.push(t=>points.position.y=sin(t*.7))
 for(let obj of scene.children.slice(start))if(obj!==root)root.add(obj)
 const walls=blocks.splice(blockStart)
 root.visible=false
 return {root,gateZ,walls,animate:t=>events.forEach(f=>f(t))}
}
