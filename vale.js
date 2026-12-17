const T=THREE, P=Math.PI,tau=P*2,{sin,cos}=Math,V=T.Vector3,C=T.Color,$=id=>document.getElementById(id)
let seed=68;function r(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
const scene=new T.Scene,cam=new T.PerspectiveCamera(64,1,.06,550),renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
document.body.append(renderer.domElement)
let quality=1.55,slowFrames=0;function resize(){cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.8?72:60;cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,quality,Math.sqrt(1450000/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight)}
onresize=resize;resize()
scene.fog=new T.FogExp2(0x8976d9,.0115)
const ambient=new T.HemisphereLight(0xc3baff,0x75518c,1.35),key=new T.DirectionalLight(0xb7caff,2.1)
key.position.set(-20,35,12);scene.add(ambient,key)
// Fixed moonlight shadow atlas. Animated characters use soft contact shadows.
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
key.castShadow=true
key.target.position.set(0,0,44)
key.position.set(-68,119,108)
scene.add(key.target)
Object.assign(key.shadow.camera,{left:-112,right:112,top:112,bottom:-112,near:1,far:300})
key.shadow.camera.updateProjectionMatrix()
key.shadow.mapSize.set(2048,2048)
key.shadow.bias=-.00023
key.shadow.normalBias=.068
key.shadow.radius=1.6
const fxTime={value:0}
function embellish(material){
 material.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 wPos;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n wPos=(modelMatrix*vec4(transformed,1.)).xyz;')
 shader.fragmentShader='varying vec3 wPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 float rim=1.-abs(dot(normal,normalize(vViewPosition)));
 float sheen=rim*rim*rim;
 outgoingLight+=vec3(.078,.103,.241)*sheen*(.38+diffuseColor.rgb);
 vec3 wp=wPos;
 if(abs(wp.x)<4.4 && wp.z<25. && wp.z>-16.){
  float dz=mod(wp.z-1.,4.)-2.;
  vec3 delta=vec3(abs(wp.x)-2.65,wp.y-.35-(24.-wp.z)*.1,dz);
  outgoingLight+=vec3(.078,.073,.68)*(.082+diffuseColor.rgb)*smoothstep(1.0,2.4,abs(wp.x))/(dot(delta,delta)*2.+.48);
 }
 if(wp.z>78. && wp.z<95. && abs(wp.x-14.)<3.){
 float edge=abs(abs(wp.x-14.)-1.83);
 outgoingLight+=vec3(.54,.155,.018)*(.16+diffuseColor.rgb)/(.63+edge*edge+pow(abs(mod(wp.z-78.725,2.55)-1.275),2.));}
 #include <opaque_fragment>`)
 }}
// Luminous highlights, soft contrast and edge shading at reduced resolution.
const frame=new T.WebGLRenderTarget(1,1,{samples:renderer.capabilities.isWebGL2?2:0})
const bloomA=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),bloomB=bloomA.clone()
const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),screen=new T.PlaneGeometry(2,2)
const vs='varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'
function pass(uniforms,fs){return new T.Mesh(screen,new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,vertexShader:vs,fragmentShader:'varying vec2 coord;uniform sampler2D tex;'+fs}))}
const bright=pass({tex:{value:frame.texture}},`
void main(){
 vec3 c=texture2D(tex,coord).rgb;
 gl_FragColor=vec4(c*smoothstep(.35,.91,max(c.r,max(c.b,c.g))),1.);
}`)
const blur=pass({tex:{value:bloomA.texture},axis:{value:new T.Vector2()}},`
uniform vec2 axis;
void main(){
 vec3 c=texture2D(tex,coord).rgb*.227;
 c+=(texture2D(tex,coord+axis*1.3846).rgb+texture2D(tex,coord-axis*1.3846).rgb)*.3162;
 c+=(texture2D(tex,coord+axis*3.2308).rgb+texture2D(tex,coord-axis*3.2308).rgb)*.0703;
 gl_FragColor=vec4(c,1.);
}`)
const grade=pass({tex:{value:frame.texture},bloom:{value:bloomA.texture}},`
uniform sampler2D bloom;
void main(){
 vec3 c=texture2D(tex,coord).rgb;
 vec3 light=texture2D(bloom,coord).rgb;
 c+=light*.365;
 vec2 p=coord-.5;
 c*=1.07-.69*dot(p,p);
 c=pow(max(c,vec3(.0)),vec3(1.055,1.04,1.04));
 c+=vec3(.003,.001,.009);
 c=mix(c,1.-exp(-c*1.75),smoothstep(.48,1.38,c)*.69);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`)
function paint(){
 const {width:w,height:h}=renderer.domElement
 let x=Math.max(2,w>>2),y=Math.max(2,h>>2)
 frame.setSize(w,h);bloomA.setSize(x,y);bloomB.setSize(x,y)
 renderer.setRenderTarget(frame);renderer.render(battle.active?battle.world:scene,cam)
 renderer.setRenderTarget(bloomA);renderer.render(bright,ortho)
 let u=blur.material.uniforms
 u.tex.value=bloomA.texture;u.axis.value.set(1.64/x,0)
 renderer.setRenderTarget(bloomB);renderer.render(blur,ortho)
 u.tex.value=bloomB.texture;u.axis.value.set(0,1.64/y)
 renderer.setRenderTarget(bloomA);renderer.render(blur,ortho)
 renderer.setRenderTarget(null);renderer.render(grade,ortho)}

function canvas(n,draw){let c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=n>=256?4:1;return t}
function grain(g,n,s){let a=g.getImageData(0,0,n,n);for(let i=0;i<a.data.length;i+=4){let d=(r()-.5)*s;for(let j=0;j<3;j++)a.data[i+j]+=d}g.putImageData(a,0,0)}
function stone(rows,cols){return canvas(512,(g,n)=>{
g.fillStyle='#24212f';g.fillRect(0,0,n,n)
for(let j=0;j<rows;j++){let h=n/rows,w=n/cols,y=j*h,x=-w*(j%2)/2
for(let i=0;i<cols;i++){let b=i==cols-1?n-w*(j%2)/2-x:w*(.7+r()*.6)
for(let a of [x,x+n]){let l=42+35*r(),grad=g.createLinearGradient(a,y,a+6,y+h);[l+31,l,l-8,l-39].forEach((v,k)=>grad.addColorStop([0,.17,.78,1][k],'hsl(245,8%,'+v+'%)'));g.fillStyle=grad;g.beginPath();g.roundRect(a+1.6,y+1.6,b-3.2,h-3.2,4+r()*5);g.fill();g.strokeStyle='#ffffff38';g.stroke()}
x+=b}}
for(let i=0;i<16000;i++){g.fillStyle=r()<.5?'#120c2420':'#ffffff15';g.fillRect(r()*n,r()*n,r()*15,r()*6)}grain(g,n,76)})}
const wall=stone(10,5),road=stone(8,6),tile=stone(14,11),rough=canvas(256,(g,n)=>{g.fillStyle='#aaa';g.fillRect(0,0,n,n);for(let j=0;j<7000;j++){g.fillStyle=r()<.5?'#19152940':'#fff4';g.fillRect(r()*n,r()*n,r()*8,r()*13)}grain(g,n,95)})
// Small shared meshes and a repeatable mineral pattern for the celestial figures.
const cornea=new T.SphereGeometry(1,32,20),enamel=new T.BoxGeometry(1,1,1,4,4,3)
{
 const p=enamel.attributes.position
 for(let i=0;i<p.count;i++){
 let v=new V().fromBufferAttribute(p,i),q=v.clone().clampScalar(-.31,.31)
 v.sub(q).normalize().multiplyScalar(.19).add(q)
 p.setXYZ(i,v.x*(1+.09*v.y),v.y,v.z)}
 enamel.computeVertexNormals()
}
const patina=canvas(512,(g,n)=>{
 let img=g.createImageData(n,n),d=img.data
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
 let u=tau*i/n,v=tau*j/n,k=(i+j*n)*4
 let a=u*4+sin(v*5+sin(u*3))+sin(u*19+v*12)*.17+.083*sin(61*u-44*v)
 let b=v*6+cos(a*1.5+u)+.17*sin(u*13-v*17)
 let h=.48*sin(2*a+sin(b*2))+.31*cos(3*b-a)+.13*sin(9*a+7*b)+.08*cos(22*a-13*b)
 let vein=Math.pow(1-Math.abs(h),9),m=162+53*h+99*vein+15*sin(87*u+33*v)
 d[k]=m*.961;d[k+1]=m;d[k+2]=m+38*vein;d[k+3]=255}
 g.putImageData(img,0,0)
})
const sculptGeo=new T.SphereGeometry(1,32,22)
function sculpt(x,y,z,w,h,d,c,m=patina,rz=0){
 part(sculptGeo,x,y,z,w,h,d,c,m,1.6,1,0,0,rz)}

