// Districts, built on first visit. All meshes are authored in local coordinates.
function nightWorld(id){
 const start=scene.children.length,blockStart=blocks.length,events=[],root=group(scene)
 const ink=0x100b23,blue=0x2616a8,pearl=0xb9c8ff,amber=0xff9f22,bone=0xead7bf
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
 // A curved cornea with a moving iris beneath the eyelids. Share one program.
 function iris(parent,x,y,z,size,type){
 let eye=group(parent,x,y,z),watch=id===3,slit=type===2&&!watch
 eye.scale.set(size,size*(slit?.75:.93),size*.64)
 const u={gaze:{value:new T.Vector2()},style:{value:watch?3:type},lid:{value:1},time:fxTime,skin:{value:new C([0x4a4678,0x211287,0x302a71,0xbc4a61,0x284096,0x472453,0x1e5692,0x34632c][id])}}
 const mat=new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec3 v;uniform vec2 gaze;uniform float style,lid,time;uniform vec3 skin;
 void main(){
 vec2 uv=v.xy;float h=sqrt(max(0.,1.-uv.x*uv.x));
 float shape=style==2.?h*h:h;
 float edge=shape*.89*lid-abs(uv.y+.06*(1.-lid)*h);
 vec3 col=skin*(.28+1.6*max(0.,v.z)+.27*v.y);
 col+=vec3(.09,.06,.17)*pow(max(0.,1.-v.z),3.);
 col*=.36+.64*smoothstep(.01,.13,abs(edge));
 if(v.z>0.&&edge>0.){
 vec2 p=uv-gaze;
 float d=length(p),a=atan(p.y,p.x);
 float ray=sin(43.*a+sin(7.*a)*3.+d*4.)*.5+sin(83.*a+9.*d)*.5;
 vec3 white=mix(vec3(.26,.17,.48),vec3(.94,.8,1.),v.z);
 vec3 ring=vec3(.27,.12,.58);
 float k=.51;
 if(style==1.){
 k=.58;ring=mix(vec3(.011,.001,.02),vec3(.94,.009,.019),smoothstep(-.2,.2,sin(3.*a+14.*d-time*4.)));
 }else if(style==2.){
 k=1.09;white=vec3(.64,.064,.006);ring=mix(vec3(1.,.89,.09),white,d*d);
 }else if(style==3.){ring=vec3(.95,.44,.03);k=.57;}
 ring*=.91+ray*.17;
 ring*=1.-.86*smoothstep(k-.105,k,d);
 float pupil=style==2.?length(p*vec2(4.5,1.25)):d/(style==1.?.082:style==3.?.286:.365);
 ring=mix(vec3(.008,.003,.021),ring,smoothstep(.95,1.03,pupil));
 col=mix(ring,white,smoothstep(k-.012,k+.015,d));
 col*=.43+.57*smoothstep(0.,.26,edge);
 col+=vec3(1.,.95,.87)*(1.-smoothstep(.059,.102,length(p-vec2(-.137,.193))));
 col+=vec3(.54,.44,.85)*(1.-smoothstep(.025,.051,length(p-vec2(.121,-.106))));
 col+=vec3(.21,.17,.27)*pow(max(v.y,0.),3.);
 }
 gl_FragColor=vec4(col,1.);}`})
 eye.add(new T.Mesh(cornea,mat))
 const phase=watch?x*.49+y*.58:id*.62
 events.push(t=>{
 let p=free?cam.position:hero.position
 let [px,pz]=localPoint(districts[id],p.x,p.z)
 let slide=T.MathUtils.clamp((px-(watch?x:0))*.052,-.31,.31)
 u.gaze.value.set(slide+.048*sin(t*1.72+phase),-.085+.042*sin(t+phase)+T.MathUtils.clamp((p.y-2)*.034,-.14,.24))
 let blink=Math.max(0,1-7.5*Math.abs((t+phase+16)%5.3-2.65))
 u.lid.value=1-blink*blink*(3-2*blink)
 })
 return eye}
 function grin(w,y,z,depth,rows=1){
 const points=(dy,dz)=>Array.from({length:21},(_,j)=>{
 let f=(j-10)/10
 return [f*w,y+f*f*depth+dy*(1-f*f),z+dz-.69*f*f]})
 taper(points(0,0),u=>.035+(.64+rows*.23)*sin(P*u)**.7,ink)
 for(let s of [-1,1]){
 taper(points(s*(rows===2?1.06:.84),.22),u=>.025+.115*sin(P*u),id===1?0x281568:0x493557)
 orb(s*w,y+depth,z-.69,.17,.27,.15,ink,solid,-s*.55)}
 for(let row=0;row<rows;row++)for(let j=-6;j<=6;j++){
 let f=j/6.92,scale=1-.69*f*f,cy=y+depth*f*f+(rows===2?(.49-row*.98)*scale:0)
 let h=(rows===1?1.03:.74)*scale*(1+.075*sin(j*8+row)),cw=w*.138*Math.hypot(1,f*2*depth/w)
 let cz=z+(rows===2?.99:.86)-1.12*f*f
 part(enamel,f*w,cy,cz,cw,h,.32,0xcac8ff,lit,1,1,0,f*.39,Math.atan(f*2*depth/w))
 if(id===0&&j%3===0)orb(f*w-.038,cy+.18,cz+.174,.105,.089,.056,0xffffff,lit)
 }}
 function crescent(k){
 let face=group(root,0,k?15.6:8,k?-19:-4),c=k?blue:0xb0a5df
 face.scale.setScalar(k?1.48:.81)
 taper([[-4.7,.1,0],[-2.9,-2.62,0],[.52,-3.3,0],[3.56,-1.34,0],[3.81,2.38,0],[1.84,4.52,0],[-1.42,5.08,0]],u=>.035+1.94*sin(P*u)**.71,c,k?solid:patina)
 sculpt(.38,-1.44,.52,3.98,2.62,1.81,c,k?solid:patina)
 for(let s of [-1,1]){
 orb(1.63*s+.33,.27,1.18,1.66,1.75,1.15,c,k?solid:patina)
 if(!k){orb(.29+s*1.65,.21,2.24,1.39,.33,.31,ink)
 orb(.29+s*1.65,.47,2.35,1.43,.37,.31,0x36324b)
 orb(.29+s*1.65,.134,2.557,.477,.057,.036,gold,lit)}}
 orb(.18,-.34,2.26,.78,.85,.82,c,patina)
 for(let s of [-1,1]){
 let X=.32+s*1.65
 // Lower lids, dimples, cheek creases, nostrils.
 sculpt(X+s*.69,-.93,1.35,1.28,.91,.65,c,k?solid:patina,.27*s)
 taper([[X-s*1.12,-.32,2.13],[X,-.78,2.27],[X+s*1.19,-.24,1.99]],u=>.021+.14*sin(P*u),k?0x1b124e:0x46305c)
 taper([[X-s*1.26,.91,2.02],[X,1.65,1.94],[X+s*1.15,.84,1.65]],u=>.024+.22*sin(P*u),k?0x281889:0x493663)
 pipe([[s*3.18,-.34,1.87],[s*3.58,-.59,1.65],[s*3.69,-1.16,1.37]],.067,ink)
 sculpt(.18+s*.445,-.581,2.64,.411,.338,.336,c,k?solid:patina)
 orb(.18+s*.42,-.708,2.948,.192,.088,.054,ink,solid,.41*s)
 if(!k){
 for(let j=0;j<3;j++)pipe([[X-.94,.7+j*.14,2.26],[X,1.03+j*.12,2.21],[X+.98,.74+j*.13,2.14]],.04,0x514575)
 for(let j=0;j<11;j++){
 let a=j*2.39
 orb(X+.67*sin(a),-.92+.26*cos(a*3),2.02,.054,.047,.045,j%3?0x66afff:0xf2fcff,lit)}
 }}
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
 box(0,2.4,-17.88,4.23,4.8,.22,wood,rough)
 for(let j=-5;j<=5;j++)box(j*.362,2.73,-17.68,.083,5.47,.129,iron)
 for(let s of [-1,1]){
 box(2.35*s,2.52,-17.79,.58,5.04,.71,edge,wall)
 lantern(2.35*s,3.48,-17.16)}
 for(let j=0;j<13;j++){
 let a=j*P/12;box(2.38*cos(a),4.63+2.38*sin(a),-17.79,.66,.55,.72,edge,wall,a-P/2)}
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
 sculpt(0,0,0,5,5,4.61,k?0xb0519c:0x5252b1,patina)
 sculpt(0,.01,4.59,.78,1.23,.81,k?0xaa589e:0x46327a,patina)
 let clay=k?0xaa589e:0x5257ad
 for(let s of [-1,1]){
 sculpt(s*2.81,-.65,3.54,1.49,1.16,.821,clay,patina,s*.21)
 sculpt(s*.51,-.47,4.87,.49,.33,.41,clay)
 orb(s*.445,-.61,5.25,.182,.096,.071,ink,solid,s*.43)
 taper([[.68*s,-.79,4.82],[1.37*s,-1.15,4.39],[1.8*s,-1.92,4.11]],u=>.016+.096*sin(u*P),k?0x763352:0x26234b)
 for(let j=0;j<2;j++)pipe([[s*3.08,-1.47-j*.18,3.71],[s*3.57,-1.13-j*.14,3.56],[s*3.79,-.56-j*.11,3.39]],.051,ink)
 if(k){
 sculpt(s*1.86,1.07,4.04,1.46,.719,.544,clay,patina,-.19*s)
 taper([[.41*s,1.6,4.41],[s*1.64,2.18,4.01],[s*3.29,1.39,3.41]],u=>.03+.179*sin(u*P),0x40142f)
 pipe([[.49*s,.62,4.61],[s*1.73,.41,4.67],[s*3.19,.67,3.99]],.092,0xff884f,lit)
 }else{
 for(let j=0;j<6;j++){
 let a=j*.8,xx=s*(2.45+.69*cos(a)),yy=2.69+.67*sin(a),zz=4.61*Math.sqrt(1-(xx*xx+yy*yy)/25)
 orb(xx,yy,zz,.263,.236,.149,0x252044,rough)}
 }}
 if(k){
 taper([[.02,.19,4.95],[.34,-.21,5.48],[1.22,-.32,5.96],[1.54,.02,6.11]],u=>.55-.39*u,clay,patina)
 taper([[-2.63,-1.45,3.95],[-1.4,-2.16,4.19],[0,-2.39,4.15],[1.43,-2.04,4.13],[2.7,-1.21,3.89]],u=>.031+.375*sin(P*u),ink)
 for(let j of [-2,-1,1])box(j*.47,-2.04+.067*j*j,4.42,.372,.38,.161,pearl,solid,j*.17)
 }
 if(k){
 for(let s of [-1,1]){
 pipe([[.45*s,.6,4.49],[1.89*s,1.39,4.51],[3.21*s,.73,3.71]],.19,ink)
 pipe([[.47*s,.54,4.55],[1.76*s,.24,4.61],[3.21*s,.71,3.76]],.097,0xef88ea,lit)}
 pipe([[-2.59,-1.46,3.77],[0,-2.43,4.27],[2.59,-1.46,3.77]],.34,ink)
 for(let i=-3;i<=3;i++){let y=5.48-i*i*.108
 cyl(i*1.05,y,0,.192,.214,1.77,0xff87a8)
 for(let k=0;k<4;k++)orb(i*1.05+.173*sin(k*1.7),y+.69-.122*(k%2),.177*cos(k*1.7),.059,.234+.136*sin(k+1),.059,0xffc7cf)
 orb(i*1.05,y+1.23,0,.145,.422,.155,0xffbe2e,lit)
 let aura=fx(i*1.05,y+1.23,0,2.58,0xff6714);f.add(aura)
 events.push(t=>aura.material.opacity=.71+.193*sin(t*6.8+i*2.4))}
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
 let f=group(root,0,0,-38),c=0x385acc
 cyl(0,12,0,7.4,11,25,c,patina)
 sculpt(0,23,0,10.45,12,8.17,c,patina)
 orb(0,22,8,2.4,3.8,1.93,c,patina)
 for(let s of [-1,1]){
 orb(s*8,25,0,4.4,13,5,c,patina,-s*.34)
 orb(s*4.43,28,7.32,5.63,1.14,1.47,c,patina,s*.41)
 pipe([[s*3.4,18,8],[s*1.6,18.86,8.84],[0,18.55,9]],.52,ink)}
 // Basalt brow and branching fissures, fitted to the head ellipsoid.
 sculpt(0,16.9,6.78,4.38,1.88,1.41,c)
 for(let s of [-1,1]){
 sculpt(s*5.7,21.52,6.61,3.26,2,1.28,c,patina,s*.45)
 sculpt(s*1.6,20.66,8.48,1.44,.95,1.23,c)
 orb(s*1.53,20.33,9.52,.68,.343,.215,ink,solid,.34*s)
 taper([[s*.44,26.49,8.96],[s*4.86,28.27,8.12],[s*9.67,30.77,6.62]],u=>.096+.68*sin(u*P),0x20234e)
 for(let j=0;j<3;j++)pipe([[s*1.69,23.68-j*.34,8.26],[s*4.48,22.72-j*.34,8.16],[s*7.61,24.04-j*.34,7.23]],.106,0x182350)
 for(let j=0;j<7;j++){
 let ridge=[]
 for(let k=0;k<8;k++){
 let x=s*(.38+j*.91+.36*sin(k*2+j)),y=34.42-j*.54-k*.68,z=8.17*Math.sqrt(Math.max(.01,1-(x/10.45)**2-((y-23)/12)**2))
 ridge.push([x,y,z+.09])}
 pipe(ridge,.055+j%2*.036,0x5f93ff,lit)}
 for(let j=0;j<6;j++){
 let path=[]
 for(let k=0;k<10;k++){
 let y=.46+1.57*k,x=s*(.4+j*1.29+.72*sin(k*2.73+j*4.7)+.21*cos(k*3-j)),z=Math.sqrt(Math.max(1,(11-(y+.5)*.144)**2-x*x))
 path.push([x,y,z+.08])}
 pipe(path,.088,0x3256ff,lit)
 for(let m of [2,6]){
 let [x,y,z]=path[m]
 pipe([[x,y,z],[x+.57*s,y+.43,z-.22],[x+s*.91,y+.56,z-.46],[x+s*1.23,y+1.41,z-.81]],.064,0x577eff,lit)}}
 }
 flush(f)
 for(let s of [-1,1]){let eye=iris(f,4.44*s,25,7.7,3.51,2);eye.rotation.z=.25*s}
 let hand=group(root,-17,18,-32)
 sculpt(0,0,0,6.45,7.5,3.2,c,patina)
 for(let j=-1;j<2;j++)pipe([[-4.8,1+j,2.17],[-2,1.34+j,3.16],[.5,.28+j,3.37],[3.65,-.21+j,2.78]],.104,0x555bfc,lit)
 for(let j=-2;j<=2;j++){
 let l=11-1.42*Math.abs(j)
 orb(j*3.25,l*.69,0,1.51,l*.67,1.81,c,patina,-.128*j)
 for(let h of [.53,.87,1.11])orb(j*3.25+j*.128*l*(h-.69),l*h,0,1.47,.38,1.78,c,patina,j*.068)}
 cyl(0,-11,0,4.8,6,16,c,patina)
 flush(hand)
 events.push(t=>{hand.rotation.z=.17*sin(1.63*t);hand.position.y=18+1.23*sin(t*.89)})
 }
 function skull(x,y,z,f){
 orb(x,y,z,.41*f,.45*f,.371*f,bone,rough)
 orb(x,y-.296*f,z,.312*f,.246*f,.311*f,bone)
 for(let s of [-1,1]){
 orb(x+s*.173*f,y,z+.312*f,.143*f,.155*f,.096*f,ink)
 orb(x+s*.173*f,y,z+.41*f,.051*f,.052*f,.017*f,0xd78aff,lit)}
 for(let s of [-1,1]){
 orb(x+s*.042*f,y-.162*f,z+.347*f,.038*f,.059*f,.022*f,ink,solid,.41*s)
 orb(x+s*.263*f,y-.153*f,z+.22*f,.101*f,.078*f,.081*f,bone)
 orb(x+s*.161*f,y+.149*f,z+.325*f,.176*f,.056*f,.068*f,bone,solid,s*.32)}
 for(let i=-2;i<=2;i++)box(x+i*.09*f,y-.346*f,z+.291*f,.029*f,.12*f,.08*f,ink)}
 function wizard(){
 let g=group(root,-1.26,0,1.42)
 cyl(0,1.3,0,.49,.82,2.49,0x231159,rough,16)
 skull(0,2.71,0,1.54)
 orb(0,2.248,.569,.393,.181,.137,ink)
 for(let i=-3;i<=3;i++){
 let u=i*.104,depth=.733-.119*(i/3)**2
 part(enamel,u,2.311+.037*(i/3)**2,depth,.098,.125,.11,bone)
 part(enamel,u,2.166+.029*(i/3)**2,depth-.017,.093,.092,.098,bone)}
 pipe([[-.391,2.39,.428],[-.317,2.103,.573],[0,2.066,.619],[.317,2.103,.573],[.391,2.39,.428]],.073,bone)
 orb(0,3.16,0,1.22,.13,1.14,0x22124f)
 taper([[0,3.16,0],[.016,4.06,0],[.44,4.89,0],[.22,5.41,0]],u=>.78*(1-u)+.01,0x2a147a,rough)
 for(let s of [-1,1]){
 orb(.64*s,1.87,.22,.316,.73,.331,0x2b176b,rough,s*.42)
 orb(s*.686,1.656,.58,.161,.194,.23,bone)
 orb(s*.544,1.854,.736,.072,.139,.081,bone,solid,s*.59)}
 cyl(-.76,1.86,.774,.27,.198,.566,edge)
 cyl(-.76,2.15,.774,.225,.225,.012,0xab38ff,lit)
 // Embroidered cuffs, piped cloak folds and a clasp below the jaw.
 for(let j=0;j<14;j++){
 let a=j*tau/14
 pipe([[.528*sin(a),2.27,.528*cos(a)],[.672*sin(a+.11),1.35,.672*cos(a+.11)],[.826*sin(a),.18,.826*cos(a)]],.027,j%2?0x5849a8:0x483287)
 for(let h of [.31,.4]){
 let u=a+.042
 orb(.798*sin(u),h,.798*cos(u),.028,.051,.028,0xf5bd6c,lit)}
 }
 for(let [y,r] of [[.17,.838],[.48,.786],[1.41,.664],[3.3,.77],[3.5,.71]]){
 part(new T.TorusGeometry(r,.034,6,32),0,y,0,1,1,1,0xf4ae44,solid,1,1,P/2)}
 for(let j=0;j<19;j++){
 let y=.46+(j%4)*.378,a=j*2.39,d=.863-y*.129
 orb(d*sin(a),y,d*cos(a),.039,.06,.044,0x927aff,lit)}
 for(let s of [-1,1]){
 pipe([[s*.52,2.25,.25],[s*.39,2.08,.56],[0,1.92,.67]],.043,gold)
 for(let j=0;j<4;j++)orb(.683*s,1.55+j*.081,s<0?1.007:.789,.154,.037,.073,bone)
 for(let j=0;j<3;j++)orb(.614*s,1.41+j*.086,.48,.316,.044,.252,0xdb9929,solid,s*.36)}
 orb(0,1.92,.694,.184,.198,.064,gold)
 orb(0,1.92,.751,.117,.137,.071,0x906aff,lit)
 orb(0,3.407,.773,.183,.182,.087,gold)
 orb(0,3.407,.837,.135,.137,.092,0x8c58ff,lit)
 for(let j=0;j<8;j++){
 let y=3.68+j*.163,x=.22+.17*sin((y-4.1)*3),z=.618-j*.061
 box(x+.132*sin(j*2.4),y,z,.083,.086,.036,gold,lit,P/4)}
 for(let y of [1.617,2.139])cyl(-.76,y,.774,y>2?.281:.232,y>2?.281:.232,.042,brass)
 pipe([[-.961,2.04,.774],[-1.236,2.038,.774],[-1.26,1.79,.774],[-.936,1.712,.774]],.053,brass)
 for(let j=0;j<6;j++){
 let puff=fx(0,0,0,.42,0xc37dff,.5);g.add(puff)
 events.push(t=>{let u=(j/6+t*.36)%1;puff.position.set(-.76-.2*u+.062*sin(t*4+u*5),2.17+u*.88,.79);puff.material.opacity=.56*(1-u)})}
 g.add(fx(0,2.81,.66,1.58,0xb625ff,1))
 flush(g);float(g,.08,.066)
 let sk=group(root,1.43,0,-1.23)
 skull(0,2.29,0,1.16)
 cyl(0,1.47,0,.076,.056,1.19,bone)
 for(let j=0;j<5;j++)for(let s of [-1,1])pipe([[0,1.99-.159*j,-.08],[s*.38,1.89-.159*j,0],[s*.046,1.84-.159*j,.169]],.044,bone)
 for(let j=0;j<9;j++)orb(0,1.012+j*.11,-.066,.099,.063,.098,bone)
 for(let s of [-1,1]){
 orb(.162*s,1.008,0,.177,.125,.11,bone,solid,s*.32)
 beam([0,2,.088],[s*.38,1.95,0],.089,bone)
 orb(.39*s,1.95,0,.106,.116,.103,bone)}
 flush(sk)
 for(let s of [-1,1]){
 let leg=group(sk,s*.18,1,0),arm=group(sk,s*.39,1.94,0)
 cyl(0,-.46,0,.059,.073,.906,bone);orb(0,-.46,0,.097,.097,.091,bone);orb(0,-.91,.083,.101,.082,.226,bone);flush(leg)
 pipe([[0,0,0],[s*.17,-.492,0],[s*.138,-.81,.277]],.061,bone)
 orb(s*.17,-.492,0,.088,.089,.091,bone)
 orb(s*.134,-.816,.287,.089,.089,.093,bone)
 for(let j=0;j<4;j++)orb(s*.129+(j-1.5)*.041,-.889,.321,.019,.081,.024,bone)
 flush(arm)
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
 let g=group(root,0,brew?2.73:4.54,brew?-.55:-2.4),c=brew?0x699534:0x227ab4
 g.scale.setScalar(brew?1:1.55)
 orb(0,-1.6,0,1.39,1.42,1.01,brew?0x613920:0x45124a,rough)
 sculpt(0,0,0,1.59,1.6,1.11,c,patina)
 sculpt(0,-.81,.522,1.43,.93,.95,c,patina)
 for(let s of [-1,1]){
 taper([[s*1.07,.27,0],[s*1.95,.49,0],[s*2.81,1.31,0]],u=>.69*(1-u)+.018,c,patina)
 orb(s*.69,.75,.995,1.021,.285,.37,c,patina,.36*s)
 orb(s*1.28,-1.48,.41,.42,.911,.458,c,patina,s*.43)}
 orb(0,-.78,1.392,1.09,.472,.163,ink)
 for(let i=-4;i<=4;i++)cyl(i*.218,-.668,1.59,.111,.011,i%3?.243:.41,pearl,solid,6)
 taper([[0,.395,1.06],[0,-.184,1.67],[0,-.713,2.112]],u=>.388-.31*u,c,patina)
 if(!brew){
 cyl(0,1.52,0,1.12,1,.647,brass)
 for(let j=0;j<8;j++){
 let x=sin(j*P/4),z=cos(j*P/4)
 let h=j%2?1.49:1.88
 cyl(x*1.19,1.565+h*.5,z*1.19,.018,.429,h,brass)
 orb(x*1.19,1.96,z*1.19,.155,.238,.155,0xffba39,solid)
 orb(x*1.19,1.565+h,z*1.19,.125,.166,.126,0xffac23,lit)}}
 let goldTrim=0xffb837,accent=brew?0xb7ff40:0xf43654
 for(let s of [-1,1]){
 taper([[s*1.24,.23,.47],[s*1.82,.474,.361],[s*2.57,1.12,.099]],u=>.269*(1-u)+.008,brew?0x774538:0x553881)
 pipe([[s*1.37,.23,.623],[s*1.89,.57,.399],[s*2.42,1.037,.182]],.047,c)
 part(new T.TorusGeometry(.181,.044,7,18),s*1.882,.021,.276,1,1,1,goldTrim,solid)
 orb(s*1.88,-.172,.28,.064,.109,.063,accent,lit)
 sculpt(s*1.04,-.278,.942,.553,.411,.341,c,patina,s*.27)
 for(let j=0;j<3;j++){
 taper([[s*.25,-.089-j*.098,1.362],[s*.683,-.218-j*.089,1.335],[s*1.284,.096-j*.064,1.185]],u=>.011+.032*sin(P*u),brew?0x17331c:0x132344)}
 taper([[s*.048,.532,1.422],[s*.669,.858,1.371],[s*1.52,1.16,.857]],u=>.023+.117*sin(u*P),brew?0x193422:0x112354)
 sculpt(s*.238,-.327,1.761,.237,.153,.194,c)
 orb(s*.248,-.361,1.941,.091,.057,.032,ink,solid,s*.37)
 for(let j=0;j<6;j++)orb(s*(.87+.263*sin(j*2.4)),-.338+.149*cos(j),1.264,.038,.033,.039,brew?0x779333:0x487cc6)
 taper([[s*.08,-1.26,1.22],[s*.78,-1.04,1.27],[s*1.18,-.517,1.167]],u=>.03+.067*sin(P*u),c,patina)
 taper([[s*.843,-1.13,1.332],[s*.954,-.858,1.597],[s*.959,-.496,1.758]],u=>.148*(1-u)+.006,0xffedc4)
 for(let j=0;j<3;j++)cyl(s*(.126+j*.233),-1.026+j*.019,1.558,.016,.115,.196+j*.037,0xffedda,solid,9)
 for(let j=0;j<8;j++){
 let u=j/7
 orb(s*1.078*u,-2.084+.552*u*u,1.014-.283*u*u,.094,.084,.085,goldTrim)}
 if(!brew){
 orb(s*1.45,-2.131,.841,.374,.314,.361,c,patina)
 for(let j=-1;j<3;j++)orb(s*(1.412+j*.132),-2.268,1.073,.089,.222,.102,c,patina)
 sculpt(s*1.206,-1.33,.291,.672,.42,.727,0x712144,rough,s*.394)
 for(let j=0;j<6;j++)orb(s*(.93+j*.14),-1.34+.174*sin(j*.64),.954-j*.051,.076,.084,.076,goldTrim)
 }}
 orb(0,-2.136,1.035,.243,.29,.12,goldTrim)
 orb(0,-2.133,1.121,.164,.203,.074,accent,lit)
 for(let j=0;j<3;j++)pipe([[-.57,.984+.112*j,.795],[0,1.052+.111*j,.887],[.57,.984+.112*j,.795]],.026,brew?0x21391c:0x142447)
 if(!brew){
 for(let h of [1.249,1.74])cyl(0,h,0,1.171,1.16,.095,goldTrim,solid,32)
 for(let j=0;j<16;j++){
 let a=j*P/8
 orb(1.126*sin(a),1.518,1.126*cos(a),.106,.151,.106,j%2?0x34ddff:accent,lit)}
 box(0,1.916,1.409,.424,.424,.12,goldTrim,solid,P/4)
 box(0,1.916,1.478,.321,.321,.109,accent,lit,P/4)}
 flush(g)
 for(let s of [-1,1])iris(g,s*.691,.299,.974,.647,2).rotation.z=s*.31
 float(g,g.position.y,.069)
 if(brew){
 orb(0,.65,1.87,1.38,.836,1.38,iron)
 cyl(0,1.12,1.87,1.31,1.27,.418,iron)
 part(new T.TorusGeometry(1.25,.135,8,36),0,1.48,1.87,1,1,1,iron,solid,1,1,P/2)
 cyl(0,1.514,1.87,1.238,1.238,.023,0x6fff19,lit,36)
 for(let j=0;j<32;j++)orb(.98*sin(j*2.4)*r(),1.543,1.87+.85*cos(j*2.4),.088,.065,.09,0x267d21)
 fx(0,1.57,1.89,5,0x4cff08,.83);flush(root)
 let spoon=group(root,-1.41,1.83,.939)
 beam([0,0,0],[1.43,-.57,1.25],.104,wood)
 orb(1.43,-.57,1.25,.236,.144,.33,wood)
 orb(0,0,0,.276,.297,.264,c,patina)
 for(let i=0;i<4;i++)orb(-.06,.174-i*.102,.222,.211,.071,.089,c,patina,.153)
 orb(.201,.09,.133,.109,.177,.13,c,patina,.616);flush(spoon)
 events.push(t=>{spoon.rotation.y=.328*sin(t*2.5);spoon.rotation.x=.117*cos(t*2.5)})
 for(let j=0;j<14;j++){let bubble=fx(0,0,0,.4,0x84ff45)
 events.push(t=>{let u=(j*.618+t*.44)%1;bubble.position.set(.82*cos(j*3+u),1.54+1.58*u,1.85+.692*sin(j*2));bubble.material.opacity=1-u})}
 }}
 let inside=id>=6
 if(inside)box(0,-.415,0,21,.8,24,0x82718d,road)
 if(!inside){

 for(let s of [-1,1])for(let i=0;i<17;i++){
 let z=19-i*2.35+1.09*sin(i*7+s),x=s*(id===0||id===3?5.4+r()*5:12+r()*8)
 let h=7+r()*11,b=districts[id]
 let wx=b.x+b.c*x+b.s*z,wz=b.z-b.s*x+b.c*z
 if(!nearTrail(wx,wz,3.8)&&!closeLine(river,wx,wz,3.6))pine(x,z,h,elevation(wx,wz)-elevation(b.x,b.z))}
 for(let i=0;i<289;i++){
 let x=(r()<.5?-1:1)*(3.51+r()*5),z=14-r()*28,district=districts[id]
 let y=elevation(district.x+district.c*x+district.s*z,district.z+district.c*z-district.s*x)-elevation(district.x,district.z)
 cyl(x,y+.192,z,.019,.082,.415,0x337048,solid,4)
 if(i%3===0)orb(x,y+.431,z,.141,.129,.143,i%2?0xef3356:gold)}
 if([1,4,5].includes(id)){
 for(let i=0;i<4;i++)for(let s of [-1,1]){
 let z=7-i*8.46+s*1.18;house(8.13*s+.97*sin(i*2+id),z,-s*P/2,(id===1?9:id===4?17:25)+i*2+(s+1)/2)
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
 // Give the halls a roofline, an entrance and masonry shared with the castles.
 if(inside){
 for(let side of [-1,1]){
 tower(side*9.54,0,11.02,1.46,12.58)
 box(side*7,5.75,12.12,5.6,11.48,.78,slate,wall)
 for(let y of [.62,7.44,11.2])box(side*7,y,12.61,5.72,.24,.43,edge,wall)
 for(let j=0;j<5;j++){
 let a=(j+.5)*P/10
 box(side*4.52*cos(a),7.26+4.41*sin(a),12.38,1.47,.84,.97,edge,wall,side*(a-P/2))}
 box(side*4.34,6.21,12.67,.43,12.4,.51,edge,wall)
 box(side*5.31,14.05,1,11.69,.55,24.83,0x353461,tile,-side*.39)
 for(let j=0;j<9;j++)box(side*(j+.5)*.57,12.36+(8-j)*.225,12.41,.63,1.33+(8-j)*.45,.74,slate,wall)
 lantern(side*4.42,3.29,13.13)}
 rosette(0,13.56,12.92,1.26)
 }

 flush(root)
 const motes=[]
 for(let j=0;j<390;j++)motes.push(r()*28-14,r()*16,r()*36-18)
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(motes,3))
 let points=new T.Points(g,new T.PointsMaterial({size:.115,color:0xbfc6ff,map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));root.add(points)
 events.push(t=>points.position.y=sin(t*.7))
 for(let obj of scene.children.slice(start))if(obj!==root)root.add(obj)
 const walls=blocks.splice(blockStart)
 root.visible=false
 return {root,walls,animate:t=>events.forEach(f=>f(t))}
}