const halo=canvas(128,g=>{let f=g.createRadialGradient(64,64,0,64,64,64);[1,.52,.15,0].forEach((v,i)=>f.addColorStop([0,.13,.43,1][i],'rgba(255,255,255,'+v+')'));g.fillStyle=f;g.fillRect(0,0,128,128)})
function glow(x,y,z,size,color,opacity=.65,map=halo){let s=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));s.position.set(x,y,z);s.scale.setScalar(size);scene.add(s);return s}
const sky=new T.Mesh(new T.SphereGeometry(390,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{night:{value:0},mixNight:{value:0},tint:{value:0},time:{value:0},day:{value:0}},vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
varying vec3 v;uniform float time,day,night,mixNight,tint;
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
float fb(vec2 p){float f=0.,a=.55;for(int i=0;i<6;i++){f+=a*noise(p);p=mat2(1.7,-1.2,1.2,1.7)*p;a*=.51;}return f;}
void main(){vec3 d=normalize(v);float h=max(d.y,0.);vec2 p=d.xz/(h+.16);
float f=fb(p*1.65+time*.009);vec3 c=mix(vec3(.89,.43,.66),vec3(.014,.011,.078),smoothstep(-.12,.51,h));
c+=vec3(.27,.105,.52)*smoothstep(.39,.8,f)*(.5+h);c=mix(c,vec3(.11,.21,.56)+vec3(.6,.5,.5)*smoothstep(.43,.88,f),day);
vec2 q=d.xy/(abs(d.z)+.6)*310.;float star=hash(floor(q));c+=(1.-day)*step(.983,star)*(1.-smoothstep(.02,.31,length(fract(q)-.5)))*(.8+.24*sin(time*2.+star*490.));
vec3 m=normalize(vec3(-.216,.448,-1.));float a=distance(d,m);float b=fb(d.xy*19.);c+=(1.-day)*(vec3(.32,.33,.68)*exp(-a*7.)+vec3(.5,.4,.7)*exp(-abs(a-.119)*80.));
c=mix(c,vec3(.54,.51,.89)+vec3(.51,.5,.18)*smoothstep(.27,.75,b)+(a*.8), (1.-day)*(1.-smoothstep(.117,.12,a)));
float curtain=sin(p.x*3.7+p.y*1.6+f*3.+time*.13);
float band=exp(-abs(h-.385-.14*curtain)*10.);
c+=vec3(.017,.34,.31)*band*(.43+.4*sin(p.x*17.+f*6.+time*.18))*(1.-day)*smoothstep(.13,.25,a);
c=mix(c,vec3(.83,.58,.94),.26*exp(-abs(d.y)*12.));
if(mixNight>0.){
 vec3 oldSky=c;
 vec2 uv=vec2(d.x,d.y-.49);
 float rho=length(uv),ang=atan(uv.y,uv.x);
 float shade=smoothstep(.35,.8,f);
 vec3 nebula=vec3(.014,.009,.067)+vec3(.31,.091,.68)*shade;
 vec3 base=nebula;
 if(night==2.)nebula+=vec3(.71,.093,.37)*smoothstep(.46,.79,f);
 if(night==3.||night==6.){
 float swirl=.5+.5*cos(ang*6.+rho*24.+f*4.-time*.54);
 nebula=vec3(.009,.008,.047)+vec3(.134,.127,.91)*swirl*swirl*(.25+shade);
 if(night==6.)nebula+=vec3(.33,.56,.95)*pow(hash(vec2(floor(ang*163.),floor(rho*8.-time*.91))),18.)*smoothstep(.22,.6,rho);
 }
 c=mix(base,nebula,tint)+step(.975,star)*(1.-smoothstep(.025,.34,length(fract(q)-.5)))*(.82+.21*sin(time*2.+star*490.));
 c+=vec3(.311,.136,.711)*exp(-abs(d.y)*7.);
 c=mix(oldSky,c,mixNight);
}
gl_FragColor=vec4(pow(max(vec3(.0),c),vec3(2.2)),1.);}`}))
scene.add(sky)
// Batch static geometry with independent texture scales and vertex colours.
let elevation=()=>0,anchorHeight=null
const batches=new Map,solid='lit',lit='light',cube=new T.BoxGeometry,smallOrb=new T.SphereGeometry(1,6,4),ballGeo=new T.SphereGeometry(1,12,9),shapes={}
function part(geo,x,y,z,w,h,d,c,mat=solid,u=1,v=1,rx=0,ry=0,rz=0){
let b=batches.get(mat);if(!b){b={offsets:[],p:[],n:[],c:[],uv:[],i:[]};batches.set(mat,b)}
b.offsets.push(b.p.length,anchorHeight??elevation(x,z))
let q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),a=geo.attributes,k=b.p.length/3,color=new C(c),vec=new V
for(let i=0;i<a.position.count;i++){vec.fromBufferAttribute(a.position,i);vec.set(vec.x*w,vec.y*h,vec.z*d).applyQuaternion(q);b.p.push(x+vec.x,y+vec.y,z+vec.z);vec.fromBufferAttribute(a.normal,i);vec.set(vec.x/w,vec.y/h,vec.z/d).normalize().applyQuaternion(q);b.n.push(vec.x,vec.y,vec.z);b.c.push(color.r,color.g,color.b);if(geo===cube){
let side=Math.abs(a.normal.getX(i)),top=Math.abs(a.normal.getY(i))
u=(side?d:w)/4;v=(top?d:h)/4
}else if(geo.type==='CylinderGeometry'&&Math.abs(a.normal.getY(i))>.99){u=v=w*.42}
b.uv.push(a.uv.getX(i)*u,a.uv.getY(i)*v)}
for(let i of geo.index.array)b.i.push(i+k)}
function box(x,y,z,w,h,d,c,m,rz=0,ry=0,rx=0){part(cube,x,y,z,w,h,d,c,m,Math.max(w,d)/5,(m===road?d:h)/5,rx,ry,rz)}
function orb(x,y,z,w,h,d,c,m,rz=0,ry=0){part(Math.max(w,h,d)<.19?smallOrb:ballGeo,x,y,z,w,h,d,c,m,1,1,0,ry,rz)}
function cyl(x,y,z,top,bot,h,c,m,n=12,rz=0,rx=0){let a=top/bot,id=a+'_'+n;part(shapes[id]??=new T.CylinderGeometry(a,1,1,n),x,y,z,bot,h,bot,c,m,bot*1.2,h/5,rx,0,rz)}
function light(x,y,z,c,p,dist){let l=new T.PointLight(c,p,dist,1.55);l.position.set(x,y,z);scene.add(l);return l}
const slate=0x9389a5,edge=0xc0b7cc,roof=0x35316c,gold=0xffb345,wood=0x673c32
function tower(x,y,z,R,h,spire=true){
cyl(x,y+h/2,z,R,R*1.09,h,slate,wall,20)
for(let a of [0,.28,h*.52,h-1,h-.55,h])cyl(x,y+a,z,R*1.16,R*1.14,.28,edge,wall,20)
for(let j=0;j<10;j++){let a=tau*j/10,s=sin(a),c=cos(a)
box(x+s*R,y+h+.42,z+c*R,R*.4,.92,R*.35,slate,wall,0,a)
for(let k of [.31,.76]){let f=R*(1.09-.09*k);box(x+s*f,y+h*k,z+c*f,.38,1.55,.14,0x211933,solid,0,a);box(x+s*(f+.075),y+h*k,z+c*(f+.075),.19,1.28,.04,j%3?gold:0xb5caff,lit,0,a)}}
if(spire){for(let j=0;j<3;j++)cyl(x,y+h+R*(.91+j*1.14),z,R*(.52-j*.26),R*(1.29-j*.36),R*1.85,roof,tile,16)
orb(x,y+h+R*4.12,z,.2,.29,.2,gold,lit);cyl(x,y+h+R*4.12+1,z,0,.085,2,gold)}}
function island(x,y,z,R){if(y===0){for(let i=0;i<32;i++)r();return}
cyl(x,y-R*.64,z,R,R*.19,R*1.28,0x55476b,rough,16);cyl(x,y-.22,z,R,R,.45,0x467354,rough,24)
for(let i=0;i<32;i++){let a=i*tau/32;cyl(x+sin(a)*R*.86,y-R*.36,z+cos(a)*R*.86,R*.16,R*.02,R*(.48+r()*.26),0x55496b,rough,6)}}
flush(scene);island(0,4,-30,20)
box(0,11,-19,18,14,5,slate,wall)
box(0,14,-30,16,20,14,slate,wall)
for(let x=-7;x<=7;x+=2)box(x,24.6,-23,1.2,1.5,1.2,edge,wall)
for(let s of [-1,1]){
tower(s*5,4,-16,1.8,16);tower(s*7,4,-26,2.45,22);tower(s*13,4,-27,2.2,11);tower(s*10,4,-38,3,17)
box(s*11,7,-32,3,6,12,slate,wall)}
tower(0,22,-34,3,7)
for(let i=0;i<35;i++){let x=(i-17)*.174,h=6+Math.sqrt(9-x*x);box(x,4+h/2,-16.32,.18,h,.15,0xcac1ff,lit)}
for(let i=0;i<=22;i++){let a=P*i/22;box(3.34*cos(a),10+3.34*sin(a),-16,.65,.89,1,i%2?edge:slate,wall,a-P/2)}
for(let s of [-1,1]){
box(s*3.34,7,-16,.84,6,.99,edge,wall)
for(let j=0;j<4;j++){let x=.4+j*.73,h=6+Math.sqrt(9-x*x);box(s*x,4+h/2,-16.05,.17,h,.3,roof)}
for(let j=0;j<3;j++)box(s*1.48,5.3+j*2.35,-15.86,3.55,.21,.23,roof,solid,s*(j===1?.6:-.6))}
glow(0,8,-15,16,0x826bff);light(0,8,-12,0x785aff,115,16)
const slope=.1, floor=z=>Math.max(0,(24-z)*slope)
box(0,1.25,4,7,1.5,41,slate,road,0,0,Math.atan(slope))
for(let s of [-1,1]){
box(s*3.4,2.12,4,.65,2.1,41,slate,wall,0,0,Math.atan(slope))
for(let j=0;j<=40;j++){let z=24-j,y=floor(z)
box(s*3.4,y+1.24,z,.79,.24,.99,edge,wall)
if(j%2===0)box(s*3.4,y+1.61,z,.7,.55,.72,slate,wall)
if(j%10===0)cyl(s*3.48,(y-24)/2,z,1.05,1.42,y+24,slate,wall)
if(j%4===1){for(let k=-2;k<=2;k++){let h=.42+r()*.76,x=s*(2.68+.17*k);cyl(x,y+h*.32,z+.15,.145,.12,h*.75,0x887aff,solid,5,-k*.22);cyl(x+k*.094,y+h*.81,z+.15,0,.154,h*.4,0xb5caff,lit,5,-k*.22)}
glow(s*2.62,y+.49,z+.2,3.6,0x584dff,.76)}}
}
for(let z of [1,12,22])light(0,floor(z)+2.4,z,0x4233ff,3.8,8)
for(let i=0;i<115;i++){let z=23-r()*37,x=(r()-.5)*5.95;glow(x,floor(z)+.1,z,.1+r()*.38,0x968cff,1)}
flush(scene);const water=canvas(256,(g,n)=>{g.fillStyle='#7773ec';g.fillRect(0,0,n,n);for(let i=0;i<850;i++){g.fillStyle='#e7eaff36';g.fillRect(r()*n,r()*n-10,1+r()*4,10+r()*87)}})
for(let s of [-1,1]){
let geo=new T.PlaneGeometry(7,1,16,30),pos=geo.attributes.position
for(let i=0;i<pos.count;i++){let t=.5-pos.getY(i),x=pos.getX(i);pos.setXYZ(i,s*9.1+x,4.14-t*t*33,-20+17*t+Math.sqrt(400-(9.1*s+x)**2)*.52+sin(i)*.08)}
let mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map:water,side:T.DoubleSide}));scene.add(mesh)
for(let j=0;j<20;j++)glow(s*12+r()*9-4,-16-r()*6,-10+r()*6,14,0xaabaff,.5)
for(let j=0;j<6;j++){let x=s*(25+r()*48),z=-33+r()*55,y=2+r()*22;island(x,y,z,3+r()*4);tower(x,y,z,1.1,4+r()*6)}
}
water.repeat.set(2,3)
function peak(x,z,h,w,lean,index){
 const g=new T.CylinderGeometry(.025,1,1,11,8,true)
 const a=g.attributes.position
 for(let j=0;j<a.count;j++){
 let t=a.getY(j)+.5,u=j%12%11
 let f=1+.22*sin(17*u+index)+.16*sin(u*37+index*7+t*16)
 let ridge=.14*t*sin(index+t*7)
 a.setXYZ(j,a.getX(j)*f+ridge+t*.15*sin(index),a.getY(j)+.059*sin(u*18+index+t*14)*(1-t),a.getZ(j)*f)
 }
 g.computeVertexNormals()
 part(g,x,-34+h/2,z,w*1.22,h,w,0x574677,rough,4,5,0,index,lean)
}

for(let j=0;j<94;j++){let a=j*tau/94,R=(cos(a)>.76||sin(a)>.68&&cos(a)>.05?162:88)+r()*70,h=25+r()*60;if(Math.hypot(sin(a)*R-14,cos(a)*R-250)>145&&(cos(a)*R<0||Math.abs(sin(a)*R)>112))peak(sin(a)*R,cos(a)*R,h*.91,18+r()*18,r()*.48-.24,j)}
box(0,-25,0,350,2,350,0xafabff,lit)
for(let j=0;j<80;j++)glow(r()*160-80,-18+r()*7,r()*160-80,22+r()*37,0xada0fc,.4)
// The valley, the road network and the atlas all use the same world coordinates.
function route(nodes,spacing=1.1){
 const spline=new T.CatmullRomCurve3(nodes.map(([x,z])=>new V(x,0,z)))
 return spline.getSpacedPoints(Math.ceil(spline.getLength()/spacing))
}
const river=route([[-25,22],[-20,34],[-21,44],[-17,57],[-7,73],[2,84],[14,87],[31,88],[39,99],[34,113],[24,116],[14,116],[2,119],[-1,129],[14,137],[33,143],[39,161],[31,180],[15,208],[30,214],[47,239],[36,254],[16,261],[10,280],[-8,302],[-19,334],[-13,356],[6,376],[24,396]],.78)
elevation=makeRelief(river)
const northRoads=[
 [[0,24],[0,32],[3.6,38],[5,44],[1,49],[3,58],[11,66],[14,75],[14,81]],
 [[-16,44],[-8,44],[-4,46],[1,49]],
 [[5,44],[11,41],[18,44],[24,44]],
 [[-35,44],[-34,54],[-41,69],[-34,85],[-15,98],[-5,104],[6,104],[14,104]],
 [[44,58],[43,70],[34,78],[27,88],[16,94],[15,101],[14,104]],
 [[14,93],[14,104],[7,111],[5,120],[10,125],[14,126]],
 [[14,104],[21,109],[24,117],[21,124],[14,126]],
 [[-34,85],[-40,111],[-32,128],[-19,149],[1,164]],
 [[43,70],[58,85],[61,108],[51,130],[56,154],[46,180],[34,199],[34,224]]
]
const northLines=northRoads.map(nodes=>route(nodes))
function closeLine(row,x,z,width){
 return row.some(p=>(p.x-x)**2+(p.z-z)**2<width*width)}
function keepClear(x,z){
 return closeLine(river,x,z,3.8)||northLines.some(line=>closeLine(line,x,z,2.38))}

const blocks=[[0,42,1.3],[-40,57,1.8],[-48,57,1.8]],residents=[];function pine(x,z,h,y=0){
 anchorHeight=elevation(x,z);plantPine(x,z,h,y);anchorHeight=null}
function plantPine(x,z,h,y){if(z>20&&z<146&&keepClear(x,z))return;blocks.push([x,z,.44+h*.039]);cyl(x,y+h*.32,z,.1,h*.041,h*.64,wood,rough,7)
let verge=z>20&&z<146&&northLines.some(line=>closeLine(line,x,z,4.6))
for(let j=0;j<5;j++){let w=h*(.206-j*.032)*(verge?.73:1),Y=y+h*(.37+j*.133)
for(let m=0;m<8;m++){
 let a=m*P/4+j*2.6,X=x+sin(a)*w*.67,Z=z+cos(a)*w*.67
 part(shapes.branch??=new T.CylinderGeometry(.02,1,1,4),X,Y-.104*h,Z,w*.314,h*.207,w*.333,[0x296352,0x154849,0x28555a][(j+m)%3],solid,1,1,-.81,a,0)}
cyl(x,Y,z,0,w,h*.36,j%2?0x195352:0x154348,rough,9)
for(let k=0;k<6;k++){let a=k*tau/6;cyl(x+w*.72*sin(a),Y-h*.124,z+w*.72*cos(a),w*.32,.012,h*(.12+r()*.12),0x21544e,rough,4)}}}
flush(scene);island(14,0,53,36)
for(let i=0;i<145;i++){let a=r()*tau,R=7+r()*23,x=sin(a)*R,z=42+cos(a)*R;if(Math.hypot(x-14,z-53)>35||Math.abs(x)<4||Math.abs(z-44)<3||x>24)continue;if(Math.hypot(x-5,z-48)<2.6)x+=5;pine(x,z,4+r()*13)}
for(let j=0;j<700;j++){let x=r()*35-15,z=27+r()*34;if(Math.hypot(x-14,z-53)>34||Math.abs(x)<3)continue
let h=.13+r()*.38;for(let s of [-1,0,1])cyl(x+s*.11,h*.42,z,0,.065,h,0x72974a,solid,3,-s*.55)
if(j%12===0){cyl(x,.3,z,.06,.12,.6,edge);orb(x,.59,z,.33,.23,.33,j%3?0xff7598:gold,lit);glow(x,.59,z,1.6,0xff8822)}}
function shadow(x,z,w,d,y=.018){
let m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:halo,color:0x050314,opacity:.94,transparent:true,depthWrite:false}));m.rotation.x=-P/2;m.position.set(x,y,z);scene.add(m)}
for(let j=0;j<175;j++){let a=r()*tau,R=1+r()*4.1;orb(cos(a)*R,.02,sin(a)*R+42,.16+r()*.24,.05+r()*.07,.15+r()*.2,j%2?0x82736e:0x636070,rough)}
for(let j=0;j<50;j++){let x=r()*12-6,z=37+r()*11;if(Math.hypot(x,z-42)<3.3)continue
for(let k=-2;k<=2;k++)cyl(x+k*.064,.14,z,0,.052,r()*.3+.26,0x579542,solid,3,-k*.32)}
shadow(0,42,6,6,.13)
const flames=[]
function fire(x,y,z,f){for(let j=0;j<12;j++){let a=j*tau/12
orb(x+sin(a)*f,y+.1*f,z+cos(a)*f,.32*f,.24*f,.32*f,slate,rough)
if(j%3===0)box(x,y+.31*f,z,.26*f,.25*f,1.57*f,wood,rough,0,a,.25)}
for(let j=0;j<12;j++){let m=new T.Mesh(new T.ConeGeometry((.16+r()*.22)*f,1,6),new T.MeshBasicMaterial({color:[0xff5311,0xffac20,0xffec83][j%3]}));m.position.set(x+(r()-.5)*f,y,z+(r()-.5)*f);scene.add(m);flames.push({m,f,y,j})}
glow(x,y+.95*f,z+.47*f,6*f,0xff530b,.95);glow(x,y+.84*f,z+.54*f,2.8*f,0xffba24,.85)}
fire(0,.1,42,.78);const camp=light(0,1.4,42,0xff7926,18,10)
for(let s of [-1,1]){fire(s*3.4,2.38,14,.49);fire(s*3.4,4.4,-6,.49)}
function person(x,z,a,wizard,color){
blocks.push([x,z,wizard?1.26:.96]);shadow(x,z,4,4,.145);flush(scene)
let resident=group(scene,x,0,z);residents.push(resident);x=z=0;let brassColor=0xffbd4a;let f=wizard?1.38:1,skin=0xe99568,hair=wizard?0xd4d7ff:color===0x425ab5?0xc5743c:color===0x4c792a?0xffefe0:0xc2b7ae,hat=wizard?0x231440:0xd32327
function loc(u,v,d){return [x+f*(u*cos(a)+d*sin(a)),v*f,z+f*(d*cos(a)-u*sin(a))]}
function o(u,v,d,b,h,l,c,t=0){orb(...loc(u,v,d),b*f,h*f,l*f,c,solid,t,a)}
cyl(x,.25,z,.45,.54,.5,wood,rough)
cyl(x,1*f,z,.29*f,.59*f,1.22*f,color)
o(0,1.74,0,.49,.5,.44,skin)
o(0,1.4,.29,.45,.41,.26,hair)
for(let j=-3;j<=3;j++)cyl(...loc(j*.102,1.16+Math.abs(j)*.067,.51-.013*j*j),.125*f,.005*f,(.94-Math.abs(j)*.1)*f,hair,solid,7)
for(let s of [-1,1]){
o(.5*s,1.78,0,.19,.09,.13,skin,s*.52)
o(.17*s,1.81,.402,.101,.078,.049,0xfff9d1);o(.17*s,1.8,.447,.041,.059,.03,0x241224)
o(.18*s,1.93,.405,.16,.048,.067,hair,s*.19)
o(.18*s,1.53,.511,.24,.093,.092,hair,-s*.33)
o(.46*s,1.13,.14,.18,.38,.2,color,s*.42)
o(.59*s,.948,.36,.15,.145,.16,skin)
o(.285*s,.31,.52,.225,.21,.38,0x342136)}
o(0,1.66,.52,.16,.16,.19,skin)
o(0,2.106,0,wizard?.97:.55,.115,wizard?.87:.55,hat)
cyl(x,2.52*f,z,.197*f,.546*f,.85*f,hat,rough,16)
cyl(...loc(-.154,3.21,0),0,.207*f,.72*f,hat,rough,16,.47*cos(a),.47*sin(a))
for(let s of [-1,1]){
 o(.165*s,1.807,.475,.052,.06,.035,wizard?0x2685d4:0x68411f)
 o(.165*s,1.805,.5,.031,.042,.019,0x140e32)
 o(.15*s,1.827,.519,.015,.017,.009,0xffffff)
 o(.32*s,1.677,.348,.12,.064,.043,0xdc6957)
 o(.51*s,1.78,.093,.092,.04,.027,0xe06a54,s*.42)
 for(let j=0;j<4;j++)o(s*(.408+.017*sin(j)),1.68-j*.142,-.118,.119,.237,.25,hair,s*.11)
 for(let j=0;j<4;j++)o(.59*s,.884+j*.045,.489,.089,.027,.037,skin)
 o(.55*s,1.01,.285,.157,.068,.168,brassColor,s*.32)
 o(.28*s,.334,.836,.117,.045,.042,brassColor)
}
cyl(x,.878*f,z,.486*f,.513*f,.126*f,0x512d28)
cyl(x,.485*f,z,.567*f,.58*f,.055*f,brassColor)
cyl(x,2.287*f,z,.459*f,.515*f,.145*f,0x4a2b36)
o(0,2.3,.49,.108,.107,.041,brassColor)
o(0,2.3,.53,.056,.063,.032,wizard?0x38ddff:0x973244)
if(wizard){
 for(let j=0;j<9;j++){let ang=j*.698
 o(.354*sin(ang),2.551,.354*cos(ang),.036,.068,.036,brassColor)}
 for(let j=0;j<11;j++)o(.62+.16*cos(j*.57),2.47+.245*sin(j*.57),.418,.043,.063,.046,brassColor)
}else{
 o(-.32,3.534,0,.112,.127,.118,brassColor)
 for(let k=0;k<6;k++)o(.34*sin(k*1.047),2.548,.34*cos(k*1.047),.03,.026,.031,0xffdbad)
}
 // Stitched hems, beard locks, bent hat tips and individual accessories.
 for(let j=0;j<14;j++){
 let ang=j*tau/14,u=.534*sin(ang),d=.534*cos(ang)
 o(u,.631,d,.023,.042,.026,brassColor)}
 for(let s of [-1,1]){
 for(let j=0;j<5;j++){
 let u=s*(.036+j*.068),d=.606-j*j*.012
 o(u,1.232+j*.035,d,.046,.265-.024*j,.038,j%2?hair:0xffe6c6,-s*.13)}
 o(s*.342,1.96,.237,.097,.128,.108,hair,s*.36)
 o(s*.562,1.777,.117,.038,.045,.026,brassColor)
 for(let j=0;j<3;j++)o(s*(.226+.031*j),1.683+.023*(j%2),.402-j*.019,.012,.014,.013,0x9a4632)}
 if(color===0x4c792a||wizard){
 for(let s of [-1,1]){
 part(new T.TorusGeometry(.117*f,.012*f,6,22),...loc(.172*s,1.809,.527),1,1,1,brassColor,solid,1,1,0,a)}
 o(0,1.829,.538,.065,.016,.016,brassColor)}
 if(wizard){
 for(let j=0;j<13;j++){
 let ang=j*2.4
 o(.793*sin(ang),2.158,.735*cos(ang),.034,.046,.034,brassColor)}
 for(let s of [-1,1])for(let j=0;j<5;j++)o(.62+s*.127*sin(j*.64),2.351+.073*j,.42,.029,.054,.03,brassColor)
 }else{
 o(-.34,2.432,.291,.097,.241,.046,color,.46)
 o(-.308,2.39,.328,.017,.24,.018,brassColor,.46)}

if(wizard){let [X,Y,Z]=loc(.62,1.22,.42);cyl(X,Y,Z,.06,.087,Y*2,wood,rough);orb(X,Y*2,Z,.135,.24,.135,0xffbe47,lit);resident.add(glow(X,Y*2,Z,1.4,gold))}flush(resident)}
person(0,39.46,0,true,0x332997);person(-2.28,41.4,1,false,0x425ab5);person(2.4,41,-.98,false,0x4c792a);person(-2.15,43.74,2.2,false,0x7f344b)
for(let s of [-1,1]){let x=s*1.52,z=43.28;blocks.push([x,z,.68])
for(let j of [-1,1]){
 orb(x+.096*j,.976,z-.355,.019,.016,.014,0x152b18)
 orb(x+.29*j,.902,z-.254,.064,.029,.039,0xf19365)
 orb(x+.224*j,1.15,z+.035,.174,.198,.17,0x458932)
 for(let i=0;i<6;i++)orb(x+j*(.122+.147*sin(i*1.6)),.821-.09*i,z+.261,.043,.039,.037,0x9ac442)
 for(let i=0;i<3;i++)orb(x+.332*j+.065*(i-1),.266,z-.313,.038,.041,.073,0xc2cb59)}
 orb(x,.451,z-.269,.223,.289,.085,0xc6d657)
 orb(x,.47,z-.2,.254,.362,.149,0xc0df63)
for(let j of [-1,1]){orb(x+j*.338,.518,z-.024,.105,.27,.112,0x45982f,solid,.41*j)
orb(x+j*.235,1.19,z-.182,.026,.032,.024,0xffffff)
for(let i=-1;i<=1;i++)orb(x+j*.34+i*.085,.129,z-.36,.049,.048,.161,0x85b94c)}
for(let i=-4;i<=4;i++)orb(x+i*.058,.884+.004*i*i,z-.354+.005*i*i,.036,.014,.026,0x163326)
orb(x,.49,z,.33,.53,.29,0x4e973a);orb(x,.94,z,.44,.28,.36,0x58ab38)
for(let k of [-1,1]){orb(x+k*.21,1.15,z,.14,.16,.145,0xfffddc);orb(x+k*.21,1.17,z-.12,.078,.09,.06,0x110e21);orb(x+k*.33,.19,z,.23,.19,.39,0x448232)}}
const rune=canvas(512,g=>{g.strokeStyle='#ffcb53';g.shadowColor='#ff6b0a';g.shadowBlur=14;g.lineWidth=4;g.beginPath();for(let j=0;j<16;j++){let a=tau*j/16,h=j%2?104:192;g.lineTo(256+h*sin(a),256+h*cos(a))}g.closePath();g.stroke();for(let h of [74,152,211]){g.beginPath();g.arc(256,256,h,0,tau);g.stroke()}g.font='90px Georgia';g.fillStyle='#ffe48d';g.fillText('☽',215,284)})
let sigil=glow(-2,5.25,39,2.7,0xffca64,1,rune)
for(let j=0;j<3;j++)glow(-3+j*.77,4.18+j*.23,40,.72,gold,1,rune)
// Village
island(46,0,46,22)
box(44,.015,46,7,.13,35,0xb4a193,road);pave([[[21.5,42],[42.5,42]],[[21.5,46],[42.5,46]]],.065,0xb4a193,road)
// Stable addresses keep every cottage the same regardless of exploration order.
// Half-width, eave height, gable rise, ridge offset, roof tint, frontage.
const homes=[
 // Zonnedal, then the cottage at the lake
 [2.91,5,3.8,.26,0,0],[2.65,4.7,4.2,-.53,1,1],[3,5.6,3.6,.18,2,2],
 [2.7,3.14,3.3,-.25,3,3],[2.99,5.3,4.1,.42,0,4],[2.72,4.88,3.27,-.32,2,5],
 [2.96,5.1,3.9,.54,1,0],[3,5.7,4.5,-.13,0,6],[2.82,3.1,3.8,.34,0,3],
 // Grijnsdorp
 [2.51,4.87,4.69,.89,0,5],[2.98,3.13,4.6,-.84,1,3],[2.72,5.52,5.2,-.96,2,4],
 [2.54,4.74,4.18,.74,3,1],[2.85,3.19,3.95,.49,0,0],[2.78,5.77,4.91,-.79,1,6],
 [2.62,5.35,4.94,.97,2,2],[2.98,4.78,4.39,-.56,0,5],
 // De Waker
 [2.98,5.15,3.25,.12,3,6],[2.83,3.26,3.45,.42,0,3],[2.72,5.41,3.89,-.39,1,2],
 [2.95,4.95,3.54,.18,2,4],[2.67,5.58,4.48,-.41,3,5],[2.84,3.14,3.73,-.22,1,0],
 [2.91,4.9,3.73,.46,2,1],[2.59,5.38,4.06,-.27,0,6],
 // Kaarsenhof
 [2.8,5.14,3.87,-.56,2,4],[2.97,4.91,4.3,.52,1,2],[2.79,3.06,4.25,.24,0,3],
 [2.93,5.47,4.33,-.43,3,6],[2.95,5.24,3.57,.31,0,0],[2.69,5.42,4.47,-.25,2,5],
 [2.85,4.82,3.81,.42,1,1],[2.8,3.14,3.71,-.53,3,3],
 [2.83,3.22,3.76,.39,0,3],[2.5,4.89,3.63,-.26,1,1],[2.97,3.13,4.01,-.36,2,0],
 [2.65,4.72,3.81,.32,3,5],[2.58,3.18,3.62,.49,0,3],[2.81,4.89,3.54,-.58,1,4]
]
// One shared hand-painted sign sheet, with a different constellation for each address.
const hangingSigns=canvas(1024,(g,N)=>{
 for(let i=0;i<33;i++){
 g.save();g.translate((i%6+.5)*N/6,(Math.floor(i/6)+.5)*N/6)
 g.fillStyle=['#49213b','#144448','#362b59','#773526','#1a3055'][i%5];g.fillRect(-86,-86,172,172)
 g.strokeStyle='#ffcb70';g.fillStyle='#ffdb8a';g.lineWidth=5;g.lineCap='round'
 g.strokeRect(-72,-72,144,144);g.lineWidth=2;g.strokeRect(-65,-65,130,130)
 g.lineWidth=5
 let arc=(x,y,r,a=0,b=tau)=>{g.beginPath();g.arc(x,y,r,a,b);g.stroke()}
 let line=(...p)=>{g.beginPath();for(let [x,y] of p)g.lineTo(x,y);g.stroke()}
 let star=(x,y,h)=>{g.beginPath();for(let j=0;j<8;j++){let a=P*j/4,d=j%2?h*.25:h;g.lineTo(x+d*sin(a),y+d*cos(a))}g.fill()}
 switch(i%11){
 case 0:arc(-4,0,39,-1.23,1.23+P);arc(18,0,36,1.83,4.46);star(29,-6,16);break
 case 1:line([-40,-21],[-24,22],[24,22],[40,-21],[17,-1],[0,-32],[-17,-1],[-40,-21]);line([-24,32],[24,32]);break
 case 2:arc(-11,14,24);line([5,-3],[38,-36],[48,-26]);line([29,-25],[43,-11]);break
 case 3:arc(0,0,24);for(let j=0;j<10;j++){let a=j*tau/10;line([30*cos(a),30*sin(a)],[42*cos(a),42*sin(a)])}break
 case 4:arc(0,0,16);arc(0,21,49,-2.61,-.53);arc(0,-21,49,.53,2.61);break
 case 5:line([-18,-34],[18,-34]);line([-10,-34],[-10,-10],[-35,30],[35,30],[10,-10],[10,-34]);line([-20,10],[20,10]);break
 case 6:arc(0,0,40);star(0,0,35);break
 case 7:arc(0,5,39,P,tau);line([-39,5],[39,5]);line([-9,5],[-14,34],[14,34],[9,5]);star(-11,-11,11);break
 case 8:for(let s of [-1,1]){arc(22*s,-13,19);arc(16*s,18,14)}line([0,-20],[0,26]);break
 case 9:line([0,-41],[32,-2],[0,42],[-32,-2],[0,-41],[0,42]);line([-32,-2],[32,-2]);break
 case 10:line([0,-39],[-34,21],[34,21],[0,-39]);line([0,5],[0,39]);break
 }
 for(let j=0;j<=Math.floor(i/11);j++)star((j-Math.floor(i/11)*.5)*22,53,7)
 g.restore()}
})
hangingSigns.userData.enamel=true
const chimneys=[]
function updateSmoke(t){
 for(let f of chimneys){
 let progress=(t*.26+f.shift)%1
 f.o.position.set(f.x+progress*(.75+.29*sin(t+f.shift)),f.y+progress*2.7,f.z+.24*sin(t*.71+progress*4))
 f.o.scale.setScalar(.78+progress*2.65)
 f.o.material.opacity=.23*(1-progress)
 }}

function house(x,z,a,id){
 anchorHeight=elevation(x,z);buildHouse(x,z,a,id);anchorHeight=null}
function buildHouse(x,z,a,id){
 const [w,H,rise,lean,tint,style]=homes[id],zone=id<9?0:id<17?1:id<25?2:3
 const roofColor=[[0x308e90,0xac4932,0x535f93,0x52855a],[0x48467c,0x643978,0x373772,0x30557f],[0x565486,0x4d6176,0x83484c,0x544157],[0x9d462d,0x83403f,0xb05a31,0x713553]][zone][tint]
 const plaster=[[0xffdda1,0xffc28e,0xffebc3],[0xd6bdd9,0xc0adcc,0xedc4a4],[0xc1bdd0,0x9295ad,0xe3cdab],[0xffdba4,0xffc196,0xfdeabe]][zone][id%3]
 const timber=[0x502927,0x321f32,0x42303c,0x52261e][zone],trim=0x8c522d,metal=0xe6a24a
 const glass=[0xffac37,0xff691c,0xff9426,0xffc15a][(id+zone)%4],D=2.72+.08*(id%4)
 const side=id%2?1:-1,tall=H>4,stoneBase=zone===2||id%7===1
 const stamp=new Map([...batches].map(([m,b])=>[m,b.p.length]))
 blocks.push(Math.abs(sin(a))>.5?[x,z,D+.54,w+.33]:[x,z,w+.33,D+.54])
 shadow(x,z,13,13,.097)
 const b=box
 function lightAt(u,y,v,size,c=0xff741a){
 glow(x+cos(a)*u+sin(a)*v,y,z+cos(a)*v-sin(a)*u,size,c,.55)}
 function bar(u,y,v,U,Y,VV,thick=.14,c=timber){beam([u,y,v],[U,Y,VV],thick,c)}
 function roofPair(cx,base,d,half,up,depth,shift,color){
 // Two roof pitches with kicked-out lower edges and carved verge boards.
 for(let s of [-1,1]){
 let dx=s*half-shift,mid=cx+shift+dx*.79,knee=base+up*.21
 let sections=[[cx+shift,base+up,mid,knee],[mid,knee,cx+s*(half+.38),base-.12]]
 for(let [u,y,U,Y] of sections){
 let angle=Math.atan2(Y-y,U-u),length=Math.hypot(U-u,Y-y)
 b((u+U)/2,(y+Y)/2,d,length+.085,.205,depth,color,tile,angle)
 for(let t of [-1,1])bar(u,y,d+t*depth/2,U,Y,d+t*depth/2,.187,timber)}
 b(cx+s*(half+.38),base-.14,d,.19,.2,depth+.19,timber)
 }
 b(cx+shift,base+up+.064,d,.29,.26,depth+.27,color,tile)
 }
 // A triangular prism closes the attic beneath the asymmetric roof.
 function gable(cx,y,d,h,u,depth,shift,c){
 let g=new T.BufferGeometry(),pts=[],idx=[]
 for(let s of [-1,1]){
 let k=pts.length/3
 pts.push(cx-h,y,d+s*depth/2,cx+h,y,d+s*depth/2,cx+shift,y+u,d+s*depth/2)
 idx.push(k,k+1+(s<0?1:0),k+2-(s<0?1:0))}
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1,0,0,1,0,.5,1],2))
 g.setIndex(idx);g.computeVertexNormals();part(g,0,0,0,1,1,1,c,rough)
 }
 function pane(u,y,d,width,height,rot=0,shutters=false){
 let put=(X,Y,Z,W,H,L,c,m)=>b(u+cos(rot)*X+sin(rot)*Z,y+Y,d-sin(rot)*X+cos(rot)*Z,W,H,L,c,m,0,rot)
 put(0,0,.052,width+.2,height+.21,.16,timber)
 put(0,0,.144,width,height,.061,glass,lit)
 let paneBatch=batches.get(lit)
 for(let i=paneBatch.p.length-cube.attributes.position.count*3;i<paneBatch.p.length;i+=3){
 let top=paneBatch.p[i+1]>y
 paneBatch.c[i+1]*=top?.54:1.26;paneBatch.c[i+2]*=top?.34:1.13}
 put(0,0,.194,.074,height,.061,timber)
 put(0,.06,.194,width,.075,.061,timber)
 if(id%3===0)put(0,-height*.25,.19,width,.053,.064,timber)
 put(0,-height*.5-.12,.13,width+.36,.117,.37,trim)
 if(shutters)for(let s of [-1,1]){
 put(s*(width*.5+.224),0,.085,.275,height,.117,roofColor,rough)
 for(let dy of [-.35,.35])put(s*(width*.5+.224),dy*height,.158,.29,.065,.044,timber)}
 }
 b(0,H/2,0,2*w,H,2*D,plaster,zone===2?wall:rough)
 let plinth=stoneBase?Math.min(H-.14,2.61):.59
 b(0,plinth/2,0,2*w+.09,plinth,2*D+.085,0xb5a6ab,wall)
 for(let y of tall?[.52,2.63,H]:[.5,H])b(0,y,0,2*w+.31,.19,D*2+.32,timber)
 for(let s of [-1,1]){
 for(let t of [-1,1])b(s*w,H/2,t*D,.22,H,.22,timber)
 for(let level of tall?[1.57,(H+2.64)/2]:[1.64]){
 for(let k of [-1,1])pane(w*s,level,k*D*.47,.82,1.04,s*P/2)
 pane(s*w*.53,level,-D,.89,1.05,P)}
 b(s*w,H/2,0,.21,H,.18,timber)
 b(s*w*.24,H/2,-D,.14,H,.13,timber)
 if(tall)for(let t of [-1,1])bar(s*w,2.76,t*.06,s*w,H-.13,t*D*.96)
 }
 gable(0,H,0,w,rise,D*2,lean,plaster)
 roofPair(0,H,0,w,rise,D*2+.82,lean,roofColor)
 for(let f of [-1,1]){
 let v=f*(D+.079)
 for(let s of [-1,1]){
 bar(s*w,H,v,lean,H+rise,v,.181)
 bar(s*w*.88,H+.11,v,s*.86+lean*.52,H+rise*.48,v,.131)}
 bar(0,H,v,lean,H+rise,v,.135)
 b(lean*.53,H+rise*.47,v,w*1.14,.136,.16,timber)
 }
 let cx=lean*.3,cy=H+rise*.256
 if(id%3===1){
 for(let [size,d,c,m] of [[.692,D+.119,timber,solid],[.537,D+.206,glass,lit]])cyl(cx,cy,d,size,size,.16,c,m,16,0,P/2)
 for(let k of [0,P/2])b(cx,cy,D+.31,.083,1.12,.06,timber,solid,k)
 }else if(id%3===0){
 for(let k of [1.01,.82])b(cx,cy,D+(k>1?.15:.23),k,k,.12,k>1?timber:glass,k>1?solid:lit,P/4)
 for(let k of [0,P/2])b(cx,cy,D+.32,.083,1.29,.07,timber,solid,k)
 }else pane(cx,cy,D+.094,.93,1.02)
 lightAt(cx,cy,D+.45,2.64)
 const door=style===0||style===1||style===3?side*1.36:0
 for(let k of [-1,1]){
 b(door+k*.79,1.24,D+.15,.18,2.47,.24,timber)
 if(tall){
 pane(k*w*.56,(H+2.63)/2,D,1.02,1.19,0,style!==2)
 bar(k*w,2.69,D+.13,k*w*.73,3.24,D+.13,.14)
 b(k*.61,(H+2.63)/2,D+.09,.15,H-2.6,.19,timber)}
 }
 b(door,1.23,D+.103,1.43,2.39,.18,[0x456354,0x713529,0x374269,0x893f24][tint],rough)
 for(let k=-2;k<=2;k++)b(door+k*.238,1.22,D+.201,.024,2.25,.022,timber)
 for(let y of [.42,1.94,2.39])b(door,y,D+.24,1.54,.097,.091,timber)
 if(id%4===0)cyl(door,1.57,D+.236,.237,.237,.062,glass,lit,12,0,P/2)
 else if(id%4===1)for(let k=-1;k<=1;k++)b(door+.246*k,1.57,D+.234,.143,.4,.06,glass,lit)
 else b(door,1.57,D+.234,.417,.417,.06,glass,lit,id%4===2?P/4:0)
 orb(door+.48,1.02,D+.32,.093,.092,.093,metal)
 b(door,.116,D+.38,1.96,.21,.76,edge,wall)
 const windows=door?[-side*1.01]:[-w*.61,w*.61]
 for(let u of windows){
 let bay=style===1?.4:0,width=door?1.69:.92
 if(bay)b(u,1.41,D+.24,2.12,1.92,.51,timber)
 pane(u,1.54,D+bay,width,1.15,0,style===3)
 lightAt(u,1.56,D+bay+.29,2.47)
 if(zone===0||style===3||style===5){
 b(u,.89,D+.32+bay,width+.25,.27,.39,trim,rough)
 for(let i=0;i<7;i++){
 let X=u+width*(i/6-.5)
 orb(X,1.06,D+.39+bay,.148,.113,.132,0x377349)
 orb(X,1.15+.065*sin(i*2),D+.43+bay,.084,.085,.094,[0xeb3865,0xffb837,0x9d78ff][(id+i)%3])}}
 }
 // Market canopy, oriel, balcony, cottage porch, cross gable, ivy or turret.
 if(style===0){
 for(let k=-4;k<=4;k++){
 let c=k%2?0xffdb9c:roofColor
 b(-side+k*.325,2.45,D+.624,.332,.094,1.32,c,solid,0,0,.254)
 b(-side+k*.325,2.17,D+1.24,.33,.222,.085,c)}
 }else if(style===2){
 b(0,2.71,D+.49,4.68,.17,1.05,timber)
 b(0,3.48,D+.96,4.72,.123,.14,trim)
 for(let k=-7;k<=7;k++)b(k*.32,3.08,D+.96,.077,.79,.076,timber)
 for(let s of [-1,1])bar(s*2.12,2.01,D,s*2.12,2.68,D+.88)
 }else if(style===4||style===3){
 let u=style===4?-side*.96:door,y=style===4?H-.47:2.55
 gable(u,y,D+.4,1.09,1.2,.96,0,plaster)
 roofPair(u,y,D+.37,1.09,1.2,1.39,0,roofColor)
 b(u,y,D+.95,2.21,.17,.22,timber)
 b(u,y+.39,D+.934,.39,.39,.08,glass,lit,P/4)
 if(style===3)for(let s of [-1,1])b(u+s*.93,1.25,D+.8,.126,2.5,.143,timber)
 }else if(style===6){
 let u=side*(w-.38),d=D-.58
 cyl(u,H-.097,d,.835,.94,2.36,plaster,wall,10)
 cyl(u,H+1.11,d,1,1,.19,timber,solid,10)
 cyl(u,H+2.45,d,.027,1.18,2.69,roofColor,tile,10)
 orb(u,H+3.86,d,.134,.21,.134,metal)
 pane(u,H+.24,d+.81,.42,.71)
 }else b(door,2.53,D+.452,1.97,.148,.95,roofColor,tile,0,0,.19)
 if(style===5||id===8)for(let j=0;j<39;j++){
 let y=H+.45-j*.101
 orb(side*(w-.16-.13*sin(j*.47)),y,D+.24+.06*sin(j),.13+.14*sin(j*2)**2,.244,.13,j%3?0x28543e:0x438052)}
 let lampX=door?door-side*.84:side*.87
 b(lampX,2.31,D+.35,.081,.088,.71,timber)
 cyl(lampX,1.99,D+.644,.14,.118,.393,0xffb137,lit,6)
 for(let y of [1.76,2.23])cyl(lampX,y,D+.644,.112,.211,.106,timber,solid,6)
 lightAt(lampX,1.99,D+.71,2.06,0xff8127)
 let chimneyX=-side*1.36,chimneyTop=H+rise*.84+.68
 b(chimneyX,chimneyTop-1.96,-1,.74,3.92,.8,edge,wall)
 for(let dy of [-.37,0])b(chimneyX,chimneyTop+dy,-1,.94,.18,.982,timber)
 for(let i=0;i<(id%2)+1;i++)cyl(chimneyX+i*.39-(id%2)*.195,chimneyTop+.24,-1,.151,.166,.48,0x974930)
 // Forged brackets with double-sided enamel signs perpendicular to the wall.
 let signX=door? -side*(w-.24):side*(w-.23),signY=tall?2.54:2.79
 b(signX,signY+.49,D+.58,.087,.082,1.27,timber)
 bar(signX,signY+.86,D,signX,signY+.49,D+.63,.067)
 for(let d of [.54,1.08])b(signX,signY+.399,D+d,.04,.22,.038,metal)
 b(signX,signY-.051,D+.81,.106,.811,.811,metal)
 for(let sign of [-1,1]){
 let g=new T.PlaneGeometry(.76,.76),uv=g.attributes.uv
 for(let k=0;k<4;k++)uv.setXY(k,((id%33)%6+.025+.95*uv.getX(k))/6,1-(Math.floor((id%33)/6)+.975-.95*uv.getY(k))/6)
 part(g,signX+.059*sign,signY-.051,D+.81,1,1,1,0xffffff,hangingSigns,1,1,0,sign*P/2)}
 if(id%3===0||id===8){
 let X=x+cos(a)*chimneyX-sin(a),Z=z-cos(a)-sin(a)*chimneyX
 for(let i=0;i<4;i++)chimneys.push({x:X,y:chimneyTop+.46,z:Z,shift:i*.25+id*.147,o:glow(X,chimneyTop+.46,Z,1,0xc0adcc,.15)})}
 // Bake local coordinates into the existing material batches.
 for(let [m,buf] of batches){
 for(let i=stamp.get(m)||0;i<buf.p.length;i+=3){
 for(let data of [buf.p,buf.n]){
 let u=data[i],d=data[i+2]
 data[i]=cos(a)*u+sin(a)*d+(data===buf.p?x:0)
 data[i+2]=cos(a)*d-sin(a)*u+(data===buf.p?z:0)}
 }}
}
let sunHouse=0
for(let j=0;j<4;j++)for(let s of [-1,1])if(!(j===1&&s===-1))house(44+s*7.7,35+j*8,-s*P/2,sunHouse++)
house(44,30,0,7)
flush(scene)
const sun=0xff7220,sol=group(scene,44,19,21),corona=group(sol),eyes=[],lip=group(sol,0,-3.3,6.17)
for(let j=0;j<28;j++){
 let a=j*tau/28
 if(j%2===0){
 cyl(9.42*sin(a),9.42*cos(a),0,0,.91,4.96,0xffa01f,lit,8,-a)
 orb(10.49*sin(a),10.49*cos(a),.32,.132,.57,.125,0xffea75,lit,-a)
 }else{
 let path=[]
 for(let k=0;k<=18;k++){
 let u=k/18,b=a+.023*sin(u*8.6),R=7.68+3.32*u
 path.push(new V(R*sin(b),R*cos(b),.08))}
 let shape=new T.TubeGeometry(new T.CatmullRomCurve3(path),18,.47,7,false)
 const p=shape.attributes.position
 for(let k=0;k<p.count;k++){
 let j=Math.floor(k/8);let v=new V().fromBufferAttribute(p,k).sub(path[j]).multiplyScalar(1-j/19).add(path[j])
 p.setXYZ(k,v.x,v.y,v.z)}
 part(shape,0,0,0,1,1,1,0xff701b,lit)
 }
}
flush(corona)
sculpt(0,0,0,8,8,6.45,0xff6821,patina)
sculpt(0,-.8,6.42,.84,1.93,1.02,0xff832e,rough)
sculpt(0,-1.79,6.84,.85,.58,.68,0xff9738,rough)
for(let s of [-1,1]){
 sculpt(s*.608,-1.86,6.776,.49,.374,.492,0xf26418,rough)
 orb(s*.557,-2.019,7.194,.211,.106,.08,0x711f0c,solid,s*.27)
 for(let j=0;j<3;j++){
 let path=new T.CatmullRomCurve3([new V(s*1.36,.32-j*.17,6.47),new V(s*2.88,-.14-j*.127,6.56),new V(s*4.76,.378-j*.13,5.67)])
 part(new T.TubeGeometry(path,15,.043,5),0,0,0,1,1,1,0xb83312)}
}
for(let s of [-1,1]){
 sculpt(4.09*s,-1.53,5.47,1.96,1.54,.87,0xff7025,rough)
 for(let j=0;j<4;j++)orb(s*(3.46+.47*j),-1.05-.29*sin(j),6.36-j*.085,.084,.085,.083,0xffcf51,lit)
}
for(let s of [-1,1])for(let q of [-1,1])box(s*.41,4.39+q*.69,5.48-q*.39,.082,1.73,.1,gold,lit,q*s*.54,0,-.48)
orb(0,4.41,5.61,.26,.41,.22,0xffe491,lit)
flush(sol)
// Curved eyelids on the ellipsoid, with independent iris tracking and glints.
for(let s of [-1,1]){
 let socket=group(sol,2.96*s,1.27,5.97)
 socket.rotation.set(.47,s*.19,s*.04,'YXZ')
 let mat=new T.ShaderMaterial({uniforms:{openEye:{value:0},gaze:{value:new T.Vector2()}},
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;uniform float openEye;uniform vec2 gaze;
 void main(){
 vec2 uv=v.xy;float a=max(0.,1.-uv.x*uv.x*1.14);
 float curve=-.165*a,upper=curve+openEye*.84*a,lower=curve-openEye*.42*a;
 vec3 lid=mix(vec3(.23,.021,.005),vec3(1.,.207,.018),smoothstep(-.8,.59,v.y))*(.51+.54*max(v.z,0.));
 vec2 q=(vec2(uv.x*1.54,uv.y)-gaze)*.84;
 float d=length(q);
 vec3 sclera=vec3(1.,.79,.45)*(.52+.49*smoothstep(0.,.26,upper-uv.y));
 vec3 iris=mix(vec3(.012,.009,.025),vec3(.039,.35,.37),smoothstep(.24,.41,d));
 iris*=.91+.12*sin(atan(q.y,q.x)*27.);
 iris*=1.-.91*smoothstep(.43,.5,d);
 vec3 eye=mix(iris,sclera,smoothstep(.49,.51,d));
 eye+=vec3(1.)*(1.-smoothstep(.073,.104,length(q-vec2(-.14,.17))));
 eye+=vec3(.9,.7,.5)*(1.-smoothstep(.02,.046,length(q-vec2(.13,-.09))));
 float mask=smoothstep(.0,.034,min(upper-uv.y,uv.y-lower))*step(0.,v.z);
 float line=1.-smoothstep(.023,.089,abs(uv.y-upper));
 vec3 color=mix(lid,eye,mask);
 color=mix(color,vec3(.064,.009,.004),line*smoothstep(.0,.22,a)*step(0.,v.z));
 gl_FragColor=vec4(color,1.);}`})
 let eyeball=new T.Mesh(new T.SphereGeometry(1,36,22),mat)
 eyeball.scale.set(2.16,1.4,.89);socket.add(eyeball)
 let brow=group(sol,s*3.03,3.11,5.92)
 let arch=new T.CatmullRomCurve3([new V(-1.96*s,-.22,.11),new V(-.78*s,.24,.19),new V(.83*s,.276,-.21),new V(1.95*s,-.27,-1.08)])
 part(new T.TubeGeometry(arch,24,.24,8),0,0,0,1,1,1,0x76240e,rough)
 flush(brow);eyes.push({s,brow,u:mat.uniforms})}
for(let line of [false,true]){
 let points=[]
 for(let i=-12;i<=12;i++){
 let k=i/12
 points.push(new V(k*2.15,k*k*.61+(line?.041:0),-k*k*.45+(line?.205:0)))}
 let curve=new T.TubeGeometry(new T.CatmullRomCurve3(points),32,line?.066:.218,10,false)
 part(curve,0,0,0,1,1,1,line?0x4a1413:0xb53715)}
flush(lip)
sol.add(glow(0,0,8.2,36,0xff6c06,.21))
light(44,20,35,0xff7025,125,25)
let wake=0,localTime=0
function sunshine(t,dt){
 let target=free?cam.position:hero.position
 let near=Math.hypot(target.x-44,target.z-43)<24
 localTime=near?localTime+dt:0
 wake+=((near?1:0)-wake)*(1-Math.exp(-dt*3.6))
 sol.position.y=23.15+.32*sin(t*.71)
 sol.rotation.z=.024*sin(t*.48)
 corona.rotation.z=.057*t
 corona.scale.setScalar(1+.021*sin(t*1.65))
 let clamp=T.MathUtils.clamp
 for(let {s,brow,u} of eyes){
 let cycle=localTime%12,shut=Math.min(Math.abs(cycle-3.1),Math.abs(cycle-9.78))
 if(s===1)shut=Math.min(shut,Math.max(0,Math.abs(cycle-6.38)-.33))
 let open=wake*T.MathUtils.smoothstep(shut,.027,.206)
 u.openEye.value=open
 u.gaze.value.set(clamp((target.x-44)*.078,-.73,.73)-s*.068+.038*sin(2*t),clamp(.025+(target.y-1.5)*.032+(target.z-49)*.013,-.27,.23))
 brow.rotation.z=s*(-.17+open*.19+.065*sin(t*1.53))
 brow.position.y=3.08+.43*open+.12*sin(t*1.62+s)
 }
 lip.scale.y=.39+.81*wake+.077*sin(t*1.87)
 lip.scale.x=.89+.11*wake
}
// The keeper faces the gate.
const steel=0x9aa2c1,iron=0x39314d
// West of the camp, a timber crossing leads through the luminous grove.
flush(scene);island(-44,0,44,21)
for(let j=0;j<20;j++)box(-16-j*.56,.025,44,.53,.17,4.2,j%2?0xaa7448:0x956346,rough)
for(let s of [-1,1]){
 box(-21,.92,44+2*s,11.8,.12,.13,wood)
 for(let j=0;j<6;j++){
 let x=-16-j*2.15,z=44+2*s
 cyl(x,.36,z,.13,.16,1.58,wood,rough)
 orb(x,1.26,z,.11,.21,.11,gold,lit);glow(x,1.28,z,1.55,0xff8822)
 }}
for(let i=0;i<105;i++){
 let x=4-r()*48,z=44+r()*2.9-1.45
 if(x>-27&&x<-15)continue
 orb(x,.017,z,.3+r()*.61,.055,.26+r()*.5,0x89758f,rough)}
for(let i=0;i<120;i++){
 let x=-44+38*r()-19,z=44+38*r()-19
 if(Math.hypot(x+44,z-44)>19||Math.abs(z-44)<2.8||Math.abs(x+44)<3||Math.hypot(x+44,z-30)<6)continue
 let h=.48+r()**3*5.5,w=.29*h,c=i%3?0x42efff:0xff9a42
 if(keepClear(x,z))continue
 if(h>2)blocks.push([x,z,.57])
 cyl(x,h*.48,z,.055*h,.083*h,h,c,lit,8)
 for(let n=0;n<12;n++){
 let a=tau*n/12
 box(x+w*.5*sin(a),h*.902,z+w*.5*cos(a),.019*h,.017*h,w*.83,0xb5cafa,solid,0,a,-.27)}
 
 orb(x,h,z,w,.16*h,w,i%3?0x3157c8:0xbc407a)
 cyl(x,.956*h,z,w*.94,w*.61,.078*h,c,lit)
 for(let k=0;k<8;k++){let a=tau*k/8
 orb(x+sin(a)*w*.67,h*1.117,z+cos(a)*w*.67,.035*h,.019*h,.035*h,c,lit)}
 if(h>1.3)glow(x,.87*h,z,h*1.37,c,.6)
}
for(let j=0;j<22;j++){let a=j*tau/22;if(Math.abs(cos(a))>.18)pine(-44+18*sin(a),44+18*cos(a),5+r()*10)}
light(-39,2.4,44,0x11dfff,27,11)
function mill(x,z){
 blocks.push([x,z,3.8])
 cyl(x,5,z,2.17,3.42,10,0xf5cba1,wall,18)
 cyl(x,11.72,z,.05,3,4,0x4a4386,tile,14)
 for(let y of [1,4,7,9.82])cyl(x,y,z,3.66-y*.13,3.66-y*.13,.26,wood,rough,18)
 for(let a=0;a<tau;a+=P/4){
 box(x+sin(a)*2.83,5,z+cos(a)*2.83,.8,1.58,.15,gold,lit,0,a)}
 box(x,1.54,z+3.31,1.8,3,.32,wood,rough)
 orb(x+.54,1.47,z+3.52,.12,.12,.12,gold,lit)
 cyl(x,8,z+3,.52,.52,2,wood,rough,12,0,P/2)
 orb(x,8,z+4.3,.47,.47,.36,gold)
}
mill(-44,30)
for(let s of [-1,1]){tower(-44+s*4,0,57,1.25,5,false)
for(let k=0;k<9;k++){let a=P*k/8;box(-44+4*cos(a),4+4*sin(a),57,1.72,1.18,1.5,edge,wall,a-P/2)
orb(-44+4*cos(a),4+4*sin(a),56.21,.17,.17,.12,0x97ffff,lit)}}
glow(-44,4,57,9,0x5599ff,.6)
for(let i=0;i<23;i++){let x=-44+r()*4-2,z=33+r()*24;orb(x,.011,z,.55,.051,.48,slate,rough)}
// A small market along the sunlit road.
for(let j=0;j<3;j++){
 let x=47.45,z=40+j*8
 blocks.push([x,z,1.56])
 box(x,.49,z,1.55,.97,2.87,wood,rough)
 for(let s of [-1,1])cyl(x,1.42,z+1.36*s,.066,.086,2.86,wood)
 for(let k=-3;k<=3;k++){
 let c=k%2?0xffdda0:[0xb53637,0x227e73,0x86489f][j]
 box(x,2.7,z+.44*k,2.65,.12,.45,c,solid,.19)
 box(x-1.29,2.32,z+.44*k,.1,.36,.45,c)
 for(let l=-1;l<=1;l++)orb(x+.38*l,1.12,z+k*.39,.18,.2,.18,[0xe44424,0xfba816,0x80a931][j])}}
// Star shrine and the moonlit undergrowth
for(let j=0;j<4;j++)cyl(-57,.15+j*.32,44,2.1-j*.28,2.24-j*.28,.32,j%2?edge:slate,wall,14)
blocks.push([-57,44,2.46])
for(let j=0;j<14;j++){
 let a=j*tau/14
 cyl(-57,4+2.55*cos(a),44+2.55*sin(a),.16,.22,.52,gold,lit,6,0,-a)
}
let star=glow(-57,4,44,5.4,0xffcb74,1,rune)
glow(-57,4,44,8,0xff9752,.6)
for(let j=0;j<520;j++){
 let x=-44+38*r()-19,z=44+38*r()-19
 if(Math.hypot(x+44,z-44)>18.8||Math.abs(x+44)<1.9||Math.abs(z-44)<1.85)continue
 let h=.24+r()*.62
 for(let k=-2;k<=2;k++)cyl(x+k*.115,h*.29,z+.16*sin(k),.008,.097,h*(.6+r()*.44),[0x358684,0x236558,0x547b89][j%3],solid,4,-k*.48)
 if(j%4===0){
 let c=j%8?0xffaf47:0x50caff
 cyl(x,h*.55,z,.032,.066,h,c,lit,6)
 cyl(x,h,z,.089,.29,.21,c,lit,9)
 }}
for(let j=0;j<49;j++){
 let z=44+r()*2-1,x=-27-j*.6
 orb(x,.035,z,.5,.049,.46,0x85859c,rough)}
for(let j=0;j<18;j++){
 let s=j%2?1:-1,x=-30-j*1.41,z=44+s*(2.5+r()*1.9),h=1+r()*3.2
 if(Math.abs(x+44)<2||keepClear(x,z))continue;let c=j%3?0x5cedff:0xff9f40
 cyl(x,h*.5,z,.084,h*.088,h,c,lit)
 cyl(x,h,z,.22*h,.22*h,.12*h,c,lit)
 orb(x,h*1.09,z,.26*h,.123*h,.26*h,j%3?0x4562d3:0xc43b55)
 glow(x,h*.86,z,2.3,c,.68)
 blocks.push([x,z,.56])}
const portal=glow(-44,3.8,56.9,7.8,0x9fdfff,1,rune)
glow(-44,3.8,56.7,11,0x47bfff,.72)

const flock=[]
for(let j=0;j<7;j++){
let bat=new T.Group();scene.add(bat);flock.push(bat)
if(j===0)flush(scene)
orb(0,0,0,.187,.178,.447,0x25183c)
orb(0,.082,.313,.19,.176,.185,0x21142b)
for(let side of [-1,1]){
 cyl(side*.107,.29,.298,0,.083,.237,0x281737,solid,6,-side*.29)
 orb(side*.076,.108,.475,.031,.033,.021,0xff9434,lit)}
flush(bat)
for(let s of [-1,1]){
let sh=new T.Shape();sh.moveTo(0,0);sh.quadraticCurveTo(.47,.78,1.17,.23);sh.lineTo(1.38,-.16);sh.quadraticCurveTo(.82,.09,.74,-.27);sh.quadraticCurveTo(.37,-.07,0,-.55)
let wing=new T.Mesh(new T.ShapeGeometry(sh),new T.MeshBasicMaterial({color:0x100b23,side:T.DoubleSide}));wing.scale.x=s;bat.add(wing);wing.name="wing"}}

function flush(target){for(let [m,b] of batches){let g=new T.BufferGeometry()
if(target===scene||target.name==='valley'){
 for(let j=0;j<b.offsets.length;j+=2){
 let h=b.offsets[j+1],end=b.offsets[j+2]??b.p.length
 if(h)for(let k=b.offsets[j]+1;k<end;k+=3)b.p[k]+=h
 }}
for(let [k,v] of Object.entries({position:b.p,normal:b.n,color:b.c,uv:b.uv}))g.setAttribute(k,new T.Float32BufferAttribute(v,k==='uv'?2:3))
g.setIndex(b.i);let map=m.isTexture?m:null
let material=m===lit?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshPhongMaterial({vertexColors:true,map,bumpMap:map?.userData.enamel?null:map,bumpScale:m===patina?.067:m===rough?.086:.26,shininess:m===solid?38:14,specular:m===road?0x998ccd:m===solid?0x695986:0x292340})
let mesh=new T.Mesh(g,material)
if(m===patina){
 material.emissive.set(0x302762);material.emissiveMap=patina
 material.shininess=26;material.specular.set(0x745d9a)}
if(m!==lit){embellish(material);mesh.receiveShadow=true;mesh.castShadow=target===scene}
target.add(mesh)}
batches.clear()}
flush(scene)
function group(parent,x=0,y=0,z=0){let obj=new T.Group;obj.position.set(x,y,z);parent.add(obj);return obj}
const sails=group(scene,-44,8,34)
for(let i=0;i<4;i++){let a=i*P/2
box(-sin(a)*3,cos(a)*3,0,.2,6.6,.18,wood,solid,a)
for(let k=0;k<8;k++){let d=1.86+k*.56
box(-sin(a)*d+cos(a)*.67,cos(a)*d+sin(a)*.67,0,1.15,.52,.11,k===6?0xbc5532:0xffe6bd,solid,a)}}
flush(sails)
const hero=group(scene),brass=0xebad50,silver=0xd1d8f6
const animateKnight=createKnight(hero)
let running=false
// The southern island
island(14,0,110,23)
function lantern(x,y,z){
 cyl(x,y,z,.23,.23,.62,0xffb94a,lit,8)
 for(let s of [-1,1])cyl(x,y+s*.355,z,.24,.31,.11,wood,solid,8)
 for(let j=0;j<4;j++)cyl(x+.19*cos(j*P/2),y,z+.19*sin(j*P/2),.027,.027,.69,wood)
 glow(x,y,z,2.6,0xff721d,.79)}
for(let j=0;j<28;j++){
 let z=80+j*.51
 box(14,.012,z,5,.155,.48,j%2?0xa35d49:0x9b624c,rough)
 if(j%5===0){
 for(let s of [-1,1]){let x=14+s*2.35
 cyl(x,1.58,z,.13,.19,4.36,wood,rough)
 lantern(x-s*.52,3.15,z)}
 box(14,3.82,z,6,.22,.26,wood);box(14,4.04,z,6.6,.19,.68,roof,tile)
 }}
for(let s of [-1,1])box(14+s*2.35,1,87,.16,.13,14,wood)
for(let j=0;j<28;j++){
 let a=j*tau/28
 if(cos(a)<-.92||j===0)continue
 pine(14+20.5*sin(a),110+20.5*cos(a),6+7*r())}
for(let j=0;j<330;j++){
 let x=14+42*r()-21,z=110+42*r()-21
 if(Math.hypot(x-14,z-110)>20||Math.hypot(x-14,z-116)<8||Math.abs(x-14)<2||Math.abs(z-104)<2)continue
 for(let k=-1;k<=1;k++)cyl(x+k*.1,.18,z,.002,.075,.22+r()*.4,0x459477,solid,4,-k*.42)
 if(j%4===0)orb(x,.38,z,.127,.1,.127,j%8?0xff7cba:gold,lit)}
for(let j=0;j<110;j++){
 let x=j<57?14+2.7*r()-1.35:4+r()*22,z=j<57?94+r()*15:103+r()*2.2
 orb(x,.003,z,.57,.047,.46,j%2?slate:edge,rough)}
// Soup kitchen
blocks.push([5,100,1.44],[5,98.5,.83],[1.5,100,1.16,2.3],[8.65,100,1,2.2])
for(let x of [1.5,8.65]){
 box(x,.83,100,1.4,.16,4.1,wood,rough)
 for(let z of [98.35,101.65])box(x,.44,z,1.12,.84,.21,wood)
 for(let j=0;j<15;j++){
 let z=98.35+r()*3.2,u=x+r()-.5
 orb(u,1.05,z,.152,.162,.148,j%2?0xff532a:0xe69639)
 cyl(u,1.25,z,.046,.023,.14,0x69bb4d)}
 lantern(x,1.64,98.22)}
for(let x of [1,9]){
 cyl(x,2,97,.19,.24,4.1,wood,rough)
 for(let s of [-1,1])box(x+s*.71,3.6,97,1.9,.16,.21,wood,solid,s*.53)}
for(let j=0;j<17;j++){
 let x=1+j*.5,y=3.98-.9*sin(P*j/16)
 box(x,y,97,.55,.073,.08,wood,solid,-.335*cos(P*j/16))
 if(j%4===2)lantern(x,y-.43,97)
 else cyl(x,y-.33,97,.222,.005,.63,j%2?0xb6305f:0x308d90,solid,4)}
fire(5,0,100,.66)
for(let j=0;j<3;j++)cyl(5+.55*cos(j*tau/3),.4,100+.55*sin(j*tau/3),.071,.11,.8,iron)
orb(5,.84,100,.88,.55,.88,iron)
cyl(5,1.2,100,.85,.82,.39,iron)
cyl(5,1.38,100,.88,.88,.094,steel)
cyl(5,1.434,100,.782,.782,.018,0xf68427,lit,32)
for(let j=0;j<18;j++){let a=j*2.4,rho=.68*Math.sqrt(j/18)
 orb(5+rho*cos(a),1.455,100+rho*sin(a),.068,.036,.088,j%2?0xaedc5e:0xffeba8)}
for(let s of [-1,1])orb(5+s*.89,1.18,100,.18,.079,.12,steel)
glow(5,1.55,100,2.3,0xff8620)
for(let x of [2,8])pine(x,95,9)
house(5,91.8,0,8)
// Lily pond
blocks.push([14,116,7.36],[25,103,4.14])
const lake=new T.Mesh(new T.CircleGeometry(7.16,80),new T.ShaderMaterial({
 uniforms:{time:fxTime},vertexShader:'varying vec2 pos;void main(){pos=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 pos;uniform float time;
 void main(){
 vec2 p=pos;
 float t=time*.7;
 float d=length(p);
 float w=sin(p.x*3.+t+cos(p.y*6.-t))+cos(p.y*15.+t*2.+sin(p.x*4.+t))+sin(26.*d-3.*t);
 vec3 c=mix(vec3(.008,.025,.089),vec3(.014,.22,.33),smoothstep(3.,7.,d+w*.27));
 c+=vec3(.32,.43,.65)*smoothstep(1.94,3.,w);
 float ray=cos(8.*atan(p.y,p.x)+w*.16);
 c+=vec3(.89,.38,.09)*smoothstep(.94,1.,ray)*(.41+.2*w);
 c+=vec3(.32,.22,.53)*smoothstep(.88,1.,sin(d*12.-t*1.8+w*.37))*.44;
 gl_FragColor=vec4(c,1.);}`}))
lake.rotation.x=-P/2;lake.position.set(14,.114,116);scene.add(lake)

cyl(14,.063,116,7.15,7.15,.095,0x124279,solid,52)
for(let j=0;j<54;j++){
 let a=j*tau/54
 orb(14+7.13*sin(a),.084,116+7.13*cos(a),.56,.14+r()*.23,.47,slate,rough)}
for(let j=0;j<30;j++){
 let a=j*2.4,h=6.6*Math.sqrt(j/30),x=14+h*sin(a),z=116+h*cos(a)
 cyl(x,.14,z,.49,.5,.047,0x318265,solid,10)
 if(j%2)continue
 for(let i=0;i<7;i++){let b=i*tau/7
 orb(x+.147*cos(b),.256,z+.147*sin(b),.118,.174,.095,0xff9dda,lit,.76,b)}
 glow(x,.44,z,1.8,0xff48ab,.56)}
for(let j=0;j<8;j++){
 let a=j*tau/8,x=14+3.1*cos(a),z=116+3.1*sin(a)
 cyl(x,2.26,z,.169,.21,4.5,wood,rough)
 lantern(x,3.56,z)}
cyl(14,.41,116,3.66,3.86,.64,edge,wall,8)
for(let j=0;j<3;j++){
 cyl(14,5.08+j*1.17,116,2.27-j*.99,4.72-j*1.31,1.58,0x397985,tile,8)
 cyl(14,4.28+j*1.17,116,4.75-j*1.31,4.71-j*1.31,.119,gold,solid,8)}
orb(14,8.41,116,.26,.54,.26,gold,lit)
// Observatory
cyl(25,2.77,103,3.56,3.95,5.54,slate,wall,24)
for(let j=0;j<16;j++){let a=tau*j/16
 box(25+3.73*sin(a),3.62,103+3.73*cos(a),.55,1.98,.23,j%3?0xffc674:0x94eaff,lit,0,a)}
for(let y of [.26,2.4,5.52])cyl(25,y,103,4.02,4.05,.26,edge,wall,24)
orb(25,5.43,103,3.87,3.78,3.87,0x314587,tile)
for(let j=0;j<12;j++){let a=j*tau/12
 for(let i=0;i<7;i++){let b=i*.211
 orb(25+3.89*sin(a)*cos(b),5.78+3.76*sin(b),103+3.89*cos(a)*cos(b),.091,.102,.093,gold,lit)}}
for(let s of [-1,1])tower(25+s*5.7,0,99,1.52,6)
blocks.push([19.3,99,2.14],[30.7,99,2.14])
flush(scene)
const globe=group(scene,25,11.9,103)
for(let i=0;i<3;i++){
 let ring=new T.Mesh(new T.TorusGeometry(1.95+i*.31,.058,6,56),new T.MeshBasicMaterial({color:i===1?0x86dfff:gold}))
 ring.rotation.set(i*.89,i*.52,.24);globe.add(ring)}
orb(0,0,0,1.15,1.15,1.15,0x83dcff,lit)
flush(globe);glow(25,11.95,103,8,0x358aff,.85)
const steam=Array.from({length:10},()=>glow(5,2,100,1,0xffe6d4,.23))
const rings=[]
for(let j=0;j<10;j++){let o=new T.Mesh(new T.RingGeometry(.963,1,40),new T.MeshBasicMaterial({color:0xbadfff,transparent:true,opacity:.26,depthWrite:false}));o.rotation.x=-P/2;o.position.set(14+5*cos(j*.628),.122,116+5*sin(j*.628));scene.add(o);rings.push(o)}
// Villagers use local coordinates. Their feet, hands and torsos move separately.
const walkers=[]
function villager(x,z,rx,rz,shirt,cap,cook=false){
 let root=group(scene,x,0,z),trunk=group(root),feet=[],hands=[],skin=0xe99567
 let hair=cook?0xffeed9:cap===0x428e88?0x783c27:0xe4c7a2
 cyl(0,1.03,0,.331,.424,.84,shirt)
 cyl(0,.84,0,.417,.422,.115,wood)
 box(0,.84,.434,.148,.113,.052,gold)
 orb(0,1.668,0,.403,.433,.378,skin)
 orb(0,1.584,.404,.119,.125,.129,skin)
 orb(0,1.519,-.162,.45,.47,.29,hair)
 for(let s of [-1,1]){
 orb(s*.406,1.665,0,.122,.161,.094,skin)
 orb(s*.157,1.706,.338,.081,.089,.056,0xfff0cf)
 orb(s*.151,1.707,.388,.043,.066,.029,0x23162a)
 orb(s*.147,1.728,.413,.014,.019,.011,0xffffff)
 orb(s*.15,1.836,.354,.112,.037,.036,hair,.17*s)
 orb(s*.254,1.565,.292,.081,.044,.033,0xdc6957)
 orb(s*.124,1.451,.398,.157,.068,.071,hair,-s*.27)
 for(let j=0;j<3;j++)orb(s*.351,1.789-j*.143,-.052,.114,.171,.221,hair)}
 for(let s of [-1,1]){
 orb(s*.417,1.66,.08,.063,.089,.036,0xcb6243)
 for(let j=0;j<4;j++)orb(s*(.172+j*.036),1.617+.027*sin(j*3),.354-j*.023,.011,.011,.014,0xad4f34)
 for(let j=0;j<3;j++)orb(s*.208,1.225-j*.151,cook?.418:.327,.026,.026,.025,brass)}
 if(cook){
 box(0,.841,.417,.314,.204,.039,0xe2bf9a,rough)
 box(0,.907,.439,.336,.026,.023,0xb04632)
 cyl(0,2.014,0,.44,.448,.053,0xb04632)
 cyl(0,2.074,0,.406,.445,.299,0xfff4dd)
 for(let j=0;j<7;j++)orb(.298*cos(j*.9),2.321,.298*sin(j*.9),.256,.336,.257,0xfff7ee)
 orb(0,2.397,0,.34,.335,.34,0xfff7ee)
 box(0,1.019,.379,.522,.781,.058,0xf7debb)
 }else{
 cyl(0,1.958,0,.434,.476,.164,cap)
 cyl(.089,2.347,0,.064,.427,.729,cap,rough,12,-.257)
 orb(.193,2.727,0,.091,.092,.091,gold)
 cyl(0,1.367,0,.344,.351,.119,cap)}
 flush(trunk)
 for(let s of [-1,1]){
 let foot=group(trunk,s*.173,.69,0),hand=group(trunk,s*.364,1.3,0)
 feet.push(foot);hands.push(hand)
 cyl(0,-.268,0,.128,.107,.547,iron);orb(0,-.543,.071,.149,.124,.234,wood);flush(foot)
 cyl(0,-.213,0,.125,.141,.49,shirt);cyl(0,-.428,0,.155,.154,.088,cap)
 orb(0,-.543,0,.129,.143,.126,skin);flush(hand)}
 shadow(0,0,2.65,1.66,.111);root.add(scene.children.at(-1))
 walkers.push({root,trunk,feet,hands,x,z,rx,rz,cook})
}
villager(4.46,98.62,0,0,0x9f3248,0xffe5b3,true)
villager(44,46,1.31,8.5,0x236e64,0xb72d38)
villager(44,46,2.34,10,0x533896,0x428e88)
villager(-34,44,5.3,1.29,0x9b3935,0x428e88)
villager(11,104,4.5,1.26,0x5c42ae,0xc84828)
villager(14,81,1.12,10,0x326b95,0xce5838)
villager(0,30,1.2,5.5,0x643fb3,0x428e88)
cyl(4.46,.19,98.62,.65,.71,.38,wood,rough);flush(scene)
let ladle=group(scene)
cyl(0,-.18,0,.042,.044,1.96,wood)
orb(0,-1.12,0,.139,.198,.104,wood);flush(ladle)
function life(t){
 globe.rotation.set(t*.27,t*.69,t*.17)
 steam.forEach((s,j)=>{let p=(t*.47+j*.1)%1;s.position.set(5+.35*sin(t+j)+p*.24,1.48+1.79*p,100+.2*cos(j));s.scale.setScalar(.38+p);s.material.opacity=.35*(1-p)})
 rings.forEach((s,j)=>{let p=(t*.36+j*.136)%1;s.scale.setScalar(.18+p*1.33);s.material.opacity=.32*(1-p)})
 walkers.forEach(({root,trunk,feet,hands,x,z,rx,rz,cook,trip},j)=>{
 let a=t*2.19/Math.max(1,rx,rz)+j*2.37,step=t*7.37+j
 if(trip){
 let f=(trip.offset+1.86*t/trip.length)%2,u=1-Math.abs(1-f)
 let pos=trip.track.getPointAt(u),dir=trip.track.getTangentAt(u)
 root.position.set(pos.x,ground(pos.x,pos.z)+.012,pos.z)
 root.rotation.y=Math.atan2(dir.x,dir.z)+(f>1?P:0)
 }
 root.visible=root.position.distanceToSquared(cam.position)<56**2
 if(!root.visible)return
 if(cook){
 trunk.position.y=.36;trunk.rotation.y=.126*sin(t*2.5)
 hands[1].rotation.x=-1.98+.24*cos(t*2.5)
 hands[1].rotation.z=-.42+.38*sin(t*2.5)
 hands[0].rotation.x=-.48
 hands[1].localToWorld(ladle.position.set(0,-.545,0))
 let end=new V(5+.37*sin(t*2.5),1.38,100+.34*cos(t*2.5))
 ladle.quaternion.setFromUnitVectors(new V(0,-1,0),end.clone().sub(ladle.position).normalize())
 ladle.scale.y=ladle.position.distanceTo(end)/1.12
 }else{
 if(!trip){root.position.set(x+rx*sin(a),.074,z+rz*cos(a))
 root.position.y=ground(root.position.x,root.position.z)+.012
 root.rotation.y=Math.atan2(rx*cos(a),-rz*sin(a))}
 trunk.position.y=.065*Math.abs(sin(step))
 for(let i=0;i<2;i++){feet[i].rotation.x=(i?1:-1)*.52*sin(step);hands[i].rotation.x=-feet[i].rotation.x*.8-.14}
 }})
 ladle.visible=walkers[0].root.visible
}

// Heraldry, lancet windows and a rose window over the gate
function rosette(x,y,z,R){
 for(let j=0;j<24;j++){
 let a=tau*j/24
 box(x+R*sin(a),y+R*cos(a),z,.274*R,.113*R,.16,j%2?edge:brass,solid,-a)
 if(j%2===0){
 orb(x+.655*R*sin(a),y+.655*R*cos(a),z,.103*R,.245*R,.092,j%4?0x8870ff:0x9fe5ff,lit,-a)
 box(x+.47*R*sin(a),y+.47*R*cos(a),z+.11,.052,.77*R,.084,brass,solid,-a)
 }}
 orb(x,y,z+.04,.25*R,.25*R,.17,0xffd991,lit)}
rosette(0,15.92,-16.37,1.72)
rosette(0,8.35,-15.58,1.47)
for(let s of [-1,1]){
 for(let y of [6.8,13.2,18.96])cyl(5*s,y,-16,1.994,2.033,.135,brass,solid,20)
 let x=s*5
 box(x,15.81,-13.82,1.8,.134,.156,brass)
 box(x,13.67,-13.8,1.42,4.14,.083,0x71134a)
 for(let k of [-1,1]){
 box(x+k*.645,13.67,-13.73,.062,4.14,.076,brass)
 for(let q of [-1,1])box(x+.22*k,13.7+.402*q,-13.7,.085,.944,.1,gold,lit,k*q*.5)}
 orb(x,13.72,-13.652,.131,.205,.065,0xffefb5,lit)
 for(let j=0;j<10;j++)box(x+(j-4.5)*.14,11.65-.052*Math.abs(j-4.5),-13.8,.146,.24+.11*Math.abs(j-4.5),.09,0x71134a)
 for(let j=0;j<10;j++){let z=23-4*j,y=floor(z)
 box(s*3.41,y+1.49,z,.75,.22,.763,0x3c3454)
 box(s*3.41,y+1.64,z,.79,.089,.783,brass)
 cyl(s*3.41,y+1.897,z,.202,.309,.46,roof,wall,8)
 cyl(s*3.41,y+2.268,z,.018,.225,.375,0xa7c8ff,lit,6)}
}
// Subtle roadside planting. Clusters are batched by area for culling.
flush(scene)
const sprig=new T.ConeGeometry(1,1,3)
function meadow(x,z,rx,rz,count){
 for(let j=0;j<count;j++){
 let a=r()*tau,d=Math.sqrt(r()),u=x+rx*d*cos(a),v=z+rz*d*sin(a)
 if(v>78&&Math.hypot(u-14,v-116)<7.46||v>78&&Math.abs(u-14)<2.1||v>94&&Math.abs(v-104)<1.44||v<70&&Math.abs(u)<2&&v<39||Math.hypot(u,v-42)<3.46||u<-18&&Math.abs(v-44)<1.82||u<-18&&Math.abs(u+44)<1.68)continue
 let h=.12+r()*.376
 for(let k=-1;k<=1;k++)part(sprig,u+.085*k,h*.35,v,.055,h,.068,[0x548049,0x32685c,0x759c63,0x437855][j%4],solid,1,1,.44*sin(j),j*3,k*.576)
 if(j%8===0){
 let c=[0xff86bf,0xffca61,0xbdb4ff][j%3]
 for(let k=0;k<4;k++)part(sprig,u+.077*sin(k*1.57),h*.83,v+.077*cos(k*1.57),.085,.152,.073,c,solid,1,1,.94*cos(k*1.57),0,-.94*sin(k*1.57))
 orb(u,h*.89,v,.038,.045,.038,0xffde90,lit)}
 }
 flush(scene)}
meadow(0,42,12,12,1080)
meadow(-44,44,17,17,1210)
meadow(14,110,19,19,1280)
// Hanging strings of little pennants over the market
for(let z of [38,46,55])for(let i=-9;i<=9;i++){
 let x=44+i*.51,y=4.96+.015*i*i
 box(x,y,z,.54,.035,.042,wood,solid,i*.055)
 cyl(x,y-.33,z,.225,.002,.63,[0x257982,0xe19a39,0xb4384c][(i+9)%3],solid,4)}
// Carved timber and gold finials of the pavilion
for(let j=0;j<8;j++){
 let a=j*tau/8,x=14+3.1*cos(a),z=116+3.1*sin(a)
 for(let y of [1,1.24,2.94,4.17])cyl(x,y,z,.245,.242,.112,brass,solid,8)
 for(let s of [-1,1])box(x+s*.392*sin(a),3.886,z-s*.392*cos(a),.145,1.34,.154,wood,solid,-s*.813,P/2-a)}
flush(scene)
const emberPoints=[],embers=new T.BufferGeometry()
for(let i=0;i<74;i++)emberPoints.push(0,0,0)
embers.setAttribute('position',new T.Float32BufferAttribute(emberPoints,3));let sparks=new T.Points(embers,new T.PointsMaterial({color:0xffae3e,map:halo,size:.077,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));sparks.frustumCulled=false;scene.add(sparks)
function flicker(t){for(let j=0;j<74;j++){
 let p=(j*.618+t*(.24+.092*sin(j)))%1
 embers.attributes.position.setXYZ(j,(j<46?0:5)+.52*cos(j*71+p*3)+p*.45,p*2.7+.25,(j<46?42:100)+.59*sin(j*5+p*3))}
 embers.attributes.position.needsUpdate=true}

const motes=new T.BufferGeometry(),dots=[]
for(let i=0;i<2200;i++)dots.push(i>=1600?14+r()*38-19:i<1100?(r()-.5)*18:-62+r()*35,r()*8,i>=1600?84+r()*45:i<1100?r()*68-18:29+r()*32)
motes.setAttribute('position',new T.Float32BufferAttribute(dots,3))
const dust=new T.Points(motes,new T.PointsMaterial({map:halo,color:0xffe6cc,size:.175,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));scene.add(dust)
// Balloon ferry over the eastern lookout. Local X runs from stern to bow.
const ferry=group(scene),prop=group(ferry,-4.75,.51,0)
function beam(a,b,w,c){
 let A=new V(...a),B=new V(...b),dir=B.clone().sub(A),mid=A.lerp(B,.5)
 let e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir.clone().normalize()),'YXZ')
 part(cube,mid.x,mid.y,mid.z,w,dir.length(),w,c,solid,1,1,e.x,e.y,e.z)}
for(let j=0;j<18;j++){
 let g=new T.SphereGeometry(1,5,20,j*tau/18,tau/18+.003)
 part(g,0,6.15,0,3.05,3.05,5.59,j%2?0xa03235:0xffc777,solid,1,1,0,P/2)}
for(let i=-2;i<=2;i++){
 let x=i*1.84,w=3.1*Math.sqrt(1-(x/5.59)**2)
 part(new T.TorusGeometry(w,.065,5,32),x,6.15,0,1,1,1,0x613326,solid,1,1,0,P/2)
 for(let s of [-1,1])beam([x,6.15,s*w],[x*.87,.58,s*1.17],.047,0x583128)}
orb(0,0,0,4.27,1.12,1.43,0x844223,rough)
orb(0,.39,0,4.38,.29,1.52,brass)
box(-1.59,1.12,0,2.29,1.16,1.88,wood,rough)
box(-1.59,1.77,0,2.56,.19,2.17,0x245364)
for(let s of [-1,1]){
 for(let j=-3;j<=3;j++){
 let x=j*.89,z=s*1.4*Math.sqrt(1-(x/4.27)**2)
 orb(x,-.17,z,.208,.208,.087,brass)
 orb(x,-.17,z+s*.064,.14,.14,.06,0xffdb63,lit)
 if(j<0)box(-.13+j*.7,1.18,s*.96,.44,.62,.057,gold,lit)
 }
 beam([2.83,.48,s*.76],[5.2,1.58,0],.131,brass)}
beam([5.2,1.58,0],[5.2,1.04,0],.046,wood)
orb(5.2,.96,0,.214,.327,.214,0xffdd80,lit)
ferry.add(glow(5.2,.96,0,2.9,0xff8a0a))
for(let s of [-1,1])orb(s*5.45,6.15,0,.42,.71,.71,brass)
beam([-3.12,.1,0],[-4.82,.51,0],.26,brass)
flush(ferry)
for(let j=0;j<3;j++){let a=tau*j/3
 part(ballGeo,0,.78*cos(a),.78*sin(a),.081,.836,.21,brass,solid,1,1,a)
}
flush(prop)
function fly(t){
 let a=t*.152
 ferry.position.set(79+3.8*cos(a),13.8+.72*sin(2*a),46+4.3*sin(a))
 ferry.rotation.set(.039*sin(t),-1.23+.46*sin(a),.04*cos(t*.81),'YXZ')
 prop.rotation.x=t*5.6}
for(let i=0;i<16;i++){
 box(56.13+i*.59,.033,46,.55,.161,5.7,i%2?0x9d6943:0x754836,rough)
 if(i%5===0)for(let s of [-1,1]){
 let x=56.13+i*.59,z=46+2.72*s
 cyl(x,.69,z,.161,.212,1.73,wood,rough)
 lantern(x,1.86,z)}}
for(let s of [-1,1])box(60.5,1.02,46+2.72*s,9.17,.094,.114,brass)
flush(scene)

let views=[['De Maanbrug',0,3.05,24,.121,0],['Sintelwoud',0,2.55,50,.035,0],['De Magiër',2.36,1.82,44.28,.19,.52],['Zonnedal',44,2.7,51,.355,0],['Glimmerwoud',-26,2,44,.09,P/2],['De Stermolen',-44,2.5,49,.24,0],['Sterrenboog',-44,2,47,.2,P],['Lampionbrug',14,2,79,.1,P],['Soepketel',5,2.38,104,.0,0],['Leliemeer',14,2,106,.17,P],['Sterrenwacht',25,2.7,118,.33,0],['Luchthaven',58,3,46,.37,-P/2]]
let starts=[[0,18.3],[0,49],[2.5,44.8],[44,50],[-27,44],[-44,46],[-44,48],[14,81],[5.46,103.45],[14,107],[25,115],[61.5,46]]
const nightNames=['Vlindermaan','Grijnsdorp','Spiraalslot','Ogenvallei','De Waker','Kaarsenhof','Goudtroon','Gifketel']
const angles=[.21,.294,.327,.105,.32,.334,.168,-.034]
// The same coastline and paths drive the terrain, walking bounds and atlas.
const land=group(scene),trails=[],groveProps=[]
const coast=[[18,-52,32],[24,-64,57],[39,-70,70],[61,-66,74],[77,-55,74],[95,-62,82],[113,-55,78],[128,-47,67],[148,-39,75],[164,-41,77],[176,-52,88],[186,-47,89],[207,-56,112],[231,-67,122],[254,-79,91],[274,-71,96],[292,-96,112],[315,-93,119],[340,-76,113],[365,-85,105],[383,-69,77],[394,-31,39],[400,-16,11]]
function shore(z){
 for(let j=1;j<coast.length;j++){
 let [v,l,h]=coast[j-1],[w,m,k]=coast[j]
 if(z>=v&&z<=w){let f=(z-v)/(w-v);return [l+(m-l)*f,h+(k-h)*f]}}
 return [Infinity,-Infinity]
}
function inland(x,z,margin=0){
 let [l,h]=shore(z)
 return x>l+margin&&x<h-margin&&z<400-margin
}
const districts=[[-5,196,P],[-33,264,P],[-48,357,P],[8,325,P],[60,222,-P/2],[79,327,P],[-75,302,P/2],[41,281,-P/2]].map(([x,z,a],id)=>{
 let s=sin(a),c=cos(a)
 views.push([nightNames[id],x+s*10,2.38,z+c*10,angles[id],a])
 starts.push([x+s*8,z+c*8])
 return {x,z,a,s,c,id}
})
land.name='valley'
buildHills()
const rim=coast.map(([z,l])=>[l,z]).concat(coast.map(([z,l,h])=>[h,z]).reverse())
box(14,-27,270,440,2,440,0xada7ef,lit)
for(let j=0;j<52;j++){
 let a=j*tau/52
 if(cos(a)<.8)peak(14-160*sin(a),275-175*cos(a),35+r()*56,17+r()*11,r()*.3,j)}
function bankFrame(row,i){
 let t=row[Math.min(i+1,row.length-1)].clone().sub(row[Math.max(0,i-1)]).normalize()
 return [t.z,-t.x]
}
const banks=river.map((p,i)=>{
 let [nx,nz]=bankFrame(river,i),w=2.48+.38*sin(i*.112)+.34*sin(i*.045)
 return [-1,1].map(s=>[p.x+s*nx*w,p.z+s*nz*w])
})
// Current, shallow margins and moving reflections.
{
 let geo=new T.BufferGeometry(),pos=[],uv=[],ix=[]
 banks.forEach((pair,i)=>{
 for(let j=0;j<2;j++){pos.push(pair[j][0],.001,pair[j][1]);uv.push(j,i*.78)}
 let k=i*2;if(i)ix.push(k-2,k,k-1,k-1,k,k+1)})
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix)
 let mat=new T.ShaderMaterial({uniforms:{time:fxTime,fogTint:{value:scene.fog.color}},side:T.DoubleSide,
 vertexShader:`varying vec2 v;varying float distanceToEye;
 void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);distanceToEye=length(p.xyz);gl_Position=projectionMatrix*p;}`,
 fragmentShader:`uniform float time;uniform vec3 fogTint;varying vec2 v;varying float distanceToEye;
 void main(){
 float t=v.y-time*.72,x=v.x*2.-1.,edge=abs(x);
 float wave=sin(t*4.2+sin(x*6.+t)*2.)+.54*sin(t*13.+x*14.+sin(x*9.-time));
 vec3 c=mix(vec3(.015,.031,.13),vec3(.024,.23,.29),smoothstep(.15,1.,edge));
 c+=vec3(.052,.09,.19)*(.48+.42*wave);
 c+=vec3(.32,.54,.88)*smoothstep(1.38,1.54,wave)*(.46+.41*sin(t*.4));
 c+=vec3(.12,.25,.32)*smoothstep(.89,1.,edge+.045*wave);
 gl_FragColor=vec4(mix(c,fogTint,1.-exp(-.00016*distanceToEye*distanceToEye)),1.);
 }`})
 land.add(new T.Mesh(geo,mat))
}

// A timber causeway starts on the far bank of the lily pond.
for(let j=0;j<51;j++)box(14,.014,125+j*.5,5,.134,.483,j%2?wood:0x986346,rough)
for(let s of [-1,1]){
 box(14+s*2.35,1,137.5,.14,.12,24,brass)
 for(let z=126;z<=150;z+=4){
 cyl(14+2.35*s,.43,z,.15,.23,3.2,wood)
 lantern(14+2.35*s,2.38,z)}}
// Worn stone lanes through the settlements, narrower tracks in the woods.
function trail(width,...nodes){
 let path=new T.CatmullRomCurve3(nodes.map(([x,z])=>new V(x,0,z)))
 let samples=path.getSpacedPoints(Math.ceil(path.getLength()/1.3))
 samples.width=width;trails.push(samples)
 let rows=samples.map((p,i)=>{
 let tangent=samples[Math.min(i+1,samples.length-1)].clone().sub(samples[Math.max(0,i-1)]).normalize()
 return [-1,1].map(side=>{
 let w=side*(width+.14*sin(i*.44)+.12*r())
 return [p.x+w*tangent.z,p.z-w*tangent.x]})})
 pave(rows,.006+trails.length*.00063,width>2?0x877494:0x95819a,road)
 if(trails.length>12&&trails.length<=20)return
 for(let i=6;i<rows.length-4;i+=12){
 let [x,z]=rows[i][i%5<2?0:1]
 cyl(x,.59,z,.082,.135,1.21,wood,rough);lantern(x,1.51,z)}
}
trail(2.42,[14,149],[13,157],[1,164],[-5,172],[-5,180])
trail(2.3,[-5,212],[-6,220],[-19,228],[-29,231],[-33,240],[-33,248])
trail(2.45,[-33,280],[-32,287],[-21,297],[-19,311],[-32,320],[-45,323],[-48,341])
trail(1.7,[-32,287],[-45,295],[-52,302],[-64,302])
trail(1.85,[-6,220],[4,225],[14,235],[27,234],[34,224],[44,222])
trail(1.55,[14,235],[8,246],[-2,252],[-4,263],[6,276],[17,281],[30,281])
trail(2.1,[17,281],[19,292],[10,301],[8,310])
trail(1.72,[-21,297],[-6,291],[3,295],[10,301])
trail(1.46,[-4,263],[-17,253],[-20,239],[-29,231])
trail(1.73,[8,341],[10,349],[20,355],[42,351],[57,341],[56,317],[63,305],[77,303],[79,311])
trail(2.3,[34,224],[37,239],[53,248],[63,266],[77,279],[82,290],[77,303])
trail(1.42,[-45,323],[-30,337],[-9,348],[10,349])
// Use the same tapered paving in the streets and along their approaches.
const villageLines=[]
for(let b of districts){
 let nodes=b.id>=6?[[0,14],[0,10]]:b.id===2||b.id===5?[[0,18],[0,12],[0,-15]]:b.id===4?[[0,18],[0,10],[0,-8],[0,-20],[0,-24]]:[[0,18],[.15,10],[0,-8],[0,-18]]
 let points=nodes.map(([u,v])=>[b.x+u*b.c+v*b.s,b.z+v*b.c-u*b.s])
 villageLines.push(route(points))
 trail(b.id>=6?2.36:b.id===0||b.id===3?2.26:3.1,...points)
}
for(let [i,nodes] of northRoads.entries())trail([2.21,1.66,2.12,1.82,2.19,1.64,1.59,1.35,1.78][i],...nodes)
// Intermittent stone walls, worn verges, and wooden crossings where trails meet the river.
function crossing(x,z){
 return closeLine(river,x,z,3.03)}
function marginPoint(row,i,d){
 let [nx,nz]=bankFrame(row,i)
 return [row[i].x+nx*d,row[i].z+nz*d]}
for(let [j,row] of trails.entries()){
 let width=row.width
 for(let i=1;i<row.length-1;i++){
 let {x,z}=row[i],[nx,nz]=bankFrame(row,i),angle=Math.atan2(-nz,nx)
 if(crossing(x,z)&&Math.hypot(x-14,z-116)>7){
 let span=row[i].distanceTo(row[i-1])
 for(let q of [-1,1])box(x-q*nz*span*.25,.032,z+q*nx*span*.25,width*2+.44,.064,span*.52,q===1?0x9e6d50:0x7d5039,rough,0,angle)
 if(i%3===0)for(let s of [-1,1]){
 let [u,v]=marginPoint(row,i,s*(width+.17))
 cyl(u,.51,v,.114,.152,1.21,wood,rough)
 orb(u,1.18,v,.106,.166,.099,0xffcb70,lit)}
 continue}
 if(j>=12&&j<20)continue
 for(let s of [-1,1]){
 let [u,v]=marginPoint(row,i,s*(width+.21+.31*r()))
 if(!inland(u,v,1)||crossing(u,v))continue
 if(i%3!==0)orb(u,.016,v,.22+.31*r(),.047,.18+.21*r(),0x817796,rough)
 if((j+3*s+Math.floor(i/8))%7===0&&i>3&&i<row.length-4&&!trails.some(other=>other!==row&&closeLine(other,u,v,3.1))){
 let [m,n]=marginPoint(row,i,s*(width+1.05))
 box(m,.327,n,.43,.64,1.32,0x897f9e,wall,0,angle)
 box(m,.67,n,.54,.119,1.31,slate,rough,0,angle)
 groveProps.push([m,n,.59])}
 for(let k=0;k<3;k++){
 let h=.17+r()*.37
 part(sprig,u+s*.13*k,h*.38,v,.072,h,.084,0x427455,solid,1,1,.28,k,.4*k-.5)}
 if(i%4===0)orb(u,.368,v,.105,.087,.111,i%8?0xc1b3ff:gold,lit)
 }}
}
for(let i=2;i<banks.length-2;i++){
 let s=i%2,[x,z]=banks[i][s]
 if(nearTrail(x,z,3.2)||Math.abs(z-44)<3&&Math.abs(x+21)<5||Math.abs(x-14)<3.3&&z<153)continue
 if(i%3!==0)orb(x,.042,z,.32+.44*r(),.09+.27*r(),.42+r()*.35,0x6a6c85,rough)
 if(i%3===0){
 for(let q=-1;q<=1;q++){
 let h=.48+.51*r()
 cyl(x+q*.17,h*.5,z,.02,.036,h,0x568b50,solid,5)
 orb(x+q*.17,h,z,.064,.148,.065,0xb47c50)}
 if(i%9===0)orb(x,.35,z,.116,.094,.135,0x82eaff,lit)}
}
flush(land)

// A wayside observatory tucked against a pool.
cyl(21,-.03,226,6,6,.138,0x87789a,road,40)
cyl(21,.33,226,2.45,2.8,.66,slate,wall,32)
cyl(21,.7,226,2.44,2.51,.18,brass,solid,32)
const compass=group(land,21,4,226)
flush(land)
for(let j=0;j<3;j++)part(new T.TorusGeometry(2.1+j*.31,.07,6,56),0,0,0,1,1,1,gold,lit,1,1,j*.85,.6*j)
for(let s of [-1,1])cyl(0,s*.81,0,0,.94,1.64,0xa5ffff,lit,6,s<0?P:0)
flush(compass);glow(21,4,226,8,0x41bfff)
const treesStart=blocks.length
// Smallholdings at the edge of town. Keep roads clear of vegetation.
const crofts=[[51,71,-P/2,33],[51,99,P/2,34],[-32,74,-P/2,35],[-24,102,-P/2,36],[23,153,-P/2,37],[45,256,P/2,38]]
for(let [x,z,a,id] of crofts){
 house(x,z,a,id)
 let s=sin(a)
 for(let side of [-1,1]){
 for(let j=0;j<5;j++){
 let u=x+s*(j*.92-2),v=z+side*4.4
 cyl(u,.51,v,.078,.115,1.08,wood,rough,6)
 if(j)for(let y of [.34,.75])box(u-s*.46,y,v,1.01,.108,.107,wood,rough)}
 for(let j=0;j<9;j++){
 let u=x+s*(r()*4-2),v=z+side*(4.73+r()*.68)
 orb(u,.226,v,.34,.32,.27,j%3?0x507844:0x9f542a,rough)}}
}
flush(land)
// Ridges form silhouettes instead of an abrupt flat horizon.
for(let j=0;j<coast.length-1;j++){
 let [z]=coast[j],[next]=coast[j+1]
 for(let side of [-1,1])for(let q=0;q<4;q++){
 let v=z+(next-z)*q/4,[l,h]=shore(v),u=(side<0?l:h)+side*(6+r()*7)
 if(Math.hypot(u-63,v-46)<25)continue
 let w=9+r()*12
 orb(u,-2.8,v,w*.71,7+r()*16,w,0x393e67,rough,.16*side)
 orb(u-side*4,-2.9,v,w*.6,5+r()*6,w*.84,0x245452,rough)
 }}
flush(land)

for(let j=0;j<520;j++){
 let x=-69+r()*152,z=25+125*r()
 if(!inland(x,z,2)||keepClear(x,z)||nearTrail(x,z,3.8)||Math.abs(z-44)<4||Math.hypot(x-14,z-116)<10||Math.abs(x-14)<4&&z>75||x>26&&z<64||z<61&&x<25||hits(blocks,x,z)||groveProps.some(([u,v])=>Math.hypot(u-x,v-z)<1.9)||crofts.some(([u,v])=>Math.hypot(u-x,v-z)<7))continue
 if(Math.hypot(x-25,z-103)<9||Math.hypot(x-5,z-100)<9)continue
 if(j%3===0)pine(x,z,5+r()*10)
 else{
 let h=2+5*r()
 cyl(x,h*.39,z,.094,.188,h*.78,wood,rough,6)
 for(let k=0;k<4;k++){
 let w=1.03+.09*h
 orb(x+.78*sin(k*2),h*.68+.27*k,z+.83*cos(k*2),w,w*1.14,w,j%4?0x235747:0x723e62,rough)}
 blocks.push([x,z,.48])}}
for(let i=0;i<350;i++){
 let x=-85+r()*191,z=35+345*r(),w=2+r()*5
 if(!inland(x,z,1)||nearTrail(x,z,w+2.3)||closeLine(river,x,z,w+2.6))continue
 if(z<62||Math.hypot(x-14,z-109)<26||Math.hypot(x-18,z-214)<18||districts.some(b=>Math.hypot(x-b.x,z-b.z)<26)||crofts.some(([u,v])=>Math.hypot(u-x,v-z)<w+5))continue
 orb(x,-1.1,z,w,1.6+w*.45,w,0x315639,rough)
 blocks.push([x,z,w*.94])
}
flush(land)

blocks.push([21,226,3],[15,208,10])
cyl(15,.003,208,9.8,9.8,.085,0x2948aa,solid,52)
for(let i=0;i<64;i++){
 let a=i*tau/64,x=15+9.85*sin(a),z=208+9.85*cos(a)
 orb(x,.1,z,.8+r(),.3+r(),.91,slate,rough)
 if(i%5===0)orb(x,.98,z,.15,.41,.15,0x84f9ff,lit)}
function nearTrail(x,z,d){
 return trails.some(row=>row.some(p=>(p.x-x)**2+(p.z-z)**2<d*d))
}
function clearGround(x,z,w){
 if(crofts.some(([u,v])=>Math.hypot(u-x,v-z)<6))return false
 if(!inland(x,z,2)||z<151||closeLine(river,x,z,w+3.1)||Math.hypot(x-15,z-208)<11+w||Math.hypot(x-21,z-226)<6+w)return false
 for(let b of districts){
 let [u,v]=localPoint(b,x,z)
 if(Math.abs(u)<(b.id>=6?12:19)+w&&Math.abs(v)<21+w)return false}
 return !nearTrail(x,z,2.55+w)
}
// Groves and rock outcrops break up sight lines between bends.
for(let j=0;j<540;j++){
 let x=r()*212-96,z=149+r()*246
 if(!clearGround(x,z,1.8))continue
 if(j%4===0){
 let size=1+r()*2.58
 orb(x,.46,z,size,size*(1.4+r()),size*.89,0x514770,rough,.16)
 blocks.push([x,z,size+.23])
 }else pine(x,z,6+13*r())}
for(let j=0;j<2550;j++){
 let x=r()*205-95,z=150+r()*242
 if(!clearGround(x,z,.1))continue
 let h=.24+r()*.44
 cyl(x,h*.5,z,.014,.07,h,0x469769,solid,4)
 if(j%3===0)orb(x,h,z,.129,.124,.129,j%2?0xc194ff:gold,lit)}
flush(land)
const grove=blocks.splice(treesStart).concat(groveProps)
// Couriers travel between settlements, following the same curves as the player.
function courier(shirt,cap,offset,...legs){
 let points=[]
 for(let leg of legs){
 let row=typeof leg==='number'?trails[leg]:route(leg)
 if(points.length){
 let end=points.at(-1)
 if(end.distanceTo(row[0])>end.distanceTo(row.at(-1)))row=row.slice().reverse()
 while(row.length>1&&end.distanceTo(row[1])<end.distanceTo(row[0]))row=row.slice(1)
 }
 for(let p of row)if(!points.length||points.at(-1).distanceTo(p)>.65)points.push(p)
 }
 let track=new T.CatmullRomCurve3(points)
 villager(points[0].x,points[0].z,0,0,shirt,cap)
 let w=walkers.at(-1)
 w.trip={track,length:track.getLength(),offset}
}
courier(0x74324b,0x346458,.23,28)
courier(0x345998,0x9e3431,.71,23)
courier(0x4d3391,0xc45c26,.13,[[14,126],[14,140],[14,149]],0,12,1,13)
courier(0x3b7554,0x86324d,.6,[[14,235],[8,246],[-2,252],[-4,263],[6,276],[17,281]],6,15)
courier(0x7d385a,0x5e4496,.35,10,[[77,303],[79,313],[79,324]])
courier(0x456875,0xba3a2a,.72,2,14)

views.push(['Sterplein',17,3,238,.095,-.31])
starts.push([17,235])
function localPoint(b,x,z){return [(x-b.x)*b.c-(z-b.z)*b.s,(z-b.z)*b.c+(x-b.x)*b.s]}
function hits(list,x,z){return list.some(([u,v,r,s])=>s?Math.abs(x-u)<r&&Math.abs(z-v)<s:(x-u)**2+(z-v)**2<r*r)}
function obstructed(x,z){
 if(hits(grove,x,z))return true
 for(let b of districts){
 if(!b.world||Math.abs(x-b.x)>50||Math.abs(z-b.z)>50)continue
 let [u,v]=localPoint(b,x,z),w=Math.abs(u)
 if(hits(b.world.walls,u,v))return true
 if(b.id===3&&Math.hypot(u+1.26,v-1.42)<1.07)return true
 if(b.id===4&&(Math.hypot(u,v+38)<11.5||Math.hypot(u+17,v+32)<6.3))return true
 if((b.id===2||b.id===5)&&(v< -15&&v> -30&&w<11||v>=-15&&v<13.8&&Math.abs(w-3.47)<.57))return true
 if(b.id>=6&&((Math.abs(v-12.1)<.86&&w>3.74&&w<10.7)||Math.hypot(w-9.54,v-11.02)<1.9))return true
 if(b.id>=6&&(w<10.7&&v> -10&&v<12.8&&(w>9.2||v< -5||w<2.6&&v<(b.id===7?3.5:2)||Math.abs(w-7.9)<1&&[-7,-2,4,10].some(q=>Math.abs(v-q)<1))))return true
 }
 return false
}
// Detached lights, shadow decals and smoke sources in the daytime map.
for(let o of scene.children){
 if(o.isSprite||o.isPointLight||o===sails||o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.material.map===halo)
 o.position.y+=elevation(o.position.x,o.position.z)
}
for(let f of chimneys)f.y+=elevation(f.x,f.z)
const atlas=$('atlas'),ctx=atlas.getContext('2d')
function toggleMap(){atlas.hidden=!atlas.hidden;$('map').setAttribute('aria-expanded',String(!atlas.hidden))}
$('map').onclick=atlas.onclick=toggleMap
let baseAtlas
function drawMap(p){
 if(atlas.hidden)return
 const g=ctx
 g.setTransform(2,0,0,2,0,0)
 g.clearRect(0,0,360,540)
 g.translate(166,70)
 g.scale(1.04,1.04)
 function disk(x,z,r,fill,line='#a58c77'){
 g.beginPath();g.arc(x,z,r,0,tau);g.fillStyle=fill;g.fill();g.strokeStyle=line;g.lineWidth=.85;g.stroke()}
 function path(x,z,u,v,w=3){g.beginPath();g.moveTo(x,z);g.lineTo(u,v);g.strokeStyle='#c9a477';g.lineWidth=w;g.stroke()}
 function label(x,z,text,size=12){
 g.font=size+'px Georgia';g.textAlign='center';g.fillStyle='#ffedbd';g.lineWidth=3.5;g.strokeStyle='#15132d';g.strokeText(text,x,z);g.fillText(text,x,z)}
 if(baseAtlas){
 g.save();g.resetTransform();g.drawImage(baseAtlas,0,0);g.restore()
 }else{
 label(14,-43,'✧   V E S P E R V A L E   ✧',14)
 disk(0,-24,14,'#234052')
 path(0,-24,0,24)
 disk(14,116,7,'#4797ca')
 g.beginPath()
 for(let [x,z] of rim)g.lineTo(x,z)
 g.closePath();g.fillStyle='#234052';g.fill();g.strokeStyle='#a58c77';g.stroke()
 g.save();g.clip()
 for(let z=18;z<=400;z+=2)for(let x=-96;x<122;x+=2){
 let h=elevation(x,z)
 if(h<1)continue
 g.fillStyle='rgba(190,170,114,'+Math.min(.57,Math.floor(h/2)*.083)+')'
 g.fillRect(x,z,2,2)}
 g.restore()
 g.beginPath();for(let p of river)g.lineTo(p.x,p.z)
 g.lineWidth=5;g.strokeStyle='#529bc6';g.stroke()
 disk(14,116,7,'#4797ca')
 path(-44,44,-16,44);path(44,30,44,60);path(24,44,61,44);path(14,80,14,94);path(14,125,14,150)
 for(let points of trails){
 g.beginPath();for(let p of points)g.lineTo(p.x,p.z)
 g.lineWidth=2;g.strokeStyle='#c9a477';g.stroke()}
 disk(15,208,9,'#4797ca')
 for(let b of districts){

 disk(b.x,b.z,3.8,'#edbb71')
 label(b.x+(b.id===0?-14:0),b.z+(b.id===4?-10:15),nightNames[b.id])}
 disk(21,226,4,'#9891ff')
 for(let [x,z,name] of [[0,-18,'Maanbrug'],[-62,36,'Stermolen'],[0,60,'Sintelwoud'],[63,36,'Zonnedal'],[55,111,'Leliemeer'],[-12,227,'Sterplein']])label(x,z,name)
 label(14,428,'▲  Jij   ·   Tik om te sluiten',11)
 baseAtlas=document.createElement('canvas')
 baseAtlas.width=atlas.width;baseAtlas.height=atlas.height
 baseAtlas.getContext('2d').drawImage(atlas,0,0)
 }
 g.translate(p.x,p.z);g.rotate(-yaw)
 g.fillStyle='#88fffa';g.strokeStyle='#081024';g.lineWidth=1.5
 g.beginPath();g.moveTo(0,-10);g.lineTo(6,7);g.lineTo(0,4);g.lineTo(-6,7);g.closePath();g.fill();g.stroke()
}

let returnPoint=null
function landscape(p){
 let blend=T.MathUtils.smoothstep(p.z,129,181)
 let nearest=null,best=Infinity
 for(let b of districts){
 let distance=Math.hypot(p.x-b.x,p.z-b.z)
 if(distance<best){best=distance;nearest=b}
 if(!b.world&&(distance<142||free&&distance<226)){
 b.world=nightWorld(b.id);b.world.root.position.set(b.x,elevation(b.x,b.z),b.z);b.world.root.rotation.y=b.a
 }
 if(b.world){
 b.world.root.visible=distance<(free?227:143)
 if(b.world.root.visible)b.world.animate(t)
 }}
 let label=views[view][0]
 if(p.z>130&&!(p.z<152&&Math.abs(p.x-14)>5)){
 label=p.z<152&&Math.abs(p.x-14)<5?'Sterrenbrug':best<(nearest.id>=6?27:23)?nightNames[nearest.id]:Math.hypot(p.x-21,p.z-226)<14?'Sterplein':'Dwaalwoud'
 }else{
 let dist=Infinity
 for(let i=0;i<12;i++){
 let d=Math.hypot(p.x-starts[i][0],p.z-starts[i][1])
 if(d<dist){dist=d;label=views[i][0]}}
 if((dist>23||p.z>130)&&p.z>24)label=p.x<0?"Molenvelden":"Zilveroevers"
 }
 let title='✧  '+label+'  ✧'
 if($('name').textContent!==title)$('name').textContent=title
 drawMap(p)
 compass.rotation.y=t*.66;compass.position.y=4+.4*sin(t*1.6)
 let night=sky.material.uniforms
 night.night.value=nearest.id+1;night.mixNight.value=blend
 night.tint.value=1-T.MathUtils.smoothstep(14,29,best)
 scene.fog.color.set(0x8976d9).lerp(nightFog,blend)
 scene.fog.density=(.0108+.0018*blend)*(1-.54*T.MathUtils.smoothstep(p.y,12,78))
 return blend
}
const moonKey=new C(0xa6b5ff),nightFog=new C(0x47368e)
let view=0,yaw=0,pitch=0,free=false,phase=0,stride=0
function ground(x,z){return elevation(x,z)+surface(x,z)}
function surface(x,z){if(z>=124.75&&z<150.3&&Math.abs(x-14)<2.51)return .093;if(z>=146)return .063;if(x>55.8&&x<65.4&&Math.abs(z-46)<2.9)return .116;return z>=79.7&&z<94&&Math.abs(x-14)<2.6?.101:z<24&&Math.abs(x)<3?floor(z)+.014:x<-15&&x>-27&&Math.abs(z-44)<2?.118:x>21?.09:.046}
// Practice targets react to contact with the moving blade.
const targets=[]
function practice(x,z,a){
 const stand=group(scene,x,ground(x,z),z),body=group(stand,0,.57)
 stand.rotation.y=a
 cyl(0,.37,0,.074,.105,.74,wood,rough)
 for(let s of [-1,1])box(0,.069,0,.17,.138,1.1,wood,rough,0,s*.79)
 flush(stand)
 cyl(0,.49,0,.34,.23,.86,0xbf8848,rough)
 cyl(0,.66,0,.071,.071,1.29,wood,rough,10,P/2)
 orb(0,1.16,0,.212,.244,.21,0xcba363,rough)
 for(let y of [.15,.78,.92,1.24])cyl(0,y,0,y>.8?.223:.342,y>.8?.223:.342,.056,0x662337)
 for(let j=0;j<5;j++)cyl(0,.49,.33+.012*j,.303-.059*j,.303-.059*j,.026,j%2?0xffdda2:0xb42345,solid,24,0,P/2)
 flush(body)
 let spark=glow(0,.53,.48,1.95,0xffba57,0);body.add(spark)
 targets.push({body,spark,x,z,time:2})
}
practice(1.54,16.3,-.48)
practice(2.51,32,-.78)
practice(41.55,48,1.36)
const segment=new T.Line3(),center=new V(),near=new V()
function strikeTarget(a,b,stab){
 if(battle.active)return battle.strike(stab)
 segment.set(a,b)
 for(let obj of targets){
 center.set(obj.x,ground(obj.x,obj.z)+1.16,obj.z)
 if(segment.closestPointToPoint(center,true,near).distanceToSquared(center)>.55**2)continue
 obj.time=0;obj.stab=stab
 return true}
 return false
}
function practiceTick(dt){
 for(let obj of targets){
 if(obj.time>=1.2)continue
 obj.time+=dt
 let f=Math.sin(18*obj.time)*Math.exp(-4.3*obj.time)
 obj.body.rotation.x=-f*(obj.stab?.93:.45);obj.body.rotation.z=obj.stab?0:-.61*f
 obj.spark.material.opacity=Math.max(0,1-obj.time*4)
 }}
function valid(x,z){
 if(battle.active)return x*x+z*z<12.55**2
 if(targets.some(o=>(x-o.x)**2+(z-o.z)**2<.68**2))return false
 if(z>=24&&z<146){
 if(!inland(x,z,1)||hits(grove,x,z))return false
 if(Math.abs(x-14)>1.94&&Math.abs(x-14)<2.57&&(z>80&&z<93.9||z>126&&z<150))return false
 if(x>-27&&x< -16&&Math.abs(z-44)>1.59&&Math.abs(z-44)<2.31)return false
 return !hits(blocks,x,z)}
 if(z>=146)return inland(x,z,1)&&!obstructed(x,z)
 return Math.abs(x)<2.33&&z>-14.45
}
let heading=null,lastInput=0,manual=0
let lastW=-Infinity,doubleSprint=false,steering=false,yawVelocity=0,following=false,boom=null
function resetControl(){
 heading=null;manual=0;lastW=-Infinity;doubleSprint=steering=following=false
 yawVelocity=0;boom=null;animateKnight.reset()
}
function shortestAngle(a){return Math.atan2(sin(a),cos(a))}
function chase(dt,moving,run){
 if(look!==null||manual>0){yawVelocity=0;following=false;return}
 if(moving)following=true
 if(!following)return
 // Critically damped yaw spring, using the nearest equivalent angle at +/- pi.
 let delta=shortestAngle(yaw-hero.rotation.y),omega=run?6.6:5.8
 let decay=Math.exp(-omega*dt),b=yawVelocity+omega*delta
 yaw+=(delta+b*dt)*decay-delta
 yawVelocity=(yawVelocity-omega*b*dt)*decay
 if(!moving&&Math.abs(delta)<.002&&Math.abs(yawVelocity)<.01){
 yaw-=shortestAngle(yaw-hero.rotation.y);yawVelocity=0;following=false}
}
function go(i){
 bolts.clear()
 resetControl()
 view=(i+views.length)%views.length
 let [n,x,y,z,p,a]=views[view];$('name').textContent='✧  '+n+'  ✧'
 yaw=a;pitch=p
 if(free)cam.position.set(x,y+elevation(x,z),z)
 else{let [u,v]=starts[view];hero.position.set(u,ground(u,v),v);hero.rotation.y=a;pitch=[.187,-.034,.06,.265,.025,.146,.1,.041,-.196,.154,.315,.374,...angles,.121][view]}
}
function toggle(){
 resetControl()
 free=!free;document.body.classList.toggle('free',free)
 $('mode').textContent=free?'♞  Naar ridder':'✧  Freecam'
 if(free)returnPoint=view;else{if(returnPoint!==view)go(view);else{pitch=.055;yaw=hero.rotation.y}}
}
const bolts=createBolts()
$('mode').onclick=toggle
go(Math.abs(parseInt(location.hash.slice(1),10)||0))

$('prev').onclick=()=>go(view-1);$('next').onclick=()=>go(view+1);$('name').onclick=()=>go(view)
let keys={},dx=0,dz=0,look=null,stick=null,lx,ly
function hideUI(){document.body.classList.toggle('clean')}
$('eye').onclick=hideUI
function hit(){if(!shop.open&&!free&&!battle.dead&&atlas.hidden){animateKnight.attack(performance.now());party.attack()}}
$('strike').onpointerdown=e=>{e.preventDefault();e.stopPropagation();hit()}
onkeydown=e=>{
 if(party.open)return
 if(e.code==='KeyB'&&!e.repeat){shop.toggle();return}
 if(shop.open)return
 if(!e.repeat&&battle.active&&(e.code==='KeyZ'||e.code==='KeyX')){battle.drink(e.code==='KeyZ'?0:1);return}
 if(e.code==='KeyW'&&!e.repeat&&!keys.KeyW&&!free&&!battle.dead&&!e.ctrlKey&&!e.metaKey){
 let now=performance.now()
 doubleSprint=now-lastW<=300
 lastW=doubleSprint?-Infinity:now
 }
 if(e.code==='KeyE'&&!e.repeat)hit();keys[e.code]=1;if(battle.active)return;if(e.code==='KeyF'&&!e.repeat)toggle();if(e.code==='KeyM'&&!e.repeat)toggleMap();if(e.key==='h')hideUI();if(e.key==='r')go(view);if(e.code==='BracketRight')go(view+1);if(e.code==='BracketLeft')go(view-1);if(+e.key>=1&&+e.key<=9)go(+e.key-1)}
onkeyup=e=>{keys[e.code]=0;if(e.code==='KeyW')doubleSprint=false}
let pad=$('pad'),knob=pad.firstChild
function move(e){if(e.pointerId===stick){let b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,d=Math.max(36,Math.hypot(x,y));dx=x/d;dz=y/d;knob.style.transform='translate('+dx*33+'px,'+dz*33+'px)'}
if(e.pointerId===look){manual=.55;heading=null;yaw-=(e.clientX-lx)*.005;pitch=T.MathUtils.clamp(pitch-(e.clientY-ly)*.005,-1.55,1.55);lx=e.clientX;ly=e.clientY}}
onpointerdown=e=>{let el=e.target;if(party.open||el.closest("#party,#lobby")||shop.open||el.closest("#shop,#store,#vials"))return;if(document.body.classList.contains("clean")){hideUI();return}if(el.closest("#hud,#battle,#music,#eye,#map,#atlas"))return;if(pad.contains(el)){stick=e.pointerId;move(e)}else if(el===renderer.domElement){look=e.pointerId;lx=e.clientX;ly=e.clientY}else if(el.id==='up'||el.id==='down')keys[el.id]=1;el.setPointerCapture(e.pointerId)}
onpointermove=move
onpointerup=onpointercancel=e=>{if(e.pointerId===stick){stick=null;dx=dz=0;knob.style.transform=''}if(e.pointerId===look)look=null;if(e.target.id)keys[e.target.id]=0}
onblur=()=>{resetControl();keys={};dx=dz=0;stick=look=null;knob.style.transform=''}
const battle=createBattle(),shop=createShop(),party=createParty()
let clock=new T.Clock,t=0
function draw(){
let elapsed=clock.getDelta(),dt=Math.min(.07,elapsed);
party.update(dt)
if(shop.open||party.paused){requestAnimationFrame(draw);return}
if(!battle.dead)bolts.tick(dt)
if(t>3&&elapsed<.5){
slowFrames=Math.max(0,slowFrames+(elapsed>.044?1:-1))
if(slowFrames>36&&quality>1){quality=quality>1.3?1.19:.96;slowFrames=0;resize()}}t+=dt
flock.forEach((b,j)=>{let a=t*.22+j*.84;b.position.set(17*sin(a),15+6*sin(3*a+j),-16+9*cos(a));b.rotation.y=.53*sin(a);b.children.forEach(w=>{if(w.name==="wing")w.rotation.z=Math.sign(w.scale.x)*.63*sin(t*6+j)})})
let speed=dt*(keys.ShiftLeft?19:6),k=c=>keys[c]||0
let xAxis=dx+k('KeyD')-k('KeyA'),zAxis=dz+k('KeyS')-k('KeyW'),len=Math.hypot(xAxis,zAxis)
if(battle.dead){xAxis=zAxis=len=0}
if(free){
 cam.rotation.set(pitch,yaw,0,'YXZ')
 cam.translateX(speed*xAxis);cam.translateZ(speed*zAxis)
 cam.position.y+=speed*(k('up')+k('KeyE')+k('Space')-k('KeyQ')-k('down'))
}else{
 let p=hero.position,input=Math.atan2(-xAxis,-zAxis)
 manual=Math.max(0,manual-dt)
 const turn=k('KeyA')-k('KeyD'),moving=len>.04
 let run=!!(doubleSprint||keys.ShiftLeft||keys.ShiftRight||k('up')||len>.91&&stick!==null)
 // Keyboard steering continuously leads the camera. Preserve the tangent
 // when the turn ends so holding W carries the knight out of the bend.
 let direction
 if(turn&&moving){
 let lead=zAxis<0?.69:zAxis>0?1.79:1.23
 direction=yaw+turn*lead
 heading=null;steering=true
 }else{
 if(!moving)heading=null
 else if(steering&&zAxis<0&&look===null)heading=hero.rotation.y-input
 else if(heading===null||look!==null||Math.abs(shortestAngle(input-lastInput))>.52)heading=yaw
 direction=(heading??yaw)+input
 steering=false
 }
 lastInput=input
 if(moving)hero.rotation.y+=shortestAngle(direction-hero.rotation.y)*(1-Math.exp(-(turn?9:14)*dt))
 let travel=turn?hero.rotation.y:direction
 let u=-sin(travel)*Math.min(1,len),v=-cos(travel)*Math.min(1,len)
 let step=dt*(run?6.6:3.35),oldX=p.x,oldZ=p.z
 if(valid(p.x+u*step,p.z))p.x+=u*step
 if(valid(p.x,p.z+v*step))p.z+=v*step
 p.y=battle.active?0:ground(p.x,p.z)
 let dist=Math.hypot(p.x-oldX,p.z-oldZ)
 chase(dt,moving,run)
 running=run&&dist>.0001;phase=(phase+dist*(run?2.28:3.64))%tau;stride+=((dist>.0001?1:0)-stride)*(1-Math.exp(-15*dt))
 pitch=T.MathUtils.clamp(pitch,-.97,.45)
 let reach=cam.aspect<.8?4.65:5.2
 let height=Math.max(.56,2.55-reach*sin(pitch-.1)),d=reach*cos(pitch)
 let cx=p.x+sin(yaw)*d,cz=p.z+cos(yaw)*d
 if(battle.active){let along=p.x*sin(yaw)+p.z*cos(yaw);d=Math.min(5.1,Math.sqrt(along*along+15.35**2-p.lengthSq())-along);height=Math.max(3.1,4.05-3*sin(pitch+.12))}
 else for(let j=1;j<=16;j++){let f=j/16
 if((p.z>146?obstructed(p.x+sin(yaw)*d*f,p.z+cos(yaw)*d*f):blocks.some(([x,z,r,s])=>s&&Math.abs(p.x+sin(yaw)*d*f-x)<r&&Math.abs(p.z+cos(yaw)*d*f-z)<s))||cz<-15&&Math.abs(cx)<4&&p.z+cos(yaw)*d*f<-15){
 d=Math.max(1,d*(j-1)/16);break}}
 // Snap inward to clear obstacles, ease back out when the view clears.
 boom=boom===null||d<boom?d:boom+(d-boom)*(1-Math.exp(-5*dt))
 d=boom
 let target=battle.active?1.95:cam.aspect<.8?2.56:2.08
 let close=1-T.MathUtils.smoothstep(d,reach*.48,reach*.8)
 height+=close*Math.max(0,3.55-height);target+=(1.31-target)*close
 let cxFinal=p.x+sin(yaw)*d,czFinal=p.z+cos(yaw)*d
 if(!battle.active)height=Math.max(height,elevation(cxFinal,czFinal)-p.y+.56)
 cam.position.set(cxFinal,p.y+height,czFinal)
 cam.rotation.set(Math.atan2(target-height,d),yaw,0,'YXZ')
}
if(battle.active){
 animateKnight(dt,t,phase,stride,running)
 battle.tick(dt);fxTime.value=t;paint();requestAnimationFrame(draw);return
}
let blend=landscape(free?cam.position:hero.position)
if(free)stride*=Math.exp(-dt*12)
practiceTick(dt)
animateKnight(dt,t,phase,stride,running&&!free)
sails.rotation.z=-t*.34;star.material.rotation=t*.31;portal.material.rotation=-t*.32

if(!free&&Math.abs(hero.position.x+44)<2.9&&hero.position.z>57&&hero.position.z<58)go(0)
residents.forEach((g,j)=>{g.rotation.y=.108*sin(t*1.39+j*2);g.position.y=.015+.027*sin(2*t+j);g.rotation.x=.024*sin(t*1.81+j)})

life(t);if(blend<1){flicker(t);sunshine(t,dt);fly(t)}
let day=T.MathUtils.smoothstep(free?cam.position.x:hero.position.x,19,39)*(1-T.MathUtils.smoothstep(cam.position.z,64,81))
sky.position.copy(cam.position);sky.material.uniforms.day.value=day;sky.material.uniforms.time.value=t
ambient.intensity=1.28+day*.64;key.intensity=2.36+day*1.5;key.color.set(0xb7caff).lerp(new C(0xffe2b2),day)
ambient.intensity+=blend*.2;key.intensity+=blend*.53;key.color.lerp(moonKey,blend)
water.offset.y=t*.62;dust.position.y=.6*sin(t*.71);dust.position.x=sin(t*.32);sigil.material.rotation=t*.24
camp.intensity=18+sin(t*12)*2+sin(t*17)
for(let {m,f,y,j} of flames){m.scale.y=f*(1.02+.58*sin(t*7+j*3)+.29*sin(t*11+j));m.position.y=y+.32*f+m.scale.y*.5;m.rotation.z=.23*sin(t*6+j)}
updateSmoke(t);fxTime.value=t;paint();requestAnimationFrame(draw)}
draw()
